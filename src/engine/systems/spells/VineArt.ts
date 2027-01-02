/**
 * @file Hình của Thanh Đằng Thuật: các dây leo có gai trồi lên, uốn vào trong, siết theo từng nhịp rồi héo; và mảng rễ lan trên sàn.
 * `SnareBehavior` sở hữu. Dây là một `InstancedMesh`, nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Các vòng dây: bán kính so với bán kính chiêu, và số dây của mỗi vòng. */
const RINGS = [[0.3, 4], [0.64, 7], [0.95, 11]] as const;
const GROW_TIME = 0.2;
/** Dây ở mép mọc trễ hơn dây trong chừng này giây. */
const RIPPLE = 0.1;
/** Héo và rút xuống trong chừng này giây cuối. */
const WILT_TIME = 0.4;
const HEIGHT = 1.35;
const WIDTH = 1.05;
/** Mỗi nhịp siết: dây ngả thêm vào trong chừng này radian, rồi nới ra. */
const SQUEEZE = 0.42;
const SQUEEZE_TIME = 0.26;
const ROOTS_Y = 0.05;

interface Vine {
  readonly x: number;
  readonly z: number;
  readonly turn: THREE.Quaternion;
  /** Trục nằm ngang để ngả vào tâm. */
  readonly axis: THREE.Vector3;
  readonly size: number;
  readonly delay: number;
  isShown: boolean;
}

export class VineArt {
  readonly object = new THREE.Group();
  private readonly vines: readonly Vine[];
  private readonly mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly roots: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private age = 0;
  private sinceSqueeze = SQUEEZE_TIME;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly tilt = new THREE.Quaternion();

  /** @param life từ lúc mọc tới lúc héo hẳn, tính bằng giây
   * @param height hệ số to cao của mỗi dây
   * @param density hệ số số dây, cho vùng rộng đỡ thưa */
  constructor(radius: number, private readonly life: number, private readonly height = 1, density = 1) {
    this.vines = layOut(radius, density);
    this.mesh = new THREE.InstancedMesh(
      vineGeometry(),
      new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, emissive: 0x1c4a12, emissiveIntensity: 0.7 }),
      this.vines.length,
    );
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.roots = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), rootsMaterial());
    this.roots.position.y = ROOTS_Y;
    this.object.add(this.roots, this.mesh);
  }

  /**
   * Bắt đầu mọc.
   * @param x,z tâm của chiêu, chỉ để biết dây nào nằm ngoài mép sân thì bỏ
   */
  grow(x: number, z: number, halfSize: number): void {
    this.age = 0;
    for (const vine of this.vines) vine.isShown = Math.abs(x + vine.x) < halfSize && Math.abs(z + vine.z) < halfSize;
  }

  squeeze(): void {
    this.sinceSqueeze = 0;
  }

  update(dt: number): void {
    this.age += dt;
    this.sinceSqueeze = Math.min(SQUEEZE_TIME, this.sinceSqueeze + dt);
    const grip = Math.sin((this.sinceSqueeze / SQUEEZE_TIME) * Math.PI);
    const wilt = THREE.MathUtils.clamp((this.age - this.life + WILT_TIME) / WILT_TIME, 0, 1);
    let count = 0;
    for (const { isShown, x, z, turn, axis, size, delay } of this.vines) {
      const grown = THREE.MathUtils.clamp((this.age - delay) / GROW_TIME, 0, 1);
      if (!isShown || grown === 0 || wilt === 1) continue;
      // Vọt lên nhanh rồi chậm dần; lúc siết thì thấp xuống và mập ra.
      const height = HEIGHT * this.height * size * (1 - (1 - grown) ** 3) * (1 - 0.18 * grip) * (1 - wilt);
      const width = WIDTH * this.height * size * (0.45 + 0.55 * grown) * (1 + 0.12 * grip);
      this.tilt.setFromAxisAngle(axis, 0.12 + SQUEEZE * grip + 0.05 * Math.sin(this.age * 9 + x * 3)).multiply(turn);
      this.mesh.setMatrixAt(count++, this.matrix.compose(this.position.set(x, 0, z), this.tilt, this.scale.set(width, Math.max(0.001, height), width)));
    }
    this.mesh.count = count;
    if (count > 0) this.mesh.instanceMatrix.needsUpdate = true;
    const { uniforms } = this.roots.material;
    uniforms.uReach.value = Math.min(1, this.age / (GROW_TIME + RIPPLE));
    uniforms.uGrip.value = grip;
    uniforms.uAlpha.value = 1 - wilt;
  }

  clear(): void {
    this.mesh.count = 0;
    this.age = 0;
    this.sinceSqueeze = SQUEEZE_TIME;
    this.roots.material.uniforms.uAlpha.value = 0;
  }
}

function layOut(radius: number, density: number): Vine[] {
  const up = new THREE.Vector3(0, 1, 0);
  return RINGS.flatMap(([ratio, base], ring) => { const count = Math.round(base * density); return Array.from({ length: count }, (_, i) => {
    // Lệch theo chỉ số chứ không ngẫu nhiên, nên lần nào hình cũng như nhau.
    const jitter = Math.sin(i * 7.3 + ring * 5.9);
    const angle = ((i + ring * 0.4) / count) * Math.PI * 2 + jitter * 0.14;
    const away = radius * ratio + jitter * 0.12;
    return {
      x: Math.cos(angle) * away,
      z: Math.sin(angle) * away,
      // Hình gốc uốn về phía +x, xoay cho nó hướng vào tâm.
      turn: new THREE.Quaternion().setFromAxisAngle(up, Math.PI - angle),
      axis: new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)),
      size: 0.8 + ratio * 0.28 + jitter * 0.12,
      delay: ratio * RIPPLE,
      isShown: false,
    };
  }); });
}

/** Một dây leo cao 1, uốn về phía +x rồi cuộn ngọn, có gai và ba chiếc lá. Xanh thẫm ở gốc, non dần lên ngọn. */
function vineGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(-0.1, 0.3, 0.05), new THREE.Vector3(0.02, 0.65, -0.05),
    new THREE.Vector3(0.26, 0.92, 0), new THREE.Vector3(0.5, 0.86, 0.05), new THREE.Vector3(0.5, 0.66, 0.05), new THREE.Vector3(0.38, 0.68, 0.02),
  ]);
  const rings = 18;
  const sides = 5;
  const stem = new THREE.TubeGeometry(curve, rings, 0.085, sides, false);
  const { position } = stem.attributes;
  const center = new THREE.Vector3();
  const point = new THREE.Vector3();
  // Ống có bề dày đều, nên kéo từng vòng đỉnh về tâm để dây thon dần.
  for (let i = 0; i < position.count; i++) {
    const t = Math.floor(i / (sides + 1)) / rings;
    curve.getPointAt(t, center);
    point.fromBufferAttribute(position, i).sub(center).multiplyScalar(1 - 0.72 * t).add(center);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  const parts: THREE.BufferGeometry[] = [stem];
  for (let i = 0; i < 5; i++) {
    curve.getPointAt(0.18 + i * 0.13, center);
    const side = i % 2 ? 1 : -1;
    parts.push(new THREE.ConeGeometry(0.035, 0.15, 4).rotateX(side * 1.35).translate(center.x, center.y, center.z + side * 0.11));
  }
  for (let i = 0; i < 3; i++) {
    curve.getPointAt(0.3 + i * 0.2, center);
    // Lá là hình thoi mỏng: một hình nón hai mặt ép dẹp.
    parts.push(new THREE.OctahedronGeometry(0.15).scale(1, 0.18, 0.5).rotateZ(0.5 - i * 0.3).rotateY(i * 2.2).translate(center.x + 0.12 * Math.cos(i * 2.2), center.y + 0.04, center.z - 0.12 * Math.sin(i * 2.2)));
  }
  const plain = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(plain);
  for (const part of new Set([...parts, ...plain])) part.dispose();
  const base = new THREE.Color(0x2c5a22);
  const tip = new THREE.Color(0xb6ec6a);
  const color = new THREE.Color();
  const at = merged.attributes.position;
  const colors = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) color.lerpColors(base, tip, THREE.MathUtils.clamp(at.getY(i), 0, 1) ** 1.2).toArray(colors, i * 3);
  return merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** Mảng rễ toả ra từ tâm, sáng lên mỗi lần siết. */
function rootsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uReach: { value: 0 }, uGrip: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uReach, uGrip, uAlpha;
      varying vec2 p;
      // Một lớp rễ: chừng này nhánh, xoắn theo bán kính.
      float strands(float r, float angle, float count, float twist, float shift) {
        float bend = angle + twist * r + 0.22 * sin(r * 9.0 + shift);
        float across = abs(fract(bend / 6.28318 * count + shift) - 0.5) / count * 6.28318 * r;
        return smoothstep(0.034, 0.012, across + r * 0.012);
      }
      void main() {
        float r = length(p);
        float angle = atan(p.y, p.x);
        float edge = 0.04 * sin(angle * 9.0) + 0.02 * sin(angle * 17.0 + 1.0);
        float inside = smoothstep(uReach, uReach - 0.1, r + 0.05 + edge);
        float web = max(strands(r, angle, 9.0, 1.6, 0.0), strands(r, angle, 7.0, -2.1, 0.37));
        float soil = 0.34 * (1.0 - 0.5 * r);
        // Màu tuyến tính, nên số nhỏ hơn hẳn màu nhìn thấy.
        vec3 color = mix(vec3(0.012, 0.05, 0.008), mix(vec3(0.07, 0.24, 0.025), vec3(0.42, 0.85, 0.12), uGrip), web);
        gl_FragColor = vec4(color, inside * max(soil + 0.12 * uGrip, web * 0.92) * uAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}
