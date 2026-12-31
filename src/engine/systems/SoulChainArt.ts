/**
 * @file Hình xích hồn: các mắt xích phát sáng nối hai điểm. Dùng cho trận cờ (`SoulRiteSystem`), xích câu hồn (enemySpecials.ts) và xích sau lưng boss (`BossShroud`).
 * Gọi `show` mỗi frame còn thấy xích; `update` chốt hình của frame đó, nên đòn bị ngắt thì xích tự biến mất.
 */
import * as THREE from 'three';
import type { GameSystem } from './GameSystem';

const MAX_LINKS = 420;
const LINK = { length: 0.46, width: 0.3, step: 0.34 } as const;

function paintLink(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 64;
  const context = canvas.getContext('2d')!;
  for (const [width, color] of [[22, '#1c0833'], [13, '#8a46e0'], [5, '#e9d8ff']] as const) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.ellipse(48, 32, 34, 18, 0, 0, Math.PI * 2);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class SoulChainArt implements GameSystem {
  readonly mesh: THREE.InstancedMesh;
  private readonly geometry = new THREE.PlaneGeometry(LINK.length, LINK.width);
  private readonly material = new THREE.MeshBasicMaterial({ map: paintLink(), alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly basis = new THREE.Matrix4();
  private readonly from = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly across = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);

  constructor() {
    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, MAX_LINKS);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
  }

  /** Vẽ một sợi xích từ (x0, y0, z0) tới (x1, y1, z1) trong frame này, võng xuống `sag` ở giữa. */
  show(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sag = 0): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const links = Math.max(1, Math.round(Math.hypot(dx, dy, dz) / LINK.step));
    for (let i = 0; i < links && this.count < MAX_LINKS; i++) {
      const t = (i + 0.5) / links;
      this.from.set(x0 + dx * t, y0 + dy * t - sag * 4 * t * (1 - t), z0 + dz * t);
      this.along.set(dx, dy - sag * 4 * (1 - 2 * t), dz).normalize();
      this.across.crossVectors(this.up, this.along).normalize();
      // Mắt chẵn nằm ngang, mắt lẻ dựng đứng, như xích thật.
      if (i % 2) this.across.copy(this.up);
      this.normal.crossVectors(this.along, this.across).normalize();
      this.across.crossVectors(this.normal, this.along);
      this.basis.makeBasis(this.along, this.across, this.normal).setPosition(this.from);
      this.mesh.setMatrixAt(this.count++, this.matrix.copy(this.basis));
    }
  }

  reset(): void {
    this.count = this.mesh.count = 0;
  }

  update(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.count = 0;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
    this.mesh.dispose();
  }
}
