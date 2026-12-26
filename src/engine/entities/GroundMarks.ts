/**
 * @file Dấu vết trên mặt sân sau các chiêu: vết cháy sém còn tàn lửa và vết nứt, mờ dần rồi mất. Vẽ cả đám bằng một `InstancedMesh`.
 * `EnvironmentSystem` thêm dấu, chiêu nào để lại gì ở `GROUND_MARKS` trong src/data/environment.ts. Chỉ có hình, không có luật chơi.
 */
import * as THREE from 'three';
import type { GroundMark } from '../../data/environment';

/** Số dấu nhiều nhất cùng lúc. Đầy thì dấu mới thay dấu cũ nhất. */
const CAPACITY = 28;
/** Dấu mới rơi trong chừng này phần bán kính của một dấu cũ cùng loại thì làm mới dấu đó, để không chồng thành một mảng đen. */
const MERGE = 0.45;
/** Trên trận đồ và bóng bake sẵn, dưới bóng tiếp xúc và vùng cảnh báo. */
const HEIGHT = 0.011;
/** Tàn lửa nguội hẳn sau chừng này phần thời gian của dấu. */
const EMBER_SPAN = 0.4;

interface Mark {
  x: number;
  z: number;
  radius: number;
  life: number;
  seconds: number;
  isCrack: boolean;
}

export class GroundMarks {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly marks: Mark[] = Array.from({ length: CAPACITY }, () => ({ x: 0, z: 0, radius: 1, life: 0, seconds: 1, isCrack: false }));
  /** Loại (0 cháy, 1 nứt), số ngẫu nhiên của hình, độ đậm, độ nóng. */
  private readonly states = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * 4), 4);
  private next = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly tint = new THREE.Color();

  constructor(private readonly random: () => number) {
    const geometry = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.states.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aState', this.states);
    this.mesh = new THREE.InstancedMesh(geometry, createMaterial(), CAPACITY);
    this.mesh.name = 'groundMarks';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    // Vẽ trước mọi thứ trong suốt khác, để không bao giờ che vùng cảnh báo.
    this.mesh.renderOrder = -1;
    for (let i = 0; i < CAPACITY; i++) this.mesh.setColorAt(i, this.tint);
  }

  /** @param radius bán kính của đòn, chưa nhân `size` của dấu */
  add(x: number, z: number, radius: number, { kind, size, seconds, ember }: GroundMark): void {
    const isCrack = kind === 'crack';
    const reach = radius * size;
    let index = this.marks.findIndex((mark) => mark.life > 0 && mark.isCrack === isCrack && mark.radius >= reach * 0.8
      && Math.hypot(mark.x - x, mark.z - z) < mark.radius * MERGE);
    if (index < 0) {
      index = this.next;
      this.next = (index + 1) % CAPACITY;
      Object.assign(this.marks[index], { x, z, radius: reach, isCrack });
      this.states.setXY(index, isCrack ? 1 : 0, this.random() * 50);
      const angle = this.random() * Math.PI * 2;
      this.mesh.setMatrixAt(index, this.matrix.makeRotationY(angle).scale(this.scale.set(reach, 1, reach)).setPosition(x, HEIGHT, z));
      this.mesh.instanceMatrix.needsUpdate = true;
    }
    this.marks[index].life = this.marks[index].seconds = seconds;
    this.mesh.setColorAt(index, this.tint.set(ember));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = true;
  }

  clear(): void {
    for (const mark of this.marks) mark.life = 0;
    this.mesh.visible = false;
  }

  update(dt: number): void {
    if (!this.mesh.visible) return;
    let hasAny = false;
    for (let i = 0; i < CAPACITY; i++) {
      const mark = this.marks[i];
      mark.life = Math.max(0, mark.life - dt);
      if (mark.life > 0) hasAny = true;
      const left = mark.life / mark.seconds;
      this.states.setZ(i, Math.min(1, left * 2));
      this.states.setW(i, Math.max(0, 1 - (1 - left) / EMBER_SPAN));
    }
    this.states.needsUpdate = true;
    this.mesh.visible = hasAny;
  }
}

function createMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec4 aState;
      varying vec2 vSpot;
      varying vec4 vState;
      varying vec3 vEmber;
      void main() {
        vSpot = position.xz;
        vState = aState;
        vEmber = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vSpot;
      varying vec4 vState;
      varying vec3 vEmber;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
      }
      void main() {
        if (vState.z <= 0.0) discard;
        float r = length(vSpot);
        vec2 p = vSpot * 3.0 + vState.y;
        float rough = noise(p) * 0.6 + noise(p * 2.7) * 0.4;
        float dark, hot;
        if (vState.x < 0.5) {
          // Cháy: mảng sém mép lởm chởm, đậm ở giữa.
          dark = smoothstep(1.0, 0.25, r + (rough - 0.5) * 0.75) * 0.72;
          hot = smoothstep(0.62, 0.8, noise(p * 3.5)) * smoothstep(0.8, 0.2, r);
        } else {
          // Nứt: các nhánh toả từ tâm, gãy khúc và nhỏ dần, nối nhau bằng vài đoạn vòng.
          float branch = atan(vSpot.y, vSpot.x) / 6.28318 * 9.0;
          float id = mod(floor(branch), 9.0);
          vec2 seed = vec2(id, floor(vState.y));
          float reach = 0.5 + 0.5 * hash(seed);
          float zigzag = abs(fract(r * 3.5 + hash(seed + 3.0)) * 2.0 - 1.0) - 0.5;
          float side = (fract(branch) - 0.5 - (hash(seed + 7.0) - 0.5) * 0.45) * r * 0.7 - zigzag * 0.11;
          float line = smoothstep(0.045 * (1.0 - r / reach) + 0.004, 0.0, abs(side)) * step(r, reach);
          float ring = smoothstep(0.018, 0.0, abs(r - 0.42 - (rough - 0.5) * 0.35)) * step(0.45, noise(vSpot * 4.0 - vState.y));
          float lines = max(line, ring * 0.8);
          dark = max(lines * 0.85, smoothstep(0.55, 0.0, r + (rough - 0.5) * 0.4) * 0.3);
          hot = lines * smoothstep(1.0, 0.1, r);
        }
        hot *= vState.w;
        float alpha = clamp(max(dark, hot) * vState.z, 0.0, 1.0);
        gl_FragColor = vec4(mix(vec3(0.03, 0.025, 0.02), vEmber, hot), alpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}
