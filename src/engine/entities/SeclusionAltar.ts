/**
 * @file Phần động của động phủ bế quan: trận tụ linh và bồ đoàn trên bệ đá, vòng phù văn trên cửa động, hai thác nước, vân sáng và viền
 * bọt của hai hồ sen. Vách đá, cửa động, hồ và bệ nằm trong `props.glb` (scripts/blender/village.py).
 * `VillageScene` sở hữu và cập nhật; vị trí và số liệu ở `SECLUSION` trong src/data/story.ts, `VillageHUD` mở bảng Độ kiếp.
 */
import * as THREE from 'three';
import { SECLUSION } from '../../data/story';
import { drawTrigrams } from '../core/bagua';

/** Ngay trên mặt bệ đá, đủ thấp để chân không chìm vào. */
const HEIGHT = 0.042;

type Flat = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

export class SeclusionAltar {
  readonly group = new THREE.Group();

  private readonly runes: Flat;
  private readonly seal: Flat;
  private readonly fall: THREE.CanvasTexture;
  private readonly caustics: THREE.CanvasTexture;
  private readonly foam: Flat[] = [];
  private time = 0;

  constructor() {
    const { position, radius, color, falls, ponds, seal } = SECLUSION;
    this.group.name = 'seclusionAltar';
    this.group.position.set(position.x, 0, position.z);
    const flat = (width: number, depth = width): THREE.PlaneGeometry => new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
    const glowing = (map: THREE.Texture, tint: number, opacity = 1): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({
      map, color: tint, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    });
    this.runes = new THREE.Mesh(flat(radius * 1.9), glowing(paint(512, 512, paintRunes), color));
    this.runes.position.y = HEIGHT;
    // Bồ đoàn nhận đèn của sân, nên tối theo ngày đêm như mọi vật khác.
    const cushion = new THREE.Mesh(flat(radius * 0.62), new THREE.MeshStandardMaterial({ map: paint(256, 256, paintCushion), transparent: true, depthWrite: false, roughness: 1 }));
    cushion.position.y = HEIGHT + 0.004;
    cushion.receiveShadow = true;
    this.seal = new THREE.Mesh(new THREE.PlaneGeometry(seal.radius * 2, seal.radius * 2), glowing(paint(256, 256, paintSeal), color));
    this.seal.position.set(0, seal.height, seal.z);
    this.group.add(this.runes, cushion, this.seal);

    this.fall = paint(128, 256, paintFall);
    this.caustics = paint(256, 256, paintCaustics);
    this.caustics.wrapS = this.fall.wrapS = this.fall.wrapT = this.caustics.wrapT = THREE.RepeatWrapping;
    const water = new THREE.MeshBasicMaterial({ map: this.fall, color: 0xd8f4f8, transparent: true, opacity: 1, depthWrite: false });
    const shine = glowing(this.caustics, 0x8fe6dc, ponds.caustics);
    const froth = paint(256, 256, paintFoam);
    [-1, 1].forEach((side, i) => {
      const height = falls.height[i];
      // Thác cong dần ra trước khi xuống tới hồ.
      const sheet = new THREE.PlaneGeometry(falls.width, height, 1, 12).translate(0, height / 2, 0);
      const points = sheet.attributes.position;
      for (let p = 0; p < points.count; p++) points.setZ(p, 0.6 * (1 - points.getY(p) / height) ** 2);
      const stream = new THREE.Mesh(sheet, water);
      stream.position.set(side * falls.offset, 0.05, falls.z);
      const pool = new THREE.CircleGeometry(1, 32).scale(ponds.rx, ponds.rz, 1).rotateX(-Math.PI / 2);
      const light = new THREE.Mesh(pool, shine);
      light.position.set(side * ponds.offset, 0.075, ponds.z + 0.2);
      const edge = new THREE.Mesh(flat(ponds.rx * 2.1, ponds.rz * 2.1), new THREE.MeshBasicMaterial({ map: froth, transparent: true, opacity: ponds.foam, depthWrite: false }));
      edge.position.set(side * ponds.offset, 0.08, ponds.z + 0.2);
      this.foam.push(edge);
      this.group.add(stream, light, edge);
    });
  }

  update(dt: number): void {
    const { glow, spin, falls } = SECLUSION;
    this.time += dt;
    const pulse = Math.sin(this.time * 1.3);
    this.runes.rotation.y += spin * dt;
    this.runes.material.opacity = glow * (0.85 + pulse * 0.15);
    this.seal.material.opacity = 0.75 + pulse * 0.25;
    this.seal.rotation.z -= spin * dt * 2;
    this.fall.offset.y = (this.time * falls.speed) % 1;
    this.caustics.offset.set(Math.sin(this.time * 0.35) * 0.08, (this.time * 0.03) % 1);
    this.foam.forEach((edge, i) => edge.scale.setScalar(1 + Math.sin(this.time * 2.1 + i * 2) * 0.012));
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

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, width: number): void {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

/** Vòng phù văn và bát quái, nét trắng để nhuộm màu bằng vật liệu. */
function paintRunes(ctx: CanvasRenderingContext2D, size: number): void {
  const half = size / 2;
  ctx.translate(half, half);
  ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  ring(ctx, 0, 0, half * 0.95, 6);
  ring(ctx, 0, 0, half * 0.66, 4);
  ring(ctx, 0, 0, half * 0.38, 3);
  drawTrigrams(ctx, half * 0.8, half * 0.2, half * 0.03);
}

/** Bồ đoàn cỏ tết tròn. */
function paintCushion(ctx: CanvasRenderingContext2D, size: number): void {
  const half = size / 2;
  ['#6f5a2e', '#b59a5a'].forEach((fill, i) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(half, half, half * (0.98 - i * 0.12), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = '#8a7340';
  for (let radius = 0.72; radius > 0.1; radius -= 0.15) ring(ctx, half, half, half * radius, half * 0.045);
}

/** Hai vòng lồng nhau và tám đốm quanh, phù ấn trên cửa động. */
function paintSeal(ctx: CanvasRenderingContext2D, size: number): void {
  const half = size / 2;
  ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  ring(ctx, half, half, half * 0.6, 9);
  ring(ctx, half, half, half * 0.4, 6);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.arc(half + Math.cos(angle) * half * 0.83, half + Math.sin(angle) * half * 0.83, half * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Vệt nước rơi dọc, lặp được theo chiều cao. Hai mép bên mờ đi. */
function paintFall(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  for (let i = 0; i < 90; i++) {
    const x = 8 + ((i * 0.618) % 1) * (width - 16);
    const y = ((i * 0.377) % 1) * height;
    const length = height * (0.18 + ((i * 0.211) % 1) * 0.35);
    const alpha = (0.4 + ((i * 0.459) % 1) * 0.55) * Math.sin((x / width) * Math.PI);
    ctx.fillStyle = `rgb(255 255 255 / ${Math.round(alpha * 100)}%)`;
    for (const shift of [0, -height]) ctx.fillRect(x, y + shift, 2 + (i % 4), length);
  }
}

/** Lưới vân sáng dưới nước: các vòng méo đan nhau, lặp được theo mọi phía. */
function paintCaustics(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.strokeStyle = '#ffffff';
  for (let i = 0; i < 46; i++) {
    const x = ((i * 0.618) % 1) * size;
    const y = ((i * 0.381 + 0.17) % 1) * size;
    const radius = size * (0.05 + ((i * 0.233) % 1) * 0.07);
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) ring(ctx, x + dx, y + dy, radius, 2);
  }
}

/** Viền bọt đứt đoạn quanh bờ hồ. */
function paintFoam(ctx: CanvasRenderingContext2D, size: number): void {
  const half = size / 2;
  ctx.fillStyle = '#eefaf8';
  for (let i = 0; i < 240; i++) {
    const angle = i * 2.39996;
    const reach = half * (0.88 + ((i * 0.317) % 1) * 0.08);
    ctx.beginPath();
    ctx.arc(half + Math.cos(angle) * reach, half + Math.sin(angle) * reach, 1.2 + ((i * 0.719) % 1) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
