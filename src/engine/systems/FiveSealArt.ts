/**
 * @file Trận đồ trên sàn của Ngũ Hành Đại Trận: một vòng ở mỗi cánh và đường nối sang cánh kế theo vòng tương sinh, sáng lên lần lượt khi từng cánh nổ.
 * `FiveElementsSystem` sở hữu và gọi. Màu và số liệu ở fiveElements.ts.
 */
import * as THREE from 'three';
import { FIVE_ELEMENT_COLORS, FIVE_ELEMENTS, FIVE_FORMATION, FIVE_SEAL } from '../../data/fiveElements';

/** Trên bóng tiếp xúc, dưới vùng cảnh báo. */
const HEIGHT = 0.045;

/** Chỗ của cánh thứ `index` so với tâm trận. Cánh đầu nằm phía trên màn hình, rồi đi theo chiều kim đồng hồ. */
export function petalOffset(index: number): { x: number; z: number } {
  const angle = (index / FIVE_ELEMENTS.length) * Math.PI * 2 - Math.PI / 2;
  return { x: Math.cos(angle) * FIVE_FORMATION.distance, z: Math.sin(angle) * FIVE_FORMATION.distance };
}

export class FiveSealArt {
  readonly group = new THREE.Group();
  private readonly materials: THREE.MeshBasicMaterial[] = [];
  /** Cánh đã nổ trong trận này. */
  private lit = 0;
  /** Phần còn lại của lúc mờ dần, 0..1. 0 là không có trận đồ. */
  private strength = 0;

  constructor() {
    const { radius } = FIVE_FORMATION;
    FIVE_ELEMENTS.forEach((element, index) => {
      const material = new THREE.MeshBasicMaterial({
        color: FIVE_ELEMENT_COLORS[element], transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
      });
      this.materials.push(material);
      const at = petalOffset(index);
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.5 - FIVE_SEAL.ring, radius * 0.5, 48).rotateX(-Math.PI / 2), material);
      ring.position.set(at.x, HEIGHT, at.z);
      const next = petalOffset((index + 1) % FIVE_ELEMENTS.length);
      const length = Math.hypot(next.x - at.x, next.z - at.z);
      const line = new THREE.Mesh(new THREE.PlaneGeometry(length, FIVE_SEAL.line).rotateX(-Math.PI / 2), material);
      line.position.set((at.x + next.x) / 2, HEIGHT, (at.z + next.z) / 2);
      line.rotation.y = -Math.atan2(next.z - at.z, next.x - at.x);
      this.group.add(ring, line);
    });
    this.hide();
  }

  /** Bày trận đồ quanh (x, z), mọi cánh còn mờ. */
  show(x: number, z: number): void {
    this.group.position.set(x, 0, z);
    this.lit = 0;
    this.strength = 1;
    this.group.visible = true;
    this.paint();
  }

  light(index: number): void {
    this.lit = index + 1;
    this.paint();
  }

  update(dt: number): void {
    if (this.strength === 0 || this.lit < FIVE_ELEMENTS.length) return;
    this.strength = Math.max(0, this.strength - dt / FIVE_SEAL.fade);
    this.group.visible = this.strength > 0;
    this.paint();
  }

  hide(): void {
    this.strength = 0;
    this.group.visible = false;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const child of this.group.children) (child as THREE.Mesh).geometry.dispose();
    for (const material of this.materials) material.dispose();
  }

  private paint(): void {
    this.materials.forEach((material, index) => {
      material.opacity = (index < this.lit ? FIVE_SEAL.lit : FIVE_SEAL.dim) * this.strength;
    });
  }
}
