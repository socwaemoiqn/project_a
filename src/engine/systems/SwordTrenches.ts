/**
 * @file Khe lửa tím Cự Kiếm để lại trên sàn (đòn `greatSword`, boss Triệu Khôi): vẽ khe và làm đau người đứng trong đó theo nhịp.
 * `greatSword` trong enemySpecials.ts tạo khe; dài, rộng, lâu và sát thương ghi ở đòn đó trong enemies.json.
 */
import * as THREE from 'three';
import type { CharacterController } from '../character/CharacterController';
import type { CombatSystem } from './CombatSystem';
import type { GameSystem } from './GameSystem';

/** Số khe cùng lúc. Khe mới thay khe cũ nhất. */
const COUNT = 6;
/** Đứng trong khe thì trúng lại sau chừng này giây. */
const HIT_GAP = 0.6;
/** Tắt dần trong chừng này giây cuối. */
const FADE = 0.6;

interface Trench {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  x: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
  width: number;
  damage: number;
  left: number;
}

export class SwordTrenches implements GameSystem {
  readonly group = new THREE.Group();
  private readonly trenches: readonly Trench[];
  private next = 0;
  private rest = 0;
  private clock = 0;

  constructor(private readonly player: CharacterController, private readonly combat: CombatSystem) {
    const geometry = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2);
    const map = paintTrench();
    this.trenches = Array.from({ length: COUNT }, () => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      mesh.visible = false;
      mesh.position.y = 0.018;
      return { mesh, x: 0, z: 0, dx: 1, dz: 0, length: 0, width: 0, damage: 0, left: 0 };
    });
    this.group.name = 'swordTrenches';
    this.group.add(...this.trenches.map(({ mesh }) => mesh));
  }

  /** Một khe thẳng từ (x, z) theo hướng đơn vị (dx, dz). */
  add(x: number, z: number, dx: number, dz: number, length: number, width: number, seconds: number, damage: number): void {
    const trench = this.trenches[this.next];
    this.next = (this.next + 1) % COUNT;
    Object.assign(trench, { x, z, dx, dz, length, width, damage, left: seconds });
    trench.mesh.position.set(x, 0.018, z);
    trench.mesh.rotation.y = -Math.atan2(dz, dx);
    trench.mesh.scale.set(length, 1, width);
    trench.mesh.visible = true;
  }

  update(dt: number): void {
    this.clock += dt;
    this.rest = Math.max(0, this.rest - dt);
    const { position, preset } = this.player;
    for (const trench of this.trenches) {
      if (trench.left <= 0) continue;
      trench.left = Math.max(0, trench.left - dt);
      trench.mesh.visible = trench.left > 0;
      trench.mesh.material.opacity = Math.min(1, trench.left / FADE) * (0.85 + Math.sin(this.clock * 12) * 0.15);
      const px = position.x - trench.x;
      const pz = position.z - trench.z;
      const along = px * trench.dx + pz * trench.dz;
      const across = Math.abs(px * trench.dz - pz * trench.dx);
      if (this.rest > 0 || trench.left === 0 || along < 0 || along > trench.length || across > trench.width / 2 + preset.radius * 0.3) continue;
      // Đang lướt thì không trúng, và cũng không tính nhịp.
      const result = this.combat.hitPlayer({ damage: trench.damage, knockback: 0, directionX: trench.dx, directionZ: trench.dz });
      if (result !== 'IGNORED') this.rest = HIT_GAP;
    }
  }

  reset(): void {
    this.rest = 0;
    for (const trench of this.trenches) {
      trench.left = 0;
      trench.mesh.visible = false;
    }
  }
}

/** Khe nứt: lõi trắng tím, viền tím loang ra, mép lởm chởm. */
function paintTrench(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const glow = ctx.createLinearGradient(0, 0, 0, 64);
    glow.addColorStop(0, 'rgba(110,30,200,0)');
    glow.addColorStop(0.5, 'rgba(150,60,240,0.75)');
    glow.addColorStop(1, 'rgba(110,30,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#f0d8ff';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#b050ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    for (let x = 16; x <= 256; x += 16) ctx.lineTo(x, 32 + ((x * 37) % 23) - 11);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
