/**
 * @file Hình đòn của Đằng Hoá Nguyên: bàn tay khổng lồ (Cửu U Chưởng, Che Trời) và lá hồn phiên quét sát đất (Hồn Phiên quét).
 * Cả hai là ảnh vẽ nằm ngang. Đòn trong enemySpecials.ts gọi mỗi frame còn thấy; `update` chốt hình của frame đó, nên đòn bị ngắt thì hình tự biến mất.
 * Ảnh do scripts/build-elder-art.mjs xử lý từ raw_sprites/, chỉ tải khi boss tung đòn.
 */
import * as THREE from 'three';
import type { GameSystem } from './GameSystem';

const FOLDER = 'assets/effects/elder/';
const MAX = { hand: 24, banner: 1 } as const;

type Piece = keyof typeof MAX;

export class ElderArt implements GameSystem {
  readonly group = new THREE.Group();

  private meshes: Record<Piece, THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>> | null = null;
  private readonly counts: Record<Piece, number> = { hand: 0, banner: 0 };
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly size = new THREE.Vector3();
  private static readonly UP = new THREE.Vector3(0, 1, 0);

  /** Bàn tay rộng `width` ở độ cao `height` trên (x, z), ngón chỉ về hướng `angle`. Càng cao càng to, như đang lao xuống. */
  hand(x: number, z: number, width: number, height: number, angle: number): void {
    this.put('hand', x, 0.08 + height, z, width * (1 + height * 0.05), angle);
  }

  /** Lá phiên dài `length`, cán ở (x, z), cờ tung về hướng `angle`. */
  banner(x: number, height: number, z: number, angle: number, length: number): void {
    this.put('banner', x, height, z, length, angle);
  }

  reset(): void {
    this.counts.hand = this.counts.banner = 0;
    this.commit();
  }

  update(): void {
    this.commit();
    this.counts.hand = this.counts.banner = 0;
  }

  dispose(): void {
    if (!this.meshes) return;
    for (const mesh of Object.values(this.meshes)) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
  }

  private commit(): void {
    if (!this.meshes) return;
    for (const piece of Object.keys(MAX) as Piece[]) {
      this.meshes[piece].count = this.counts[piece];
      this.meshes[piece].instanceMatrix.needsUpdate = true;
    }
  }

  private put(piece: Piece, x: number, y: number, z: number, length: number, angle: number): void {
    this.meshes ??= this.load();
    if (this.counts[piece] >= MAX[piece]) return;
    this.position.set(x, y, z);
    this.rotation.setFromAxisAngle(ElderArt.UP, -angle);
    this.size.set(length, 1, length);
    this.meshes[piece].setMatrixAt(this.counts[piece]++, this.matrix.compose(this.position, this.rotation, this.size));
  }

  private load(): NonNullable<ElderArt['meshes']> {
    // `ratio` là cao chia ngang của ảnh. Bàn tay neo ở giữa, phiên neo ở cán (mép trái).
    const make = (piece: Piece, ratio: number, pivot: number) => {
      const url = `${FOLDER}${piece}.webp`;
      const texture = new THREE.TextureLoader().load(url, undefined, undefined, () => console.warn(`Missing ${url}`));
      texture.colorSpace = THREE.SRGBColorSpace;
      const geometry = new THREE.PlaneGeometry(1, ratio).rotateX(-Math.PI / 2).translate(pivot, 0, 0);
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      const mesh = new THREE.InstancedMesh(geometry, material, MAX[piece]);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    return { hand: make('hand', 0.53, 0), banner: make('banner', 0.56, 0.5) };
  }
}
