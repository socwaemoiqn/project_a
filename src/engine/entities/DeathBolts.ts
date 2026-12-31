/**
 * @file Tia sét "Tử" của Cực Cảnh: đường gãy lõi đỏ viền đen nối hai điểm rồi tan, và cái đuôi uốn lượn lúc tia mới
 * phóng. `ExtremeSystem` gọi, số liệu ở
 * `DEATH_BOLT`, `DEATH_TRAIL` và màu ở `EXTREME_AURA` (src/data/extreme.ts). Dùng lại một số tia cố định, không cấp phát khi đang đánh.
 */
import * as THREE from 'three';
import { DEATH_BOLT, DEATH_TRAIL, EXTREME, EXTREME_AURA } from '../../data/extreme';

const { segments, jitter, life, height } = DEATH_BOLT;

interface Trail { group: THREE.Group; layers: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]; points: THREE.Vector3[]; count: number; isReleased: boolean }

interface Bolt { group: THREE.Group; layers: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]; age: number }

export class DeathBolts {
  private readonly bolts: Bolt[] = [];
  private next = 0;
  private readonly trails: Trail[] = [];
  private readonly points = Array.from({ length: segments + 1 }, () => new THREE.Vector3());
  private readonly side = new THREE.Vector3();
  private readonly view = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    for (let i = 0; i < EXTREME.death.targets + 2; i++) {
      const layers = [createLayer(segments, EXTREME_AURA.shadow, 3), createLayer(segments, EXTREME_AURA.core, 4)];
      const group = new THREE.Group();
      group.add(...layers);
      group.visible = false;
      scene.add(group);
      this.bolts.push({ group, layers, age: 0 });
    }
    for (let i = 0; i < EXTREME.death.bolts; i++) {
      const size = DEATH_TRAIL.points - 1;
      const layers = [createLayer(size, EXTREME_AURA.shadow, 3), createLayer(size, EXTREME_AURA.core, 4)];
      const group = new THREE.Group();
      group.add(...layers);
      group.visible = false;
      scene.add(group);
      this.trails.push({ group, layers, points: Array.from({ length: DEATH_TRAIL.points }, () => new THREE.Vector3()), count: 0, isReleased: false });
    }
  }

  /** Đầu tia thứ `index` vừa tới điểm này: nối thêm vào đuôi và vẽ lại. `isStart` thì bỏ đuôi cũ. */
  trace(index: number, x: number, y: number, z: number, billboard: THREE.Quaternion, isStart: boolean): void {
    const trail = this.trails[index];
    if (isStart) {
      trail.count = 0;
      trail.isReleased = false;
    }
    // Đầu tia ở `points[0]`: điểm cũ nhất được dùng lại làm điểm mới.
    const head = trail.points.pop()!;
    // Lệch ngẫu nhiên từng điểm để đuôi gãy khúc như điện, không trơn như dải lụa.
    const sway = () => (Math.random() - 0.5) * jitter;
    trail.points.unshift(head.set(x + sway(), y + sway(), z + sway()));
    trail.count = Math.min(trail.points.length, trail.count + 1);
    this.view.set(0, 0, 1).applyQuaternion(billboard);
    this.writeTrail(trail);
    trail.group.visible = true;
  }

  /** Tia đã lao vào quái: đuôi rút ngắn dần rồi biến mất. */
  release(index: number): void {
    this.trails[index].isReleased = true;
  }

  /** Vẽ một tia. `isNew` sai thì vẽ lại tia vừa rồi, dùng lúc đầu tia còn đang bay. */
  strike(fromX: number, fromZ: number, toX: number, toZ: number, billboard: THREE.Quaternion, isNew: boolean): void {
    if (isNew) this.next = (this.next + 1) % this.bolts.length;
    const bolt = this.bolts[this.next];
    this.view.set(0, 0, 1).applyQuaternion(billboard);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const sway = i === 0 || i === segments ? 0 : jitter;
      this.points[i].set(
        fromX + (toX - fromX) * t + (Math.random() - 0.5) * sway * 2,
        height + (Math.random() - 0.5) * sway * 2,
        fromZ + (toZ - fromZ) * t + (Math.random() - 0.5) * sway * 2,
      );
    }
    const half = (width: number) => (): number => width / 2;
    this.write(bolt.layers[0].geometry, this.points, segments + 1, half(DEATH_BOLT.edge));
    this.write(bolt.layers[1].geometry, this.points, segments + 1, half(DEATH_BOLT.width));
    bolt.age = 0;
    bolt.group.visible = true;
  }

  update(dt: number): void {
    for (const trail of this.trails) {
      if (!trail.isReleased || !trail.group.visible) continue;
      trail.count -= 2;
      if (trail.count < 2) trail.group.visible = false;
      else this.writeTrail(trail);
    }
    for (const bolt of this.bolts) {
      if (!bolt.group.visible) continue;
      bolt.age += dt;
      for (const { material } of bolt.layers) material.opacity = Math.max(0, 1 - (bolt.age / life) ** 2);
      if (bolt.age >= life) bolt.group.visible = false;
    }
  }

  clear(): void {
    for (const { group } of [...this.bolts, ...this.trails]) group.visible = false;
  }

  dispose(): void {
    for (const { group, layers } of [...this.bolts, ...this.trails]) {
      group.removeFromParent();
      for (const { geometry, material } of layers) {
        geometry.dispose();
        material.dispose();
      }
    }
    this.bolts.length = this.trails.length = 0;
  }

  private writeTrail(trail: Trail): void {
    const taper = (width: number) => (at: number): number => (width / 2) * (1 - at / (trail.count - 1));
    this.write(trail.layers[0].geometry, trail.points, trail.count, taper(DEATH_TRAIL.edge));
    this.write(trail.layers[1].geometry, trail.points, trail.count, taper(DEATH_TRAIL.width));
  }

  /** Dựng dải phẳng qua `count` điểm đầu, nửa bề rộng ở mỗi điểm lấy từ `half`. Phần dư của geometry không vẽ. */
  private write(geometry: THREE.BufferGeometry, points: readonly THREE.Vector3[], count: number, half: (at: number) => number): void {
    const position = geometry.getAttribute('position') as THREE.BufferAttribute;
    const { side, view } = this;
    let vertex = 0;
    const put = (point: THREE.Vector3, offset: number): void => {
      position.setXYZ(vertex++, point.x + side.x * offset, point.y + side.y * offset, point.z + side.z * offset);
    };
    for (let i = 0; i < count - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      side.subVectors(b, a).cross(view).normalize();
      const from = half(i);
      const to = half(i + 1);
      put(a, -from); put(a, from); put(b, to);
      put(a, -from); put(b, to); put(b, -to);
    }
    geometry.setDrawRange(0, vertex);
    position.needsUpdate = true;
  }
}

/** Vẽ đè lên mọi thứ trên sân, để tia không bị thân quái che mất. */
function createLayer(size: number, color: number, order: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(size * 6 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  return mesh;
}
