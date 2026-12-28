/**
 * @file Hình của hai chiêu Q theo skin: cây phiên (cột, lá cờ, ngọc đầu cột, vòng sáng trên sàn) và thanh kiếm băng.
 * Cả hai lấy từ kho dựng sẵn để không cấp phát giữa trận. `SkinSkillSystem` sở hữu và điều khiển.
 */
import * as THREE from 'three';

const BANNER_POOL = 10;
const SWORD_POOL = 56;
/** Trên bóng tiếp xúc, dưới vùng cảnh báo. */
const RING_Y = 0.045;
const POLE_HEIGHT = 2.4;
/** Phiên trồi lên trong chừng này giây. */
const RISE = 0.18;

export interface BannerView {
  readonly group: THREE.Group;
  readonly stand: THREE.Group;
  readonly cloth: THREE.Mesh;
  readonly ring: THREE.Mesh;
  readonly glow: THREE.MeshBasicMaterial;
  readonly fabric: THREE.MeshBasicMaterial;
  age: number;
}

export interface SwordView {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
}

const flat = (options: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...options });

/** Lưỡi kiếm nằm ngang, mũi quay về +x. */
function bladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0.55, 0);
  shape.lineTo(0.12, 0.11);
  shape.lineTo(-0.28, 0.05);
  shape.lineTo(-0.3, 0.17);
  shape.lineTo(-0.38, 0.03);
  shape.lineTo(-0.56, 0);
  shape.lineTo(-0.38, -0.03);
  shape.lineTo(-0.3, -0.17);
  shape.lineTo(-0.28, -0.05);
  shape.lineTo(0.12, -0.11);
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

export class SkinSkillArt {
  readonly group = new THREE.Group();
  readonly swords: readonly SwordView[];
  private readonly banners: readonly BannerView[];
  private nextBanner = 0;
  private readonly pole = new THREE.CylinderGeometry(0.04, 0.06, POLE_HEIGHT, 8).translate(0, POLE_HEIGHT / 2, 0);
  private readonly bar = new THREE.BoxGeometry(0.85, 0.06, 0.06).translate(0.38, POLE_HEIGHT - 0.12, 0);
  private readonly tip = new THREE.OctahedronGeometry(0.17).translate(0, POLE_HEIGHT + 0.14, 0);
  private readonly fabricShape = new THREE.PlaneGeometry(0.7, 1.15).translate(0.42, POLE_HEIGHT - 0.72, 0);
  private readonly sigil = new THREE.RingGeometry(0.13, 0.2, 6).translate(0.42, POLE_HEIGHT - 0.62, 0.02);
  private readonly ringShape = new THREE.RingGeometry(0.93, 1, 56).rotateX(-Math.PI / 2);
  private readonly blade = bladeGeometry();
  private readonly wood = flat({ color: 0x2b2233 });

  constructor() {
    this.group.name = 'skin-skills';
    this.banners = Array.from({ length: BANNER_POOL }, () => this.createBanner());
    this.swords = Array.from({ length: SWORD_POOL }, () => {
      const material = flat({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(this.blade, material);
      mesh.visible = false;
      this.group.add(mesh);
      return { mesh, material };
    });
  }

  /** Dựng một cây phiên tại (x, z) với vòng tầm đánh `radius`. Hết kho thì lấy lại cây cũ nhất. */
  raise(x: number, z: number, radius: number, color: number, cloth: number): BannerView {
    const view = this.banners[this.nextBanner];
    this.nextBanner = (this.nextBanner + 1) % BANNER_POOL;
    view.age = 0;
    view.group.position.set(x, 0, z);
    view.ring.scale.set(radius, 1, radius);
    view.glow.color.setHex(color);
    view.fabric.color.setHex(cloth);
    view.stand.scale.y = 0.01;
    view.group.visible = true;
    return view;
  }

  /** Lá cờ phất và phiên trồi lên. */
  sway(view: BannerView, dt: number): void {
    view.age += dt;
    view.stand.scale.y = Math.min(1, view.age / RISE);
    view.cloth.rotation.y = Math.sin(view.age * 6) * 0.3;
    view.glow.opacity = 0.75 + Math.sin(view.age * 9) * 0.2;
  }

  hide(): void {
    for (const banner of this.banners) banner.group.visible = false;
    for (const sword of this.swords) sword.mesh.visible = false;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const geometry of [this.pole, this.bar, this.tip, this.fabricShape, this.sigil, this.ringShape, this.blade]) geometry.dispose();
    for (const banner of this.banners) {
      banner.glow.dispose();
      banner.fabric.dispose();
    }
    for (const sword of this.swords) sword.material.dispose();
    this.wood.dispose();
  }

  private createBanner(): BannerView {
    const glow = flat({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const fabric = flat({ side: THREE.DoubleSide });
    const group = new THREE.Group();
    const stand = new THREE.Group();
    const cloth = new THREE.Mesh(this.fabricShape, fabric);
    cloth.add(new THREE.Mesh(this.sigil, glow));
    stand.add(new THREE.Mesh(this.pole, this.wood), new THREE.Mesh(this.bar, this.wood), new THREE.Mesh(this.tip, glow), cloth);
    const ring = new THREE.Mesh(this.ringShape, glow);
    ring.position.y = RING_Y;
    group.add(stand, ring);
    group.visible = false;
    this.group.add(group);
    return { group, stand, cloth, ring, glow, fabric, age: 0 };
  }
}
