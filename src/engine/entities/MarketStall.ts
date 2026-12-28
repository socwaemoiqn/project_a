/**
 * @file Gian Thương Các ở mép sân giữa thôn: quầy gỗ, bốn cột, mái vải đỏ, biển hiệu và mấy lọ đan.
 * Vẽ hoàn toàn bằng code, nhận đèn của sân nên tối theo ngày đêm. `VillageScene` sở hữu; vị trí ở `SHOP` trong src/data/story.ts, `VillageHUD` mở `ShopDialog`.
 */
import * as THREE from 'three';
import { SHOP } from '../../data/story';

const WOOD = 0x6b4a2b;
const CLOTH = 0x9c3527;
const TRIM = 0xe0b655;

export class MarketStall {
  readonly group = new THREE.Group();

  constructor() {
    this.group.name = 'marketStall';
    this.group.position.set(SHOP.position.x, 0, SHOP.position.z);
    const material = (color: number): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: 1 });
    const wood = material(WOOD);
    const cloth = material(CLOTH);
    const trim = material(TRIM);
    const jade = material(0x5fb89c);
    const add = (geometry: THREE.BufferGeometry, look: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
      const mesh = new THREE.Mesh(geometry, look);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    add(new THREE.BoxGeometry(2.4, 0.8, 0.7), wood, 0, 0.4, 0.35);
    add(new THREE.BoxGeometry(2.6, 0.12, 0.9), trim, 0, 0.86, 0.35);
    const post = new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8);
    for (const x of [-1.25, 1.25]) for (const z of [-0.6, 0.75]) add(post, wood, x, 1.1, z);
    // Hai mái dốc, mép trước viền vàng.
    const slope = new THREE.BoxGeometry(2.95, 0.1, 0.95);
    add(slope, cloth, 0, 2.38, -0.34).rotation.x = -0.36;
    add(slope, cloth, 0, 2.38, 0.49).rotation.x = 0.36;
    add(new THREE.BoxGeometry(3, 0.12, 0.1), trim, 0, 2.2, 0.95);
    const jar = new THREE.SphereGeometry(0.16, 10, 8);
    for (const [x, look] of [[-0.75, cloth], [-0.25, jade], [0.3, trim], [0.8, jade]] as const) add(jar, look, x, 1.08, 0.35);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), new THREE.MeshBasicMaterial({ map: paintSign(), toneMapped: false }));
    sign.position.set(0, 1.98, 1.02);
    this.group.add(sign);
  }
}

/** Biển hiệu chữ vàng trên nền ngọc sẫm. */
function paintSign(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#12302f';
    ctx.fillRect(0, 0, 500, 140);
    ctx.strokeStyle = ctx.fillStyle = '#f0c763';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 484, 124);
    ctx.font = 'bold 68px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Thương Các', 250, 76);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
