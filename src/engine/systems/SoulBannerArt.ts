/**
 * @file Hình tuyệt kỹ Vạn Hồn Phiên (đòn `soulBanner` trong enemySpecials.ts): lá hồn phiên khổng lồ, cầu hồn tụ trên đỉnh cờ, bàn tay quỷ và trụ hồn.
 * Đòn gọi các hàm vẽ mỗi frame còn thấy; `update` chốt hình của frame đó, nên đòn bị ngắt thì hình tự biến mất.
 * Ảnh vẽ bằng scripts/blender/soul_banner.py, chỉ tải khi boss tung đòn.
 */
import * as THREE from 'three';
import type { FrameContext, GameSystem } from './GameSystem';

const FOLDER = 'assets/effects/banner/';
/** Cỡ từng hình trên sân, theo đơn vị của sân. Gốc hình ở chân. */
const SIZE = { banner: [4, 7.4], hand: [2.6, 3.6], pillar: [2.7, 4.7] } as const;
const MAX = { banner: 1, hand: 2, pillar: 3 } as const;
/** Lớp của cầu hồn, từ ngoài vào: cỡ, màu, độ đậm. */
const ORB = [
  { scale: 1.6, color: 0x4a179a, opacity: 0.45 },
  { scale: 1, color: 0xa45cff, opacity: 0.8 },
  { scale: 0.45, color: 0xfaf0ff, opacity: 1 },
] as const;

type Piece = keyof typeof SIZE;

export class SoulBannerArt implements GameSystem {
  readonly group = new THREE.Group();

  private readonly sphere = new THREE.SphereGeometry(1, 24, 16);
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [this.sphere];
  private readonly orbs: readonly THREE.Mesh[];
  private meshes: Record<Piece, THREE.InstancedMesh> | null = null;
  private readonly counts: Record<Piece, number> = { banner: 0, hand: 0, pillar: 0 };
  private hasOrb = false;
  private clock = 0;
  private readonly billboard = new THREE.Quaternion();
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly size = new THREE.Vector3();

  constructor() {
    this.orbs = ORB.map(({ color, opacity }) => {
      const material = new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      this.materials.push(material);
      const mesh = new THREE.Mesh(this.sphere, material);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    });
  }

  /** Lá hồn phiên đứng ở (x, z), đã trồi lên `rise` phần (0..1). */
  banner(x: number, z: number, rise: number): void {
    this.put('banner', x, z, 1, rise);
  }

  /** Bàn tay quỷ chộp lên ở (x, z). */
  hand(x: number, z: number, rise: number): void {
    this.put('hand', x, z, 0.85 + rise * 0.15, rise);
  }

  /** Trụ hồn; `shake` là độ giật khi vừa trúng đòn, 0..1. */
  pillar(x: number, z: number, rise: number, shake: number): void {
    this.put('pillar', x + Math.sin(this.clock * 60) * shake * 0.12, z, 1 + shake * 0.08, rise);
  }

  /** Cầu hồn tụ trên đỉnh cờ. */
  orb(x: number, y: number, z: number, radius: number): void {
    this.hasOrb = true;
    this.orbs.forEach((mesh, i) => {
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(radius * ORB[i].scale * (1 + Math.sin(this.clock * 19 + i * 2) * 0.08));
    });
  }

  reset(): void {
    this.counts.banner = this.counts.hand = this.counts.pillar = 0;
    this.hasOrb = false;
    this.commit();
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.clock += dt;
    this.billboard.copy(billboard);
    this.commit();
    this.counts.banner = this.counts.hand = this.counts.pillar = 0;
    this.hasOrb = false;
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    if (this.meshes) for (const mesh of Object.values(this.meshes)) mesh.dispose();
  }

  private commit(): void {
    for (const mesh of this.orbs) mesh.visible = this.hasOrb;
    if (!this.meshes) return;
    for (const piece of Object.keys(SIZE) as Piece[]) {
      const mesh = this.meshes[piece];
      mesh.count = this.counts[piece];
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private put(piece: Piece, x: number, z: number, wide: number, tall: number): void {
    this.meshes ??= this.load();
    if (this.counts[piece] >= MAX[piece] || tall <= 0) return;
    this.position.set(x, 0, z);
    this.size.set(wide, tall, 1);
    this.meshes[piece].setMatrixAt(this.counts[piece]++, this.matrix.compose(this.position, this.billboard, this.size));
  }

  private load(): Record<Piece, THREE.InstancedMesh> {
    const make = (piece: Piece): THREE.InstancedMesh => {
      const url = `${FOLDER}${piece}.png`;
      const texture = new THREE.TextureLoader().load(url, undefined, undefined, () => console.warn(`Missing ${url}`));
      texture.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(texture);
      const [width, height] = SIZE[piece];
      const geometry = new THREE.PlaneGeometry(width, height).translate(0, height / 2, 0);
      this.geometries.push(geometry);
      const material = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
      this.materials.push(material);
      const mesh = new THREE.InstancedMesh(geometry, material, MAX[piece]);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    return { banner: make('banner'), hand: make('hand'), pillar: make('pillar') };
  }
}
