/**
 * @file Phần đánh của mốc 4 món mỗi bộ trang bị: Liệt Hỏa làm quái đang cháy nổ lan khi chết, Huyền Thủy đóng băng quái quanh người khi đỡ hoàn hảo.
 * Phần chỉ số của mốc 2 món nằm ở `Gear.ts`, hào quang ở `GearAura`. `RunFlow` báo số món đang mặc qua `setTiers`; số liệu ở `SET_BONUS` (src/data/gear.ts).
 */
import { SET_BONUS, type SetTiers } from '../../data/gear';
import type { RunEvents } from '../core/RunEvents';
import type { Enemy } from '../entities/Enemy';
import type { ObjectPool } from '../core/ObjectPool';
import type { CharacterController } from '../character/CharacterController';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { GameSystem } from './GameSystem';

/** Số vụ nổ tối đa chờ trong một frame; dư thì bỏ. */
const MAX_BURSTS = 24;
const FIRE_COLOR = 0xff8a2a;
const WATER_COLOR = 0x6cc8ff;

export interface SetBonusContext {
  events: RunEvents;
  combat: CombatSystem;
  enemies: ObjectPool<Enemy>;
  player: CharacterController;
  vfx: VFXManager;
}

export class SetBonusSystem implements GameSystem {
  private tiers: SetTiers = { fire: 0, water: 0 };
  /** Vụ nổ chờ tung ở frame sau, để không đánh lồng trong lúc một con đang chết. */
  private readonly bursts = Array.from({ length: MAX_BURSTS }, () => ({ x: 0, z: 0, damage: 0 }));
  private waiting = 0;
  private isFreezing = false;

  constructor(private readonly context: SetBonusContext) {
    context.events.on('enemy:killed', (enemy) => {
      if (this.tiers.fire < 4 || !enemy.afflictions.burn.isActive || this.waiting >= MAX_BURSTS) return;
      const burst = this.bursts[this.waiting++];
      burst.x = enemy.position.x;
      burst.z = enemy.position.z;
      burst.damage = enemy.maxHp * SET_BONUS.fire.burst.share;
    });
    context.events.on('player:perfectBlock', () => {
      if (this.tiers.water >= 4) this.isFreezing = true;
    });
  }

  setTiers(tiers: SetTiers): void {
    this.tiers = tiers;
  }

  update(): void {
    if (this.isFreezing) this.freezeAround();
    const count = this.waiting;
    if (count === 0) return;
    const { combat, vfx } = this.context;
    const { radius } = SET_BONUS.fire.burst;
    for (let i = 0; i < count; i++) {
      const { x, z, damage } = this.bursts[i];
      vfx.shockwave(x, z, radius, FIRE_COLOR);
      // Con chết vì vụ nổ này được xếp tiếp vào sau, nổ ở frame sau.
      combat.blast({ x, z, radius, damage, knockback: 1.5, element: 'fire', noAffliction: true, isFixed: true }, FIRE_COLOR, 'gearBurst', 'auto');
    }
    // Dồn các vụ mới xếp lên đầu bằng cách đổi chỗ, để không cấp phát mảng theo frame.
    for (let i = count; i < this.waiting; i++) {
      const used = this.bursts[i - count];
      this.bursts[i - count] = this.bursts[i];
      this.bursts[i] = used;
    }
    this.waiting -= count;
  }

  private freezeAround(): void {
    this.isFreezing = false;
    const { enemies, player, vfx } = this.context;
    const { radius, seconds } = SET_BONUS.water.freeze;
    const { x, z } = player.position;
    vfx.shockwave(x, z, radius, WATER_COLOR);
    for (const enemy of enemies.active) {
      if (enemy.isAlive && Math.hypot(enemy.position.x - x, enemy.position.z - z) <= radius + enemy.radius) enemy.freeze(seconds, true);
    }
  }

  reset(): void {
    this.waiting = 0;
    this.isFreezing = false;
  }
}
