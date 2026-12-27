/**
 * @file Đài bế quan cạnh viên châu của Tư Đồ Nam: đài đá thấp khắc trận đồ bát quái phát sáng, giữa có bồ đoàn cỏ.
 * Vẽ hoàn toàn bằng code. `VillageScene` sở hữu và cập nhật; vị trí và số liệu ở `SECLUSION` trong src/data/story.ts, `VillageHUD` mở bảng Độ kiếp.
 */
import * as THREE from 'three';
import { SECLUSION } from '../../data/story';
import { drawTrigrams } from '../core/bagua';

/** Đài chỉ nhô một chút, để bước lên mà chân không chìm vào đá. */
const HEIGHT = 0.04;

export class SeclusionAltar {
  readonly group = new THREE.Group();

  private readonly runes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private time = 0;

  constructor() {
    const { position, radius, color } = SECLUSION;
    this.group.name = 'seclusionAltar';
    this.group.position.set(position.x, 0, position.z);
    const flat = (size: number): THREE.PlaneGeometry => new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2);
    // Đá và bồ đoàn nhận đèn của sân, nên tối theo ngày đêm như mọi vật khác.
    const solid = (size: number, height: number, map: THREE.Texture): THREE.Mesh => {
      const mesh = new THREE.Mesh(flat(size), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1 }));
      mesh.position.y = height;
      mesh.receiveShadow = true;
      return mesh;
    };
    this.runes = new THREE.Mesh(flat(radius * 1.8), new THREE.MeshBasicMaterial({
      map: paint(512, paintRunes), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    }));
    this.runes.position.y = HEIGHT + 0.004;
    this.group.add(solid(radius * 2, HEIGHT, paint(512, paintStone)), this.runes, solid(radius * 0.72, HEIGHT + 0.008, paint(256, paintCushion)));
  }

  update(dt: number): void {
    const { glow, spin } = SECLUSION;
    this.time += dt;
    this.runes.rotation.y += spin * dt;
    this.runes.material.opacity = glow * (0.85 + Math.sin(this.time * 1.3) * 0.15);
  }
}

function paint(size: number, draw: (ctx: CanvasRenderingContext2D, half: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    draw(ctx, size / 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function disc(ctx: CanvasRenderingContext2D, radius: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
}

function ring(ctx: CanvasRenderingContext2D, radius: number, width: number, stroke: string): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
}

/** Đá xám phong rêu: viền ngoài sẫm, tám phiến ghép, lấm tấm rêu. */
function paintStone(ctx: CanvasRenderingContext2D, half: number): void {
  disc(ctx, half * 0.98, '#565b55');
  disc(ctx, half * 0.9, '#8a8d82');
  ring(ctx, half * 0.9, half * 0.02, '#3d423d');
  ring(ctx, half * 0.42, half * 0.02, '#4a4f49');
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + Math.PI / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * half * 0.42, Math.sin(angle) * half * 0.42);
    ctx.lineTo(Math.cos(angle) * half * 0.9, Math.sin(angle) * half * 0.9);
    ctx.stroke();
  }
  // Rêu và vết sạn đặt theo công thức, để lần nào vẽ cũng giống nhau.
  for (let i = 0; i < 260; i++) {
    const angle = i * 2.39996;
    const reach = half * 0.94 * Math.sqrt((i + 0.5) / 260);
    ctx.fillStyle = i % 5 === 0 ? 'rgb(84 112 62 / 55%)' : 'rgb(40 44 40 / 18%)';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * reach, Math.sin(angle) * reach, half * (i % 5 === 0 ? 0.028 : 0.01), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Vòng phù văn và bát quái, nét trắng để nhuộm màu bằng vật liệu. */
function paintRunes(ctx: CanvasRenderingContext2D, half: number): void {
  ctx.fillStyle = ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  ring(ctx, half * 0.94, 6, '#ffffff');
  ring(ctx, half * 0.86, 2, '#ffffff');
  ring(ctx, half * 0.5, 4, '#ffffff');
  drawTrigrams(ctx, half * 0.685, half * 0.22, half * 0.032);
}

/** Bồ đoàn cỏ tết tròn. */
function paintCushion(ctx: CanvasRenderingContext2D, half: number): void {
  disc(ctx, half * 0.98, '#6f5a2e');
  disc(ctx, half * 0.86, '#b59a5a');
  for (let radius = 0.72; radius > 0.1; radius -= 0.15) ring(ctx, half * radius, half * 0.045, '#8a7340');
  ctx.strokeStyle = 'rgb(84 66 30 / 60%)';
  ctx.lineWidth = half * 0.03;
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * half * 0.16, Math.sin(angle) * half * 0.16);
    ctx.lineTo(Math.cos(angle) * half * 0.84, Math.sin(angle) * half * 0.84);
    ctx.stroke();
  }
}
