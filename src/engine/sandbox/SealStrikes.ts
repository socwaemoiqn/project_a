/**
 * @file Ba đòn đánh thường của dạng Bạch phát, thay vệt chém kiếm: điểm chỉ (tia chỉ quang), chưởng (chưởng ảnh bay tới) và đại ấn giáng xuống.
 * Chỉ là hình; tầm và sát thương vẫn là của đòn đánh thường trong `PlayerActions`. `VFXManager` giữ và cập nhật; hình vẽ bằng canvas, dùng pool.
 */
import * as THREE from 'three';
import { drawTrigrams } from '../core/bagua';

/** 0 điểm chỉ, 1 chưởng, 2 đại ấn; đi lần lượt theo nhịp combo. */
export type SealMove = 0 | 1 | 2;

/** Mỗi loại hình giữ sẵn chừng này bản. */
const POOL = 4;
const FINGER_TIME = 0.28;
const PALM_TIME = 0.34;
const SEAL_TIME = 0.5;
/** Độ cao của tay ra đòn. */
const HAND_HEIGHT = 1.05;

type Kind = 'beam' | 'burst' | 'palm' | 'sealFloor' | 'sealFall';

interface Piece {
  kind: Kind;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** Âm nghĩa là chưa tới lúc hiện. */
  time: number;
  duration: number;
  readonly from: THREE.Vector3;
  readonly to: THREE.Vector3;
  size: number;
  isActive: boolean;
}

export class SealStrikes {
  readonly group = new THREE.Group();
  private readonly pools: Record<Kind, Piece[]>;
  private readonly cursor: Record<Kind, number> = { beam: 0, burst: 0, palm: 0, sealFloor: 0, sealFall: 0 };
  private readonly local = new THREE.Vector3();
  private readonly inverse = new THREE.Quaternion();

  constructor() {
    const upright = new THREE.PlaneGeometry(1, 1);
    // Tia chỉ mọc ra từ tay, nên gốc nằm ở mép trái.
    const beam = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
    const floor = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const seal = paintTexture(paintSeal);
    this.pools = {
      beam: this.createPool('beam', beam, paintTexture(paintBeam)),
      burst: this.createPool('burst', upright, paintTexture(paintBurst)),
      palm: this.createPool('palm', upright, paintTexture(paintPalm)),
      sealFloor: this.createPool('sealFloor', floor, seal),
      sealFall: this.createPool('sealFall', upright, seal),
    };
  }

  /**
   * @param origin chân người ra đòn
   * @param aimX,aimZ hướng đánh trên mặt sàn, đã chuẩn hoá
   * @param reach tầm đánh thật, hình dừng quanh đó
   */
  strike(origin: THREE.Vector3, billboard: THREE.Quaternion, aimX: number, aimZ: number, move: SealMove, reach: number): void {
    // Hướng đánh nhìn trên màn hình, và phần chiều dài còn lại sau khi camera nhìn xiên.
    this.local.set(aimX, 0, aimZ).applyQuaternion(this.inverse.copy(billboard).invert());
    const angle = Math.atan2(this.local.y, this.local.x);
    const foreshorten = Math.hypot(this.local.x, this.local.y);
    if (move === 0) {
      const beam = this.spawn('beam', FINGER_TIME, (reach + 0.4) * foreshorten);
      beam.from.set(origin.x + aimX * 0.35, origin.y + HAND_HEIGHT, origin.z + aimZ * 0.35);
      beam.to.copy(beam.from);
      beam.mesh.quaternion.copy(billboard);
      beam.mesh.rotateZ(angle);
      const burst = this.spawn('burst', FINGER_TIME * 0.8, 1.35, 0.07);
      burst.from.set(origin.x + aimX * (reach + 0.5), origin.y + HAND_HEIGHT, origin.z + aimZ * (reach + 0.5));
      burst.to.copy(burst.from);
      burst.mesh.quaternion.copy(billboard);
      return;
    }
    if (move === 1) {
      // Một chưởng ảnh chính và hai bóng mờ nối sau.
      for (let i = 0; i < 3; i++) {
        const palm = this.spawn('palm', PALM_TIME, (2.35 - i * 0.45) * (reach / 2.4), i * 0.045);
        palm.from.set(origin.x + aimX * 0.4, origin.y + HAND_HEIGHT, origin.z + aimZ * 0.4);
        palm.to.set(origin.x + aimX * reach, origin.y + HAND_HEIGHT, origin.z + aimZ * reach);
        palm.mesh.quaternion.copy(billboard);
        if (aimX < 0) palm.mesh.rotateY(Math.PI);
      }
      return;
    }
    const x = origin.x + aimX * reach * 0.65;
    const z = origin.z + aimZ * reach * 0.65;
    const floor = this.spawn('sealFloor', SEAL_TIME, reach * 1.35, 0.1);
    floor.from.set(x, 0.05, z);
    floor.to.copy(floor.from);
    const fall = this.spawn('sealFall', SEAL_TIME * 0.6, reach * 0.8);
    fall.from.set(x, 3.2, z);
    fall.to.set(x, 0.55, z);
    fall.mesh.quaternion.copy(billboard);
  }

  update(dt: number): void {
    for (const pool of Object.values(this.pools)) {
      for (const piece of pool) if (piece.isActive) this.advance(piece, dt);
    }
  }

  private advance(piece: Piece, dt: number): void {
    piece.time += dt;
    if (piece.time < 0) return;
    const t = piece.time / piece.duration;
    const { mesh, size } = piece;
    if (t >= 1) {
      piece.isActive = false;
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const out = 1 - (1 - t) ** 3;
    const fade = Math.min(1, (1 - t) * 2.2);
    mesh.position.lerpVectors(piece.from, piece.to, out);
    mesh.material.opacity = fade;
    switch (piece.kind) {
      case 'beam':
        mesh.scale.set(size * Math.min(1, t * 3.5), 0.85 * (1 - t * 0.6), 1);
        break;
      case 'burst':
        mesh.scale.setScalar(size * (0.45 + 0.75 * out));
        break;
      case 'palm':
        mesh.scale.setScalar(size * (0.6 + 0.55 * out));
        break;
      case 'sealFloor':
        // Ấn đập xuống: to hơn một chút rồi co về đúng cỡ.
        mesh.scale.setScalar(size * (1 + 0.35 * Math.max(0, 1 - t * 5)));
        mesh.rotation.y = t * 0.5;
        break;
      case 'sealFall':
        mesh.position.lerpVectors(piece.from, piece.to, t * t);
        mesh.scale.setScalar(size * (1.25 - 0.25 * t));
        mesh.material.opacity = Math.min(1, t * 5) * fade;
        break;
    }
  }

  private spawn(kind: Kind, duration: number, size: number, delay = 0): Piece {
    const piece = this.pools[kind][this.cursor[kind]];
    this.cursor[kind] = (this.cursor[kind] + 1) % this.pools[kind].length;
    piece.time = -delay;
    piece.duration = duration;
    piece.size = size;
    piece.isActive = true;
    piece.mesh.visible = false;
    return piece;
  }

  private createPool(kind: Kind, geometry: THREE.PlaneGeometry, map: THREE.Texture): Piece[] {
    // Chưởng sinh ba bản mỗi đòn.
    const count = kind === 'palm' ? POOL * 3 : POOL;
    return Array.from({ length: count }, () => {
      const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      // Đòn đánh vẽ đè lên quái và sàn để lúc nào cũng thấy; ấn trên sàn thì không.
      material.depthTest = kind === 'sealFloor';
      const mesh = new THREE.Mesh(geometry, material);
      mesh.visible = false;
      mesh.renderOrder = 3;
      this.group.add(mesh);
      return { kind, mesh, material, time: 0, duration: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), size: 1, isActive: false };
    });
  }
}

function paintTexture(paint: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(128, 128);
    paint(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Viền quầng lam tím để hình bạc trắng vẫn nổi trên cỏ và đất sáng. */
function glow(ctx: CanvasRenderingContext2D, blur: number): void {
  ctx.shadowColor = '#5a4fd0';
  ctx.shadowBlur = blur;
}

function paintBeam(ctx: CanvasRenderingContext2D): void {
  glow(ctx, 26);
  const body = ctx.createLinearGradient(-128, 0, 128, 0);
  body.addColorStop(0, 'rgba(160,170,255,0)');
  body.addColorStop(0.55, 'rgba(200,214,255,0.95)');
  body.addColorStop(1, '#ffffff');
  ctx.fillStyle = body;
  // Thân tia thon dần về phía tay, đầu nhọn.
  ctx.beginPath();
  ctx.moveTo(-124, 0);
  ctx.quadraticCurveTo(20, -30, 122, 0);
  ctx.quadraticCurveTo(20, 30, -124, 0);
  ctx.fill();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-90, 0);
  ctx.quadraticCurveTo(40, -8, 122, 0);
  ctx.quadraticCurveTo(40, 8, -90, 0);
  ctx.fill();
}

function paintBurst(ctx: CanvasRenderingContext2D): void {
  glow(ctx, 20);
  ctx.strokeStyle = '#eef3ff';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.moveTo(-7, -20);
    ctx.lineTo(0, i % 2 === 0 ? -112 : -80);
    ctx.lineTo(7, -20);
    ctx.fill();
    ctx.restore();
  }
}

function paintPalm(ctx: CanvasRenderingContext2D): void {
  glow(ctx, 30);
  const fill = ctx.createRadialGradient(0, 30, 10, 0, 10, 120);
  fill.addColorStop(0, '#ffffff');
  fill.addColorStop(1, 'rgba(178,196,255,0.85)');
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineCap = 'round';
  // Bốn ngón, ngón cái, rồi lòng bàn tay.
  ctx.lineWidth = 26;
  for (const [x, top, tip] of [[-42, -68, -50], [-14, -92, -17], [16, -98, 19], [45, -76, 54]]) {
    ctx.beginPath();
    ctx.moveTo(x * 0.8, 10);
    ctx.lineTo(tip, top);
    ctx.stroke();
  }
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(-34, 52);
  ctx.lineTo(-88, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(2, 44, 56, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  // Xoáy linh lực giữa lòng bàn tay.
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(90,79,208,0.8)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const angle = i * 0.24;
    const radius = 3 + i * 0.5;
    ctx.lineTo(2 + Math.cos(angle) * radius, 44 + Math.sin(angle) * radius);
  }
  ctx.stroke();
}

function paintSeal(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(70,60,170,0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, 16);
  ctx.strokeStyle = '#eef3ff';
  for (const [radius, width] of [[116, 7], [102, 3], [60, 5]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  drawTrigrams(ctx, 81, 30, 5);
  ctx.font = 'bold 78px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('滅', 0, 4);
}
