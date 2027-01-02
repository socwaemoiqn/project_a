/**
 * @file Thiên lôi đánh xuống sàn: vòng cảnh báo đỏ, rồi sét giáng và gây sát thương cho người chơi đứng trong vòng.
 * Không biết vì sao có sét. `TribulationSystem` và `AnomalySystem` đang gọi (mỗi bên một bộ riêng), trận khác cần sét thì gọi `cast` như vậy. Né hoặc đỡ được như mọi đòn.
 */
import type * as THREE from 'three';
import type { SkyStrikeShape } from '../../data/tribulation';
import type { CharacterController } from '../character/CharacterController';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';

export interface SkyStrikeContext {
  player: CharacterController;
  arena: ArenaBuilder;
  combat: CombatSystem;
  vfx: VFXManager;
  /** Một tia vừa đánh xuống (x, z). */
  onStrike(x: number, z: number, radius: number): void;
}

interface Strike {
  readonly telegraph: Telegraph;
  shape: SkyStrikeShape | null;
  x: number;
  z: number;
  damage: number;
  time: number;
  isFromMajor: boolean;
}

const WARNING_COLOR = 0xff2a1f;
/** Số tia tạo sẵn, đủ cho loạt dày nhất. Thiếu thì tự tạo thêm, vì không bao giờ được đánh mà thiếu cảnh báo. */
const IDLE_STRIKES = 4;

export class SkyStrikes {
  private readonly strikes: Strike[] = [];

  constructor(private readonly context: SkyStrikeContext) {
    for (let i = 0; i < IDLE_STRIKES; i++) this.create();
  }

  /** Còn tia nào đang chờ đánh xuống. */
  get isActive(): boolean {
    for (const { shape } of this.strikes) if (shape) return true;
    return false;
  }

  /** Báo trước một tia ở (x, z), kéo vào trong sân nếu nằm ngoài. */
  cast(x: number, z: number, shape: SkyStrikeShape, damage: number): void {
    const strike = this.strikes.find((candidate) => !candidate.shape) ?? this.create();
    strike.shape = shape;
    const { halfSize } = this.context.arena;
    strike.x = Math.min(halfSize, Math.max(-halfSize, x));
    strike.z = Math.min(halfSize, Math.max(-halfSize, z));
    strike.damage = damage;
    strike.isFromMajor = this.context.combat.isMajorStrike;
    strike.time = 0;
    strike.telegraph.showCircle(strike.x, strike.z, shape.radius);
  }

  /** Bỏ mọi tia chưa đánh. */
  clear(): void {
    for (const strike of this.strikes) this.release(strike);
  }

  update(dt: number, billboard: THREE.Quaternion, color: number): void {
    const { player, combat, vfx, onStrike } = this.context;
    for (const strike of this.strikes) {
      const { shape, x, z } = strike;
      if (!shape) continue;
      strike.time += dt;
      strike.telegraph.setProgress(strike.time / shape.fuse);
      if (strike.time < shape.fuse) continue;
      this.release(strike);
      vfx.lightningStrike(x, z, shape.radius, billboard, color);
      onStrike(x, z, shape.radius);
      const dx = player.position.x - x;
      const dz = player.position.z - z;
      if (Math.hypot(dx, dz) > shape.radius + player.preset.radius * 0.5) continue;
      combat.hitPlayer({ damage: strike.damage, knockback: shape.knockback, directionX: dx || 0.01, directionZ: dz, isFromMajor: strike.isFromMajor });
    }
  }

  private release(strike: Strike): void {
    strike.shape = null;
    strike.telegraph.hide();
  }

  private create(): Strike {
    const strike: Strike = { telegraph: this.context.vfx.createTelegraph(WARNING_COLOR, true), shape: null, x: 0, z: 0, damage: 0, time: 0, isFromMajor: false };
    this.strikes.push(strike);
    return strike;
  }
}
