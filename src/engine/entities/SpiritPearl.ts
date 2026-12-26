/**
 * @file Viên châu phát sáng của Tư Đồ Nam trong sân nhà: viên đá vân mây lơ lửng, quầng sáng thở nhẹ, vài đốm linh khí bay quanh và vòng sáng trên sàn.
 * Vẽ hoàn toàn bằng code. `VillageScene` sở hữu và cập nhật; vị trí và số liệu ở `PEARL` trong src/data/story.ts, luật mở trang Tu luyện ở `VillageHUD`.
 */
import * as THREE from 'three';
import { NPC_FOOT_RINGS } from '../../data/footRings';
import { PEARL } from '../../data/story';
import { FootRing } from './FootRing';

export class SpiritPearl {
  readonly group = new THREE.Group();

  private readonly ring = new FootRing(NPC_FOOT_RINGS.situ_nan);
  private readonly floating = new THREE.Group();
  private readonly halo: THREE.Sprite;
  private readonly motes: readonly THREE.Sprite[];
  private time = 0;

  constructor() {
    const { position, size, halo, haloColor, motes, moteSize } = PEARL;
    this.group.name = 'spiritPearl';
    this.group.position.set(position.x, 0, position.z);
    const glow = paint(128, paintGlow);
    const glowMaterial = (opacity: number): THREE.SpriteMaterial => new THREE.SpriteMaterial({
      map: glow, color: haloColor, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    });
    // `Sprite` luôn quay hẳn về camera, nên viên châu nhìn từ trên cao vẫn tròn.
    this.halo = new THREE.Sprite(glowMaterial(0.6));
    this.halo.scale.setScalar(size * halo);
    this.halo.position.z = -0.02;
    const pearl = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint(256, paintPearl), depthWrite: false, fog: false, toneMapped: false }));
    pearl.scale.setScalar(size);
    const moteMaterial = glowMaterial(1);
    this.motes = Array.from({ length: motes }, () => new THREE.Sprite(moteMaterial));
    for (const mote of this.motes) mote.scale.setScalar(moteSize);
    this.floating.add(this.halo, pearl, ...this.motes);
    this.group.add(this.ring.mesh, this.floating);
  }

  update(dt: number): void {
    const { height, bob, speed, orbit, size, halo } = PEARL;
    this.time += dt;
    this.ring.update(dt);
    this.floating.position.y = height + Math.sin(this.time * speed) * bob;
    const breath = 0.5 + Math.sin(this.time * speed * 0.7) * 0.5;
    this.halo.material.opacity = 0.6 + breath * 0.3;
    this.halo.scale.setScalar(size * (halo + breath * 0.4));
    // Mỗi đốm một quỹ đạo nghiêng khác nhau, vòng ra sau rồi ra trước viên châu.
    for (let index = 0; index < this.motes.length; index++) {
      const mote = this.motes[index];
      const angle = this.time * (0.8 + index * 0.13) + (index * Math.PI * 2) / this.motes.length;
      const tilt = (index - (this.motes.length - 1) / 2) * 0.35;
      const x = Math.cos(angle) * orbit;
      const y = Math.sin(angle) * orbit * 0.3;
      mote.position.set(x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(angle) < 0 ? 0.08 : -0.01);
    }
  }
}

function paint(size: number, draw: (ctx: CanvasRenderingContext2D, center: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function paintGlow(ctx: CanvasRenderingContext2D, center: number): void {
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, 'rgb(255 255 255 / 100%)');
  gradient.addColorStop(0.35, 'rgb(255 255 255 / 42%)');
  gradient.addColorStop(1, 'rgb(255 255 255 / 0%)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, center * 2, center * 2);
}

/** Viên đá xám xanh, sáng từ trong ra, có vân mây xoắn. */
function paintPearl(ctx: CanvasRenderingContext2D, center: number): void {
  const radius = center * 0.94;
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.clip();
  const body = ctx.createRadialGradient(center * 0.72, center * 0.64, radius * 0.08, center, center, radius);
  body.addColorStop(0, '#f2fffb');
  body.addColorStop(0.35, '#9fe6d8');
  body.addColorStop(0.75, '#3f8f8c');
  body.addColorStop(1, '#173f46');
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, center * 2, center * 2);
  ctx.strokeStyle = 'rgb(236 255 248 / 72%)';
  ctx.lineWidth = center * 0.05;
  ctx.lineCap = 'round';
  // Ba cụm mây, mỗi cụm một vòng xoắn kéo thành đuôi dài.
  for (const [x, y, size, turn] of [[0.78, 1.02, 0.3, 0.3], [1.34, 0.72, 0.22, 2.6], [1.22, 1.42, 0.26, 4.4]] as const) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const angle = turn + t * Math.PI * 2.6;
      const reach = center * size * (0.12 + t);
      ctx.lineTo(center * x + Math.cos(angle) * reach, center * y + Math.sin(angle) * reach * 0.72);
    }
    ctx.stroke();
  }
}
