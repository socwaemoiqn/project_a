/**
 * @file Hào quang Trúc Cơ quanh người chơi, vẽ bằng code: quầng sáng trên sàn và đốm linh khí bay lên. Địa Đạo sáng nhẹ, Thiên Đạo thêm vòng tia xoay và nhiều đốm hơn.
 * `ModularCharacterRig` sở hữu, `RunFlow` đặt phẩm. Màu và mức hào quang ở `FOUNDATION` trong src/data/foundation.ts. Không đỏ, vì đỏ là màu vùng cảnh báo.
 */
import * as THREE from 'three';
import { FOUNDATION, type FoundationGrade } from '../../data/foundation';

/** Mức 1 là nhẹ, mức 2 là riêng của phẩm cao nhất. */
const LEVELS = [
  { glow: 0.3, motes: 7, rays: false },
  { glow: 0.45, motes: 14, rays: true },
] as const;
const MAX_MOTES = 14;
const TEXTURE_SIZE = 128;

export class FoundationAura {
  readonly group = new THREE.Group();

  private readonly soft = paint((ctx, c) => {
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, c * 2, c * 2);
  });
  private readonly spokes = paint((ctx, c) => {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(angle - 0.07) * c * 0.55, c + Math.sin(angle - 0.07) * c * 0.55);
      ctx.lineTo(c + Math.cos(angle) * c * 0.98, c + Math.sin(angle) * c * 0.98);
      ctx.lineTo(c + Math.cos(angle + 0.07) * c * 0.55, c + Math.sin(angle + 0.07) * c * 0.55);
      ctx.fill();
    }
  });
  private readonly plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private readonly glow = new THREE.Mesh(this.plane, glowing(new THREE.MeshBasicMaterial({ map: this.soft })));
  private readonly rays = new THREE.Mesh(this.plane, glowing(new THREE.MeshBasicMaterial({ map: this.spokes, opacity: 0.5 })));
  private readonly mote = glowing(new THREE.SpriteMaterial({ map: this.soft }));
  private readonly motes: THREE.Sprite[] = [];
  private level: (typeof LEVELS)[number] | null = null;
  private clock = 0;

  constructor() {
    this.group.name = 'foundationAura';
    this.glow.scale.setScalar(2.4);
    this.glow.position.y = 0.04;
    this.rays.scale.setScalar(2.2);
    this.rays.position.y = 0.045;
    this.group.add(this.glow, this.rays);
    for (let i = 0; i < MAX_MOTES; i++) {
      const sprite = new THREE.Sprite(this.mote);
      this.motes.push(sprite);
      this.group.add(sprite);
    }
    this.set(null);
  }

  /** Phẩm không có hào quang, hoặc null, thì ẩn hẳn. */
  set(grade: FoundationGrade | null): void {
    const aura = grade ? FOUNDATION[grade].aura : 0;
    this.level = aura === 0 ? null : LEVELS[aura - 1];
    this.group.visible = this.level !== null;
    if (!this.level || !grade) return;
    const { color } = FOUNDATION[grade];
    for (const material of [this.glow.material, this.rays.material, this.mote]) material.color.setHex(color);
    this.glow.material.opacity = this.level.glow;
    this.rays.visible = this.level.rays;
    for (let i = 0; i < MAX_MOTES; i++) this.motes[i].visible = i < this.level.motes;
  }

  update(dt: number): void {
    if (!this.level) return;
    this.clock += dt;
    this.glow.material.opacity = this.level.glow * (0.85 + Math.sin(this.clock * 2.4) * 0.15);
    this.rays.rotation.y += dt * 0.5;
    for (let i = 0; i < this.level.motes; i++) {
      // Mỗi đốm một pha, bay lên rồi nhỏ dần, lệch nhau bằng góc vàng để không xếp hàng.
      const age = (this.clock * 0.45 + i / this.level.motes) % 1;
      const angle = i * 2.4 + this.clock * 0.6;
      const reach = 0.45 + (i % 3) * 0.13;
      this.motes[i].position.set(Math.cos(angle) * reach, 0.1 + age * 1.7, Math.sin(angle) * reach);
      this.motes[i].scale.setScalar(0.16 * Math.sin(age * Math.PI));
    }
  }

  dispose(): void {
    this.group.removeFromParent();
    this.plane.dispose();
    this.soft.dispose();
    this.spokes.dispose();
    this.glow.material.dispose();
    this.rays.material.dispose();
    this.mote.dispose();
  }
}

/** Sáng cộng dồn, không ghi độ sâu, và giữ nguyên màu khi qua tone mapping. */
function glowing<T extends THREE.MeshBasicMaterial | THREE.SpriteMaterial>(material: T): T {
  material.transparent = true;
  material.blending = THREE.AdditiveBlending;
  material.depthWrite = false;
  material.fog = false;
  material.toneMapped = false;
  return material;
}

function paint(draw: (ctx: CanvasRenderingContext2D, center: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, TEXTURE_SIZE / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
