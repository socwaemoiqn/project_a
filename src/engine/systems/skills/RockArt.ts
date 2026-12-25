/**
 * @file Hình của kiểu kỹ năng vết nứt: cụm đá nhọn trồi rồi lún, đường nứt phát sáng trên sàn và đá tảng rơi.
 * `FissureBehavior` sở hữu. Ba `InstancedMesh`, nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { configurePixelTexture } from '../../core/AssetRegistry';
import { paintPixels } from '../../entities/SpriteBatch';

/** Gai trồi lên, đứng yên rồi lún xuống, theo giây tính từ lúc trồi. */
const RISE_END = 0.1;
const SINK_START = 0.5;
const LIFE = 0.8;
/** Gai cao gấp chừng này lần bán kính trúng đòn, và to nhỏ xen kẽ cho đỡ đều. */
const SPIKE_HEIGHT = 2.3;
const SIZES = [1, 0.78, 1.12, 0.88] as const;
/** Mảnh đá văng quanh chỗ đá tảng rơi. */
const SHARDS = 5;
const CRACK_Y = 0.045;
/** Đá ngả bao nhiêu về màu của kỹ năng. */
const ROCK_TINT = 0.35;

/** Đường nứt chạy sang phải: lòng đen, mép nhuộm màu kỹ năng bằng instance color. */
const CRACK = [
  '......w.........',
  '.w...wkw....ww..',
  'wkw.wkkkw..wkkw.',
  'kkkwkkwkkwwkkkkw',
  'wkkkkw.wkkkkwwkk',
  '.wkkw...wkkw..w.',
  '..ww.....ww.....',
  '..........w.....',
];
const CRACK_COLORS = { w: '#ffffff', k: '#1c1210' };

interface Spike {
  x: number;
  z: number;
  /** Góc đường nứt, quay quanh trục đứng. */
  angle: number;
  /** Góc xoay riêng của cụm đá. */
  turn: number;
  radius: number;
  /** Độ dài đường nứt dưới chân gai, 0 là không vẽ. */
  crack: number;
  color: number;
  age: number;
}

export class RockArt {
  readonly object = new THREE.Group();
  private readonly spikes: THREE.InstancedMesh;
  private readonly cracks: THREE.InstancedMesh;
  private readonly boulders: THREE.InstancedMesh;
  /** Hai loại vẽ theo từng gai, cùng số tấm và có màu riêng từng tấm. */
  private readonly tinted: readonly THREE.InstancedMesh[];
  /** Vòng tròn các gai: đầy thì gai mới thay gai cũ nhất. */
  private readonly slots: readonly Spike[];
  private next = 0;
  private boulderCount = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();

  /** @param maxCracks số vết nứt cùng lúc, `spikesPerCrack` là số gai của mỗi vết */
  constructor(maxCracks: number, spikesPerCrack: number) {
    this.object.name = 'fissureSkill';
    const capacity = maxCracks * (spikesPerCrack + SHARDS);
    this.slots = Array.from({ length: capacity }, () => ({
      x: 0, z: 0, angle: 0, turn: 0, radius: 0, crack: 0, color: 0, age: LIFE,
    }));
    const rock = (): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.spikes = new THREE.InstancedMesh(spikeGeometry(), rock(), capacity);
    this.cracks = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: configurePixelTexture(new THREE.CanvasTexture(paintPixels(CRACK, CRACK_COLORS))), alphaTest: 0.5 }),
      capacity,
    );
    this.boulders = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 0), -1, 1), rock(), maxCracks);
    this.tinted = [this.spikes, this.cracks];
    this.spikes.castShadow = this.boulders.castShadow = true;
    for (const mesh of [this.spikes, this.cracks, this.boulders]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.object.add(mesh);
    }
    // Có sẵn màu từng tấm từ đầu, để lần ra đòn đầu tiên không phải compile lại shader.
    for (const mesh of this.tinted) mesh.setColorAt(0, this.color);
  }

  /** Một cụm gai trồi lên cùng đoạn nứt dài `length` dưới chân nó. */
  erupt(x: number, z: number, directionX: number, directionZ: number, radius: number, length: number, color: number): void {
    this.add(x, z, -Math.atan2(directionZ, directionX), radius * SIZES[this.next % SIZES.length], length * 1.25, color);
  }

  /** Đá tảng vỡ: một vòng gai nhỏ quanh chỗ rơi. */
  shatter(x: number, z: number, radius: number, color: number): void {
    for (let i = 0; i < SHARDS; i++) {
      const angle = (i / SHARDS) * Math.PI * 2 + x;
      this.add(x + Math.cos(angle) * radius * 0.5, z + Math.sin(angle) * radius * 0.5, -angle, radius * 0.5, 0, color);
    }
  }

  private add(x: number, z: number, angle: number, radius: number, crack: number, color: number): void {
    const spike = this.slots[this.next];
    spike.x = x;
    spike.z = z;
    spike.angle = angle;
    spike.turn = this.next * 2.4;
    spike.radius = radius;
    spike.crack = crack;
    spike.color = color;
    spike.age = 0;
    this.next = (this.next + 1) % this.slots.length;
  }

  /** Vẽ một đá tảng đang rơi trong frame này. Gọi giữa `begin` và `end`. */
  addBoulder(x: number, y: number, z: number, radius: number, time: number): void {
    if (this.boulderCount >= this.boulders.instanceMatrix.count) return;
    this.rotation.setFromEuler(this.euler.set(time * 7 + x, time * 4, z));
    this.matrix.compose(this.position.set(x, y + radius * 0.6, z), this.rotation, this.scale.setScalar(radius));
    this.boulders.setMatrixAt(this.boulderCount++, this.matrix);
  }

  begin(dt: number): void {
    this.boulderCount = 0;
    for (const spike of this.slots) spike.age = Math.min(LIFE, spike.age + dt);
  }

  end(): void {
    let count = 0;
    for (const spike of this.slots) {
      if (spike.age >= LIFE) continue;
      const { x, z, angle, turn, radius, crack, age, color } = spike;
      const rise = Math.min(1, age / RISE_END);
      const sink = Math.max(0, age - SINK_START) / (LIFE - SINK_START);
      // Vọt quá đà một chút rồi về cỡ thật.
      const height = rise * (1 + 0.25 * Math.max(0, 1 - Math.abs(age - RISE_END) / RISE_END)) * (1 - sink * sink);
      this.rotation.setFromEuler(this.euler.set(0, turn, 0));
      this.scale.set(radius, Math.max(0.001, radius * SPIKE_HEIGHT * height), radius);
      this.spikes.setMatrixAt(count, this.matrix.compose(this.position.set(x, 0, z), this.rotation, this.scale));
      this.spikes.setColorAt(count, this.color.setHex(0xffffff).lerp(TINT.setHex(color), ROCK_TINT));
      // Vết nứt khép lại theo bề ngang, nên không cần độ trong suốt.
      this.rotation.setFromEuler(this.euler.set(0, angle, 0));
      this.scale.set(crack, 1, Math.max(0.001, radius * 1.3 * rise * (1 - sink)));
      this.cracks.setMatrixAt(count, this.matrix.compose(this.position.set(x, CRACK_Y + (count % 8) * 0.001, z), this.rotation, this.scale));
      this.cracks.setColorAt(count, this.color.setHex(color));
      count++;
    }
    this.spikes.count = this.cracks.count = count;
    this.boulders.count = this.boulderCount;
    if (this.boulderCount > 0) this.boulders.instanceMatrix.needsUpdate = true;
    if (count === 0) return;
    for (const { instanceMatrix, instanceColor } of this.tinted) {
      instanceMatrix.needsUpdate = true;
      if (instanceColor) instanceColor.needsUpdate = true;
    }
  }

  clear(): void {
    for (const spike of this.slots) spike.age = LIFE;
    this.spikes.count = this.cracks.count = this.boulders.count = 0;
  }
}

const TINT = new THREE.Color();
const ROCK_DARK = new THREE.Color(0x3a2f2b);
const ROCK_LIGHT = new THREE.Color(0xb3a08a);

/** Tô màu đỉnh từ sẫm ở `bottom` tới sáng ở `top`. */
function paint(geometry: THREE.BufferGeometry, bottom: number, top: number): THREE.BufferGeometry {
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    color.lerpColors(ROCK_DARK, ROCK_LIGHT, THREE.MathUtils.clamp((position.getY(i) - bottom) / (top - bottom), 0, 1)).toArray(colors, i * 3);
  }
  return geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** Một cụm bốn mũi đá: mũi lớn đứng giữa, ba mũi nhỏ ngả ra ngoài. Cao 1, bán kính khoảng 1. */
function spikeGeometry(): THREE.BufferGeometry {
  const cones = [0, 1, 2, 3].map((i) => {
    const isMain = i === 0;
    const height = isMain ? 1 : 0.42 + i * 0.07;
    const cone = new THREE.ConeGeometry(isMain ? 0.36 : 0.24, height, 5, 1, true).translate(0, height / 2, 0);
    if (isMain) return cone.rotateZ(0.08);
    return cone.rotateZ(-0.5).translate(0.3, 0, 0).rotateY(i * 2.1);
  });
  const merged = mergeGeometries(cones);
  for (const cone of cones) cone.dispose();
  return paint(merged, 0, 0.9);
}
