/**
 * @file Hình Cực Cảnh: mấy tia sét lõi đỏ viền đen bám quanh người chơi, vẽ lại liên tục. Không lan xuống sàn để khỏi lẫn
 * với vùng cảnh báo. `ExtremeSystem` điều khiển, số liệu ở `EXTREME_AURA` (src/data/extreme.ts).
 */
import * as THREE from 'three';
import { EXTREME_AURA } from '../../data/extreme';

const { bolts, segments, radius, height, jitter } = EXTREME_AURA;
/** Hai lớp, mỗi khúc là một tứ giác gồm sáu đỉnh. */
const VERTICES = bolts * segments * 6;

export class ExtremeAura {
  private readonly group = new THREE.Group();
  private readonly edge = createLayer(EXTREME_AURA.shadow, 0);
  private readonly core = createLayer(EXTREME_AURA.core, 0.005);
  private readonly points = new Float32Array((segments + 1) * 2);
  private age = 0;

  constructor(scene: THREE.Scene) {
    this.group.add(this.edge, this.core);
    this.group.visible = false;
    scene.add(this.group);
  }

  update(dt: number, position: THREE.Vector3, billboard: THREE.Quaternion): void {
    this.group.position.copy(position);
    this.group.quaternion.copy(billboard);
    this.group.visible = true;
    this.age += dt;
    if (this.age < 1 / EXTREME_AURA.rate) return;
    this.age = 0;
    const edge = this.edge.geometry.getAttribute('position') as THREE.BufferAttribute;
    const core = this.core.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let bolt = 0; bolt < bolts; bolt++) {
      // Chia đều hai bên người, mỗi tia chiếm một đoạn cao khác nhau.
      const side = bolt % 2 === 0 ? 1 : -1;
      const x = side * radius * (0.45 + Math.random() * 0.55);
      const bottom = Math.random() * height * 0.55;
      const step = (height * (0.3 + Math.random() * 0.3)) / segments;
      for (let i = 0; i <= segments; i++) {
        this.points[i * 2] = x + (Math.random() - 0.5) * jitter * 2;
        this.points[i * 2 + 1] = bottom + i * step;
      }
      this.writeBolt(edge, bolt, EXTREME_AURA.edge);
      this.writeBolt(core, bolt, EXTREME_AURA.width);
    }
    edge.needsUpdate = core.needsUpdate = true;
  }

  hide(): void {
    this.group.visible = false;
    this.age = 1;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const mesh of [this.edge, this.core]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }

  private writeBolt(target: THREE.BufferAttribute, bolt: number, width: number): void {
    let vertex = bolt * segments * 6;
    for (let i = 0; i < segments; i++) {
      const ax = this.points[i * 2];
      const ay = this.points[i * 2 + 1];
      const bx = this.points[i * 2 + 2];
      const by = this.points[i * 2 + 3];
      // Thon dần về hai đầu tia.
      const a = (width / 2) * Math.sin(Math.PI * ((i + 0.3) / segments));
      const b = (width / 2) * Math.sin(Math.PI * Math.min(0.95, (i + 1.3) / segments));
      target.setXYZ(vertex++, ax - a, ay, 0);
      target.setXYZ(vertex++, ax + a, ay, 0);
      target.setXYZ(vertex++, bx + b, by, 0);
      target.setXYZ(vertex++, ax - a, ay, 0);
      target.setXYZ(vertex++, bx + b, by, 0);
      target.setXYZ(vertex++, bx - b, by, 0);
    }
  }
}

function createLayer(color: number, z: number): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VERTICES * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = z;
  mesh.frustumCulled = false;
  return mesh;
}
