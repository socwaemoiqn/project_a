/**
 * @file Hình của vòng đứng giữ: Rương phong ấn (`CHEST_LOOK`) và Tế đàn (`ALTAR_LOOK`). Vật ở giữa, vòng trận đồ trên sàn và cung tiến độ chạy theo thời gian đã đứng giữ.
 * `EncounterSystem` đặt chỗ và cập nhật. Màu vàng và ngọc, không dùng đỏ vì đỏ là vùng cảnh báo đòn. Tài nguyên GPU nằm trong scene.
 */
import * as THREE from 'three';
import { configurePixelTexture } from '../core/AssetRegistry';
import { paintPixels } from './SpriteBatch';

const ART = [
  '..oooooooooo..',
  '.oyjjjjjjjjyo.',
  'oyjwwjjjjjjjyo',
  'oyjjjjjjjjjjyo',
  'oyyyyyyggyyyyo',
  'ooooooggoooooo',
  'oyddddggddddyo',
  'oyjjjjjjjjjjyo',
  'oyjjjjjjjjjjyo',
  'oydddddddddyyo',
  'oooooooooooooo',
];
const PALETTE = { o: '#06241f', y: '#e0b045', j: '#2f9e7c', w: '#b9ffe2', d: '#1c6450', g: '#ffef9a' };
const ALTAR_ART = [
  '......ff......',
  '.....fwwf.....',
  '....fwwwwf....',
  '.....ffff.....',
  '.oooooooooooo.',
  '.osssssssssso.',
  '..oddddddddo..',
  '....osssso....',
  '....osddso....',
  '...osssssso...',
  '.oooooooooooo.',
];
export interface RingLook {
  art: readonly string[];
  palette: Readonly<Record<string, string>>;
  width: number;
  height: number;
  /** Màu vòng và màu cung tiến độ. */
  ring: number;
  fill: number;
}

export const CHEST_LOOK: RingLook = { art: ART, palette: PALETTE, width: 1.25, height: 1, ring: 0x5fe0b0, fill: 0xf0c763 };
export const ALTAR_LOOK: RingLook = {
  art: ALTAR_ART, palette: { o: '#1a1030', s: '#7a6aa8', d: '#4a3d74', f: '#b98cff', w: '#f4eaff' },
  width: 1.25, height: 1, ring: 0xb98cff, fill: 0xf4eaff,
};
const SEGMENTS = 96;
/** Số chỉ số đỉnh của một lát vành trong `RingGeometry`. */
const PER_SEGMENT = 6;

const flat = (geometry: THREE.BufferGeometry, color: number, opacity: number, height: number): THREE.Mesh => {
  const mesh = new THREE.Mesh(
    geometry.rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }),
  );
  mesh.position.y = height;
  return mesh;
};

export class SealedRing {
  readonly group = new THREE.Group();
  private clock = 0;
  private readonly centre: THREE.Mesh;
  /** Vẽ với bán kính 1 rồi phóng to theo sự kiện. */
  private readonly floor = new THREE.Group();
  private readonly fill: THREE.Mesh;
  private readonly edge: THREE.Mesh;
  private readonly progress: THREE.Mesh;

  constructor({ art, palette, width, height, ring, fill }: RingLook) {
    this.centre = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height).translate(0, height / 2, 0),
      new THREE.MeshBasicMaterial({ map: configurePixelTexture(new THREE.CanvasTexture(paintPixels(art, palette))), side: THREE.DoubleSide, alphaTest: 0.5 }),
    );
    this.fill = flat(new THREE.CircleGeometry(1, 48), ring, 0.12, 0.035);
    this.edge = flat(new THREE.RingGeometry(0.95, 1, SEGMENTS), ring, 0.7, 0.045);
    this.progress = flat(new THREE.RingGeometry(0.82, 0.93, SEGMENTS, 1, Math.PI / 2, -Math.PI * 2), fill, 0.95, 0.05);
    this.floor.add(this.fill, this.edge, this.progress);
    this.group.add(this.floor, this.centre);
    this.group.visible = false;
  }

  show(x: number, z: number, radius: number): void {
    this.group.position.set(x, 0, z);
    this.floor.scale.set(radius, 1, radius);
    this.clock = 0;
    this.group.visible = true;
    this.progress.geometry.setDrawRange(0, 0);
  }

  hide(): void {
    this.group.visible = false;
  }

  /** @param ratio phần đã giữ, 0..1 */
  draw(dt: number, ratio: number, isInside: boolean, billboard: THREE.Quaternion): void {
    this.clock += dt;
    this.progress.geometry.setDrawRange(0, Math.round(SEGMENTS * ratio) * PER_SEGMENT);
    (this.fill.material as THREE.MeshBasicMaterial).opacity = isInside ? 0.24 + Math.sin(this.clock * 8) * 0.05 : 0.1;
    this.centre.quaternion.copy(billboard);
    this.centre.position.y = 0.1 + Math.sin(this.clock * 2.4) * 0.08;
  }
}
