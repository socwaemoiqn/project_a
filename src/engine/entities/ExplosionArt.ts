/**
 * @file Quầng lửa của một vụ nổ: các cụm lửa phồng ra, nguội từ vàng trắng sang cam, đỏ rồi thành khói sẫm bay lên. Vẽ bằng một `InstancedMesh`.
 * `HazardSystem` dùng cho thùng dầu. Chỉ có hình, không gây sát thương.
 */
import * as THREE from 'three';

/** Số cụm lửa nhiều nhất cùng lúc. Đầy thì cụm mới thay cụm cũ nhất. */
const CAPACITY = 60;
const PUFFS = 11;

interface Puff {
  age: number;
  seconds: number;
  size: number;
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
}

export class ExplosionArt {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly puffs: Puff[] = Array.from({ length: CAPACITY }, () => ({
    age: 1, seconds: 1, size: 0, position: new THREE.Vector3(), velocity: new THREE.Vector3(),
  }));
  /** Tuổi 0..1 và số ngẫu nhiên của hình. */
  private readonly states = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * 2), 2);
  private next = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();

  constructor(private readonly random: () => number) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.setAttribute('aState', this.states);
    this.mesh = new THREE.InstancedMesh(geometry, createMaterial(), CAPACITY);
    this.mesh.name = 'explosions';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  play(x: number, z: number, radius: number): void {
    const { random } = this;
    for (let i = 0; i < PUFFS; i++) {
      const puff = this.puffs[this.next];
      this.states.setY(this.next, random() * 40);
      this.next = (this.next + 1) % CAPACITY;
      const angle = random() * Math.PI * 2;
      // Cụm đầu là lõi nổ ở giữa, các cụm sau văng ra xung quanh.
      const spread = i === 0 ? 0 : 0.35 + random() * 0.65;
      puff.age = 0;
      puff.seconds = 0.55 + random() * 0.55;
      puff.size = radius * (i === 0 ? 1.7 : 0.75 + random() * 0.5);
      puff.position.set(x + Math.cos(angle) * spread * 0.3, 0.45 + random() * 0.4, z + Math.sin(angle) * spread * 0.3);
      puff.velocity.set(Math.cos(angle) * spread * radius * 2.4, 1 + random() * 2.2, Math.sin(angle) * spread * radius * 2.4);
    }
    this.mesh.visible = true;
  }

  clear(): void {
    for (const puff of this.puffs) puff.age = 1;
    this.mesh.visible = false;
  }

  update(dt: number, billboard: THREE.Quaternion): void {
    if (!this.mesh.visible) return;
    let hasAny = false;
    const drag = Math.exp(-4.5 * dt);
    for (let i = 0; i < CAPACITY; i++) {
      const puff = this.puffs[i];
      puff.age = Math.min(1, puff.age + dt / puff.seconds);
      if (puff.age < 1) {
        hasAny = true;
        puff.velocity.x *= drag;
        puff.velocity.z *= drag;
        puff.position.addScaledVector(puff.velocity, dt);
      }
      const size = puff.age < 1 ? puff.size * (0.45 + 0.75 * Math.sqrt(puff.age)) : 0;
      this.states.setX(i, puff.age);
      this.mesh.setMatrixAt(i, this.matrix.compose(puff.position, billboard, this.scale.setScalar(size)));
    }
    this.states.needsUpdate = this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = hasAny;
  }
}

function createMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec2 aState;
      varying vec2 vPoint, vState;
      void main() {
        vPoint = uv * 2.0 - 1.0;
        vState = aState;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vPoint, vState;
      float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 q) {
        vec2 i = floor(q), f = fract(q);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
      }
      void main() {
        float age = vState.x;
        vec2 q = vPoint * 2.2 + vState.y;
        float puffy = noise(q - vec2(0.0, age * 1.5)) * 0.6 + noise(q * 2.3) * 0.28 + noise(q * 4.9) * 0.12;
        float r = length(vPoint);
        // Mép cuộn thành múi, rách dần khi tan.
        // Nhân r để múi lồi nhất vẫn nằm trong tấm phẳng, không bị cắt thẳng mép.
        float body = 1.0 - r * 1.5 - (puffy - 0.5) * 0.9 * (0.6 + age);
        float alpha = smoothstep(0.0, 0.14, body) * (1.0 - smoothstep(0.55, 1.0, age));
        if (alpha < 0.01) discard;
        // Nóng nhất ở giữa và lúc mới nổ.
        float heat = clamp(body * 1.5 + puffy * 0.5 - age * 1.9 + 0.3, 0.0, 1.0);
        vec3 color = mix(vec3(0.05, 0.04, 0.04), vec3(0.55, 0.07, 0.02), smoothstep(0.05, 0.3, heat));
        color = mix(color, vec3(1.0, 0.33, 0.04), smoothstep(0.25, 0.55, heat));
        color = mix(color, vec3(1.0, 0.8, 0.28), smoothstep(0.5, 0.8, heat));
        color = mix(color, vec3(1.0, 0.98, 0.85), smoothstep(0.8, 1.0, heat));
        gl_FragColor = vec4(color, alpha * mix(0.6, 1.0, smoothstep(0.1, 0.4, heat)));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}
