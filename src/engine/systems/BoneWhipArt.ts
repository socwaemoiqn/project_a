/**
 * @file Hình roi xương của đòn `boneWhip`: chuỗi đốt xương nằm ngang, ngọn roi trễ hơn gốc nên cong theo chiều quét, đầu roi là một lưỡi vuốt.
 * Đòn (enemySpecials.ts) gọi `show` mỗi frame đang vung; `update` chốt hình của frame đó, nên đòn bị ngắt thì roi tự biến mất.
 */
import * as THREE from 'three';
import type { GameSystem } from './GameSystem';

const SEGMENTS = 24;
/** Đủ cho một boss quất và vài cái bóng quất cùng lúc. */
const MAX_WHIPS = 3;
const HEIGHT = 0.75;
/** Bề ngang đốt ở gốc và ở ngọn, đơn vị world. */
const SIZE = { root: 0.62, tip: 0.34, blade: 1.15 } as const;

/** Vẽ một đốt xương (hoặc lưỡi vuốt) trỏ về +X. */
function paint(draw: (context: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  context.lineJoin = 'round';
  context.lineWidth = 4;
  context.strokeStyle = '#2a1240';
  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Đốt sống: thân ngà, hai gai chĩa ngang, lõi tím phát sáng. */
function paintVertebra(context: CanvasRenderingContext2D): void {
  context.fillStyle = '#e9dfc8';
  context.beginPath();
  context.moveTo(4, 26);
  context.lineTo(20, 22);
  context.lineTo(26, 4);
  context.lineTo(38, 20);
  context.lineTo(60, 26);
  context.lineTo(60, 38);
  context.lineTo(38, 44);
  context.lineTo(26, 60);
  context.lineTo(20, 42);
  context.lineTo(4, 38);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#a866f5';
  context.beginPath();
  context.ellipse(31, 32, 11, 6, 0, 0, Math.PI * 2);
  context.fill();
}

/** Lưỡi vuốt ở ngọn roi. */
function paintBlade(context: CanvasRenderingContext2D): void {
  context.fillStyle = '#f4ecd8';
  context.beginPath();
  context.moveTo(2, 24);
  context.quadraticCurveTo(38, 2, 62, 40);
  context.quadraticCurveTo(38, 26, 24, 40);
  context.lineTo(2, 40);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#a866f5';
  context.beginPath();
  context.ellipse(16, 32, 9, 5, 0, 0, Math.PI * 2);
  context.fill();
}

export class BoneWhipArt implements GameSystem {
  readonly group = new THREE.Group();
  private readonly geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private readonly bones: THREE.InstancedMesh;
  private readonly blades: THREE.InstancedMesh;
  private boneCount = 0;
  private bladeCount = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);

  constructor() {
    this.bones = this.createMesh(paintVertebra, SEGMENTS * MAX_WHIPS);
    this.blades = this.createMesh(paintBlade, MAX_WHIPS);
    this.group.add(this.bones, this.blades);
  }

  /**
   * Vẽ một cây roi từ (x, z) trong frame này.
   * @param head góc của gốc roi, radian, cùng quy ước atan2(z, x)
   * @param side chiều quét, 1 là góc tăng dần
   * @param lag ngọn roi trễ hơn gốc bao nhiêu radian
   */
  show(x: number, z: number, head: number, side: number, inner: number, radius: number, lag: number): void {
    if (this.bladeCount >= MAX_WHIPS) return;
    for (let i = 0; i < SEGMENTS; i++) {
      const t = i / (SEGMENTS - 1);
      const reach = inner * 0.6 + (radius - inner * 0.6) * t;
      const angle = head - side * lag * t * t;
      // Đốt xương xoay theo hướng của cả đường cong ở chỗ đó, không chỉ theo bán kính.
      const bend = Math.atan2(-side * lag * 2 * t * reach, radius - inner * 0.6);
      const size = THREE.MathUtils.lerp(SIZE.root, SIZE.tip, t);
      this.place(this.bones, this.boneCount++, x + Math.cos(angle) * reach, z + Math.sin(angle) * reach, angle + bend, size);
    }
    const tip = head - side * lag;
    const bend = Math.atan2(-side * lag * 2 * radius, radius - inner * 0.6);
    this.place(this.blades, this.bladeCount++, x + Math.cos(tip) * radius, z + Math.sin(tip) * radius, tip + bend * 0.8, SIZE.blade, side);
  }

  reset(): void {
    this.boneCount = this.bladeCount = 0;
    this.bones.count = this.blades.count = 0;
  }

  update(): void {
    this.bones.count = this.boneCount;
    this.blades.count = this.bladeCount;
    this.bones.instanceMatrix.needsUpdate = this.blades.instanceMatrix.needsUpdate = true;
    this.boneCount = this.bladeCount = 0;
  }

  dispose(): void {
    this.geometry.dispose();
    for (const mesh of [this.bones, this.blades]) {
      const material = mesh.material as THREE.MeshBasicMaterial;
      material.map?.dispose();
      material.dispose();
      mesh.dispose();
    }
  }

  private createMesh(draw: (context: CanvasRenderingContext2D) => void, capacity: number): THREE.InstancedMesh {
    const material = new THREE.MeshBasicMaterial({ map: paint(draw), alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.InstancedMesh(this.geometry, material, capacity);
    mesh.count = 0;
    mesh.frustumCulled = false;
    return mesh;
  }

  /** @param flip -1 thì lật ngang lưỡi vuốt, để mũi luôn móc về phía đang quét */
  private place(mesh: THREE.InstancedMesh, index: number, x: number, z: number, angle: number, size: number, flip = 1): void {
    this.position.set(x, HEIGHT, z);
    this.turn.setFromAxisAngle(this.up, -angle);
    this.scale.set(size, 1, size * flip);
    mesh.setMatrixAt(index, this.matrix.compose(this.position, this.turn, this.scale));
  }
}
