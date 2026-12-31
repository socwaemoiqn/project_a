/**
 * @file Tia sét "Tử" của Cực Cảnh: đường gãy lõi đỏ viền đen nối hai điểm rồi tan. `ExtremeSystem` gọi, số liệu ở
 * `DEATH_BOLT` và màu ở `EXTREME_AURA` (src/data/extreme.ts). Dùng lại một số tia cố định, không cấp phát khi đang đánh.
 */
import * as THREE from 'three';
import { DEATH_BOLT, EXTREME, EXTREME_AURA } from '../../data/extreme';

const { segments, jitter, life, height } = DEATH_BOLT;

interface Bolt { group: THREE.Group; layers: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]; age: number }

export class DeathBolts {
  private readonly bolts: Bolt[] = [];
  private next = 0;
  private readonly points = Array.from({ length: segments + 1 }, () => new THREE.Vector3());
  private readonly side = new THREE.Vector3();
  private readonly view = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    for (let i = 0; i < EXTREME.death.targets + 2; i++) {
      const layers = [createLayer(EXTREME_AURA.shadow, 3), createLayer(EXTREME_AURA.core, 4)];
      const group = new THREE.Group();
      group.add(...layers);
      group.visible = false;
      scene.add(group);
      this.bolts.push({ group, layers, age: 0 });
    }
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
    this.write(bolt.layers[0].geometry, DEATH_BOLT.edge);
    this.write(bolt.layers[1].geometry, DEATH_BOLT.width);
    bolt.age = 0;
    bolt.group.visible = true;
  }

  update(dt: number): void {
    for (const bolt of this.bolts) {
      if (!bolt.group.visible) continue;
      bolt.age += dt;
      for (const { material } of bolt.layers) material.opacity = Math.max(0, 1 - (bolt.age / life) ** 2);
      if (bolt.age >= life) bolt.group.visible = false;
    }
  }

  clear(): void {
    for (const bolt of this.bolts) bolt.group.visible = false;
  }

  dispose(): void {
    for (const { group, layers } of this.bolts) {
      group.removeFromParent();
      for (const { geometry, material } of layers) {
        geometry.dispose();
        material.dispose();
      }
    }
    this.bolts.length = 0;
  }

  private write(geometry: THREE.BufferGeometry, width: number): void {
    const position = geometry.getAttribute('position') as THREE.BufferAttribute;
    const { points, side, view } = this;
    let vertex = 0;
    const put = (point: THREE.Vector3, offset: number): void => {
      position.setXYZ(vertex++, point.x + side.x * offset, point.y + side.y * offset, point.z + side.z * offset);
    };
    for (let i = 0; i < segments; i++) {
      const a = points[i];
      const b = points[i + 1];
      side.subVectors(b, a).cross(view).normalize();
      const half = width / 2;
      put(a, -half); put(a, half); put(b, half);
      put(a, -half); put(b, half); put(b, -half);
    }
    position.needsUpdate = true;
  }
}

/** Vẽ đè lên mọi thứ trên sân, để tia không bị thân quái che mất. */
function createLayer(color: number, order: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segments * 6 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  return mesh;
}
