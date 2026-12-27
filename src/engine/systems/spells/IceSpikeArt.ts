/**
 * @file Hình của Băng Trùy Thuật: các cụm gai băng trồi lên từ trong ra ngoài rồi rút xuống, và lớp sương giá có hoa băng trên sàn.
 * `EruptionBehavior` sở hữu. Gai là một `InstancedMesh`, nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Các vòng gai: bán kính so với bán kính chiêu, và số cụm của mỗi vòng ở mỗi nhịp. */
const RINGS = [[0.36, 5], [0.64, 8], [0.9, 11]] as const;
/** Gai trồi lên, đứng yên rồi rút xuống, theo giây tính từ lúc trồi. */
const RISE_END = 0.1;
const SINK_START = 0.62;
const LIFE = 0.95;
/** Gai ở mép trồi trễ hơn gai trong chừng này giây. */
const RIPPLE = 0.09;
/** Bề ngang và chiều cao của một cụm. Nhịp sau to hơn nhịp trước. */
const WIDTH = 0.42;
const HEIGHT = 1.15;
const GROWTH = 0.22;
/** Gai ngả ra ngoài, radian. */
const LEAN = 0.38;
/** Lớp sương giá trên sàn. */
const FROST_Y = 0.05;
const FROST_SPREAD = 0.18;
const FROST_LIFE = 1.35;

interface Spike {
  readonly wave: number;
  /** Chỗ đứng so với tâm chiêu. */
  readonly x: number;
  readonly z: number;
  readonly turn: THREE.Quaternion;
  readonly size: number;
  readonly delay: number;
  /** Âm là còn chờ trồi, từ `LIFE` trở lên là đã rút xuống hết. */
  age: number;
}

export class IceSpikeArt {
  readonly object = new THREE.Group();
  private readonly spikes: readonly Spike[];
  private readonly mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly frost: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private frostAge = FROST_LIFE;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();

  constructor(radius: number, waves: number, color: number) {
    this.spikes = Array.from({ length: waves }, (_, wave) => layOut(radius, wave)).flat();
    this.mesh = new THREE.InstancedMesh(
      crystalGeometry(),
      new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x1d5f8c, emissiveIntensity: 0.75 }),
      this.spikes.length,
    );
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.frost = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), frostMaterial(color));
    this.frost.position.y = FROST_Y;
    this.object.add(this.frost, this.mesh);
  }

  /** Đặt tâm của chiêu. */
  place(x: number, z: number): void {
    this.object.position.set(x, 0, z);
    this.frostAge = 0;
  }

  /**
   * Cho lượt gai thứ `wave` trồi lên.
   * @param halfSize nửa bề ngang của sân, gai nằm ngoài mép thì bỏ
   */
  erupt(wave: number, halfSize: number): void {
    const { x, z } = this.object.position;
    for (const spike of this.spikes) {
      if (spike.wave !== wave) continue;
      const isInside = Math.abs(x + spike.x) < halfSize && Math.abs(z + spike.z) < halfSize;
      spike.age = isInside ? -spike.delay : LIFE;
    }
  }

  update(dt: number): void {
    let count = 0;
    for (const spike of this.spikes) {
      if (spike.age >= LIFE) continue;
      spike.age += dt;
      const { age, size, x, z, turn } = spike;
      if (age <= 0 || age >= LIFE) continue;
      const sink = Math.max(0, age - SINK_START) / (LIFE - SINK_START);
      // Vọt quá đà một chút rồi về cỡ thật.
      const overshoot = 0.28 * Math.max(0, 1 - Math.abs(age - RISE_END) / RISE_END);
      const height = Math.min(1, age / RISE_END) * (1 + overshoot) * (1 - sink * sink);
      const width = WIDTH * size * (1 - 0.5 * sink);
      this.scale.set(width, Math.max(0.001, HEIGHT * size * height), width);
      this.mesh.setMatrixAt(count++, this.matrix.compose(this.position.set(x, 0, z), turn, this.scale));
    }
    this.mesh.count = count;
    if (count > 0) this.mesh.instanceMatrix.needsUpdate = true;
    this.frostAge = Math.min(FROST_LIFE, this.frostAge + dt);
    const { uniforms } = this.frost.material;
    uniforms.uReach.value = Math.min(1, this.frostAge / FROST_SPREAD);
    uniforms.uAlpha.value = 1 - THREE.MathUtils.smoothstep(this.frostAge, FROST_LIFE * 0.55, FROST_LIFE);
  }

  clear(): void {
    for (const spike of this.spikes) spike.age = LIFE;
    this.mesh.count = 0;
    this.frostAge = FROST_LIFE;
    this.frost.material.uniforms.uAlpha.value = 0;
  }
}

/** Chỗ đứng của một lượt gai. Lượt sau lệch nửa bước, để mọc vào khe của lượt trước. */
function layOut(radius: number, wave: number): Spike[] {
  const up = new THREE.Vector3(0, 1, 0);
  return RINGS.flatMap(([ratio, count], ring) => Array.from({ length: count }, (_, i) => {
    // Lệch theo chỉ số chứ không ngẫu nhiên, nên lần nào hình cũng như nhau.
    const jitter = Math.sin(i * 12.9 + ring * 4.1 + wave * 7.7);
    const angle = ((i + wave * 0.5 + ring * 0.3) / count) * Math.PI * 2 + jitter * 0.12;
    const away = radius * ratio + jitter * 0.16;
    const outward = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const lean = new THREE.Quaternion().setFromAxisAngle(outward, -LEAN * (0.5 + ratio * 0.5));
    return {
      wave,
      x: Math.cos(angle) * away,
      z: Math.sin(angle) * away,
      turn: lean.multiply(new THREE.Quaternion().setFromAxisAngle(up, i * 2.4)),
      size: (0.85 + ratio * 0.25 + jitter * 0.14) * (1 + wave * GROWTH),
      delay: ratio * RIPPLE,
      age: LIFE,
    };
  }));
}

/** Một cụm bốn tinh thể băng: một mũi lớn đứng giữa, ba mũi nhỏ ngả ra. Cao 1, xanh thẫm ở gốc và trắng ở đầu nhọn. */
function crystalGeometry(): THREE.BufferGeometry {
  const crystals = [0, 1, 2, 3].map((i) => {
    const isMain = i === 0;
    const height = isMain ? 1 : 0.4 + i * 0.08;
    const width = isMain ? 0.4 : 0.26;
    // Thân thắt lại ở gốc rồi vót nhọn, ra dáng tinh thể chứ không phải hình nón.
    const shaft = new THREE.CylinderGeometry(width, width * 0.7, height * 0.45, 6, 1, true).translate(0, height * 0.225, 0);
    const tip = new THREE.CylinderGeometry(0, width, height * 0.55, 6, 1, true).translate(0, height * 0.725, 0);
    const crystal = mergeGeometries([shaft, tip]);
    shaft.dispose();
    tip.dispose();
    return isMain ? crystal : crystal.rotateZ(-0.55).translate(0.34, 0, 0).rotateY(i * 2.1);
  });
  const merged = mergeGeometries(crystals);
  for (const crystal of crystals) crystal.dispose();
  const { position } = merged.attributes;
  const colors = new Float32Array(position.count * 3);
  const base = new THREE.Color(0x3f8fc8);
  const top = new THREE.Color(0xf4fdff);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    color.lerpColors(base, top, THREE.MathUtils.clamp(position.getY(i), 0, 1) ** 0.8).toArray(colors, i * 3);
  }
  return merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** Sương giá lan ra sàn: nền mờ, sáu nhánh hoa băng và mép viền lởm chởm. */
function frostMaterial(color: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uReach: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uReach, uAlpha;
      varying vec2 p;
      void main() {
        float r = length(p);
        float angle = atan(p.y, p.x);
        float rough = 0.03 * sin(angle * 23.0) + 0.02 * sin(angle * 41.0 + 1.7);
        float inside = smoothstep(uReach, uReach - 0.06, r + 0.05 + rough);
        // Gập vòng tròn thành sáu múi giống nhau, mỗi múi một nhánh chính và các nhánh xương cá.
        float sector = abs(mod(angle + 0.5236, 1.0472) - 0.5236);
        vec2 q = vec2(cos(sector), sin(sector)) * r;
        float stem = smoothstep(0.018, 0.006, q.y);
        float rib = abs(fract((q.x - q.y * 1.1) * 6.0) - 0.5) / 6.0;
        float ribs = smoothstep(0.012, 0.004, rib) * step(q.y, 0.26 * (1.0 - r) + 0.05) * step(0.12, r);
        float edge = smoothstep(0.1, 0.0, abs(r + 0.09 + rough - uReach));
        float a = inside * (0.2 + 0.25 * r + max(stem, ribs) * 0.5) + edge * inside * 0.35;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), max(stem, ribs) * 0.7 + 0.15), clamp(a, 0.0, 1.0) * uAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}
