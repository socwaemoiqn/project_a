/**
 * @file Truyền tống trận ở sân giữa thôn: trận đồ bát quái phát sáng xoay chậm trên mặt sàn và một cột sáng mờ ở giữa.
 * Vẽ hoàn toàn bằng code. `VillageScene` sở hữu và cập nhật; vị trí và số liệu ở `PORTAL` trong src/data/story.ts, `VillageHUD` mở bảng Chọn Ải.
 */
import * as THREE from 'three';
import { PORTAL } from '../../data/story';
import { drawTrigrams } from '../core/bagua';

/** Trên mặt đường đất của thôn, dưới vòng sáng của nhân vật. */
const HEIGHT = 0.045;

export class TeleportArray {
  readonly group = new THREE.Group();

  private readonly floor: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly beam: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private time = 0;

  constructor() {
    const { position, radius, color, beam } = PORTAL;
    this.group.name = 'teleportArray';
    this.group.position.set(position.x, HEIGHT, position.z);
    const material = (map: THREE.Texture): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({
      map, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), material(paint(512, 512, paintArray)));
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.3, beam).translate(0, beam / 2, 0), material(paint(128, 256, paintBeam)));
    this.group.add(this.floor, this.beam);
  }

  update(dt: number, orientation: THREE.Quaternion): void {
    const { opacity, spin, beamOpacity } = PORTAL;
    this.time += dt;
    const pulse = Math.sin(this.time * 1.6);
    this.floor.rotation.y += spin * dt;
    this.floor.material.opacity = opacity * (0.88 + pulse * 0.12);
    this.beam.quaternion.copy(orientation);
    this.beam.material.opacity = beamOpacity * (0.8 + pulse * 0.2);
  }
}

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function paintArray(ctx: CanvasRenderingContext2D, size: number): void {
  const half = size / 2;
  ctx.translate(half, half);
  ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 12;
  for (const [radius, width] of [[0.94, 7], [0.87, 3], [0.56, 5], [0.24, 4]] as const) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, half * radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawTrigrams(ctx, half * 0.715, half * 0.24, half * 0.036);
  // Hai hình vuông lồng nhau trong vòng giữa.
  ctx.lineWidth = 3;
  for (const turn of [0, Math.PI / 4]) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) ctx.lineTo(Math.cos(turn + (i * Math.PI) / 2) * half * 0.55, Math.sin(turn + (i * Math.PI) / 2) * half * 0.55);
    ctx.closePath();
    ctx.stroke();
  }
}

/** Sáng nhất ở chân, mờ dần lên trên và ra hai bên. */
function paintBeam(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const across = ctx.createLinearGradient(0, 0, width, 0);
  across.addColorStop(0, 'rgb(255 255 255 / 0%)');
  across.addColorStop(0.5, 'rgb(255 255 255 / 100%)');
  across.addColorStop(1, 'rgb(255 255 255 / 0%)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, width, height);
  const up = ctx.createLinearGradient(0, 0, 0, height);
  up.addColorStop(0, 'rgb(0 0 0 / 0%)');
  up.addColorStop(1, 'rgb(0 0 0 / 100%)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = up;
  ctx.fillRect(0, 0, width, height);
}
