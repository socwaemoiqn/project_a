/**
 * @file Hình của Rương phong ấn: rương ở giữa, vòng trận đồ trên sàn và cung tiến độ chạy theo thời gian đã đứng giữ.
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
const SIZE = { width: 1.25, height: 1 } as const;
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
  private readonly chest = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE.width, SIZE.height).translate(0, SIZE.height / 2, 0),
    new THREE.MeshBasicMaterial({ map: configurePixelTexture(new THREE.CanvasTexture(paintPixels(ART, PALETTE))), side: THREE.DoubleSide, alphaTest: 0.5 }),
  );
  /** Vẽ với bán kính 1 rồi phóng to theo sự kiện. */
  private readonly floor = new THREE.Group();
  private readonly fill = flat(new THREE.CircleGeometry(1, 48), 0x5fe0b0, 0.12, 0.035);
  private readonly edge = flat(new THREE.RingGeometry(0.95, 1, SEGMENTS), 0x5fe0b0, 0.7, 0.045);
  private readonly progress = flat(new THREE.RingGeometry(0.82, 0.93, SEGMENTS, 1, Math.PI / 2, -Math.PI * 2), 0xf0c763, 0.95, 0.05);

  constructor() {
    this.group.name = 'sealedRing';
    this.floor.add(this.fill, this.edge, this.progress);
    this.group.add(this.floor, this.chest);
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
    this.chest.quaternion.copy(billboard);
    this.chest.position.y = 0.1 + Math.sin(this.clock * 2.4) * 0.08;
  }
}
