/**
 * @file Chạy đồng hồ hiệu ứng bất lợi của cả bầy: trừ máu theo nhịp cháy và độc, tan lạnh, hết choáng và phá giáp.
 * Hiệu ứng do `CombatSystem.hurt` gây ra, trạng thái nằm ở `Enemy.afflictions`, số liệu ở afflictions.ts.
 */
import type { IncomingHit } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { DamageOverTime } from '../entities/DamageOverTime';
import type { Enemy } from '../entities/Enemy';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

/** Sát thương theo nhịp không hiện tia lửa, nên màu này không thấy trên màn hình. */
const UNSEEN = 0xffffff;

export class AfflictionSystem implements GameSystem {
  /** `isFixed` vì sát thương của đòn gốc đã nhân đủ hệ số rồi. */
  private readonly hit: IncomingHit = { damage: 0, directionX: 0, directionZ: 0, knockback: 0, isFixed: true, isLingering: true };

  constructor(private readonly enemies: ObjectPool<Enemy>, private readonly combat: CombatSystem) {}

  /** Ván đã ngã ngũ thì dừng, như mọi kỹ năng, để boss không chết vì cháy sau khi người chơi đã thua. */
  update(dt: number, { canFight }: FrameContext): void {
    if (!canFight) return;
    const { active } = this.enemies;
    for (let i = 0; i < active.length; i++) {
      const enemy = active[i];
      // Đang bị giữ đứng yên thì mọi đồng hồ của nó cũng dừng.
      if (!enemy.isAlive || enemy.isFrozen) continue;
      const { afflictions } = enemy;
      afflictions.advance(dt);
      this.drain(enemy, afflictions.burn, dt);
      // Cháy có thể vừa giết nó.
      if (enemy.isAlive) this.drain(enemy, afflictions.poison, dt);
    }
  }

  private drain(enemy: Enemy, over: DamageOverTime, dt: number): void {
    this.hit.damage = over.advance(dt);
    if (this.hit.damage > 0) this.combat.hurt(enemy, this.hit, UNSEEN, over.source);
  }

  /** Trạng thái nằm trên từng con và được xoá khi nó sinh ra. */
  reset(): void {}
}
