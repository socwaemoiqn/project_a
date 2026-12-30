/**
 * @file Một vòng sáng nằm trên sàn dưới chân nhân vật, boss hoặc người trong thôn. Kiểu vòng và ai dùng vòng nào ở src/data/footRings.ts.
 * File này vẽ hình của từng kiểu (`PAINTERS`) và lo nhịp sáng, xoay, hiện dần. Dùng bởi `ModularCharacterRig`, `EnemyRenderer`, `VillageScene`.
 */
import * as THREE from 'three';
import { FIVE_ELEMENT_COLORS, FIVE_ELEMENTS } from '../../data/fiveElements';
import { FOOT_RING_STYLES, type FootRingSpec, type FootRingStyleId } from '../../data/footRings';

const TEXTURE_SIZE = 256;
/** Nét vòng nằm ở phần này của nửa cạnh ảnh, chừa chỗ cho quầng mờ bên ngoài. Kiểu mới phải giữ, để `radius` luôn đúng. */
const LINE_AT = 0.78;
/** Cao hơn bóng tiếp xúc và mặt đường đất của thôn. */
const HEIGHT = 0.055;
/** Hiện ra và tắt đi trong khoảng chừng này giây. */
const FADE_TIME = 0.3;

/** Vẽ bằng màu trắng, màu thật nhân vào sau. Riêng vòng ngũ hành vẽ sẵn năm màu. `center` cũng là nửa cạnh ảnh. */
const PAINTERS: Readonly<Record<FootRingStyleId, (ctx: CanvasRenderingContext2D, center: number) => void>> = {
  plain: (ctx, center) => {
    ctx.strokeStyle = ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(center, center, center * LINE_AT, 0, Math.PI * 2);
    ctx.stroke();
  },
  // Vòng gãy khúc như tia điện.
  spark: (ctx, center) => {
    ctx.strokeStyle = ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'miter';
    const points = 36;
    ctx.beginPath();
    for (let index = 0; index <= points; index++) {
      const angle = (index / points) * Math.PI * 2;
      const reach = center * (LINE_AT + (index % 2 === 0 ? -0.07 : 0.07) * (index % 6 < 2 ? 1.6 : 0.7));
      ctx.lineTo(center + Math.cos(angle) * reach, center + Math.sin(angle) * reach);
    }
    ctx.closePath();
    ctx.stroke();
  },
  // Vòng mảnh kèm sáu bông tuyết.
  frost: (ctx, center) => {
    ctx.strokeStyle = ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 6;
    const reach = center * LINE_AT;
    ctx.beginPath();
    ctx.arc(center, center, reach, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    for (let index = 0; index < 6; index++) {
      const angle = (index / 6) * Math.PI * 2;
      const x = center + Math.cos(angle) * reach;
      const y = center + Math.sin(angle) * reach;
      for (let arm = 0; arm < 3; arm++) {
        const turn = angle + (arm / 3) * Math.PI;
        const size = center * 0.13;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(turn) * size, y - Math.sin(turn) * size);
        ctx.lineTo(x + Math.cos(turn) * size, y + Math.sin(turn) * size);
        ctx.stroke();
      }
    }
  },
  auraFaint: (ctx, center) => {
    ctx.strokeStyle = ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(center, center, center * LINE_AT, 0, Math.PI * 2);
    ctx.stroke();
  },
  // Vòng đôi, giữa là tám nét trận pháp.
  auraBright: (ctx, center) => {
    ctx.strokeStyle = ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 9;
    const reach = center * LINE_AT;
    ctx.beginPath();
    ctx.arc(center, center, reach, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(center, center, reach * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 8;
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(center, center, reach * 0.91, angle, angle + 0.25);
      ctx.stroke();
    }
  },
  fiveElements: (ctx, center) => {
    ctx.shadowBlur = 16;
    ctx.lineWidth = 12;
    const step = (Math.PI * 2) / FIVE_ELEMENTS.length;
    FIVE_ELEMENTS.forEach((element, index) => {
      ctx.strokeStyle = ctx.shadowColor = `#${FIVE_ELEMENT_COLORS[element].toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      ctx.arc(center, center, center * LINE_AT, index * step, (index + 0.82) * step);
      ctx.stroke();
    });
  },
};

export class FootRing {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  private style: FootRingStyleId;
  private clock = 0;
  private strength = 0;

  constructor(spec: FootRingSpec) {
    this.style = spec.style;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2 / LINE_AT, 2 / LINE_AT).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: paint(spec.style), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }),
    );
    this.mesh.name = 'footRing';
    this.mesh.position.y = HEIGHT;
    this.setSpec(spec);
  }

  /** Đổi kiểu, cỡ và màu. */
  setSpec({ style, radius, color }: FootRingSpec): void {
    const { material, rotation, scale } = this.mesh;
    if (style !== this.style) {
      this.style = style;
      material.map?.dispose();
      material.map = paint(style);
      rotation.y = 0;
    }
    scale.setScalar(radius);
    material.color.setHex(color);
  }

  /** Gọi mỗi frame. `isShown` đổi thì vòng hiện ra hoặc mờ đi dần. */
  update(dt: number, isShown = true): void {
    const { opacity, pulse, pulseSpeed, spin } = FOOT_RING_STYLES[this.style];
    const { material, rotation } = this.mesh;
    this.clock += dt;
    this.strength = THREE.MathUtils.clamp(this.strength + (isShown ? dt : -dt) / FADE_TIME, 0, 1);
    material.opacity = (opacity + Math.sin(this.clock * pulseSpeed) * pulse) * this.strength;
    rotation.y += spin * dt;
    this.mesh.visible = this.strength > 0;
  }

  /** Tắt ngay, không mờ dần. */
  hide(): void {
    this.strength = 0;
    this.mesh.visible = false;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
  }
}

function paint(style: FootRingStyleId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) PAINTERS[style](ctx, TEXTURE_SIZE / 2);
  return new THREE.CanvasTexture(canvas);
}
