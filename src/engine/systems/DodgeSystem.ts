/**
 * @file Né hoàn hảo: lướt đúng lúc đòn lao hoặc đạn chạm tới thì quái thường chậm lại một nhịp, qua `HordeCondition.dodgePace`.
 * `CharacterController` báo qua hook `onPerfectDodge`, `SandboxEngine` gọi `trigger` rồi lo chữ và tiếng. Số liệu ở `PERFECT_DODGE`.
 */
import { PERFECT_DODGE } from '../../data/encounters';
import type { GameSystem } from './GameSystem';
import type { HordeCondition } from './HordeCondition';

export class DodgeSystem implements GameSystem {
  private slow = 0;
  private rest = 0;

  constructor(private readonly horde: HordeCondition) {}

  /** @returns false nếu lần trước vừa được tính */
  trigger(): boolean {
    if (this.rest > 0) return false;
    this.rest = PERFECT_DODGE.cooldown;
    this.slow = PERFECT_DODGE.seconds;
    this.horde.dodgePace = PERFECT_DODGE.pace;
    return true;
  }

  update(dt: number): void {
    this.rest = Math.max(0, this.rest - dt);
    if (this.slow <= 0) return;
    this.slow -= dt;
    if (this.slow <= 0) this.horde.dodgePace = 1;
  }

  reset(): void {
    this.slow = this.rest = 0;
    this.horde.dodgePace = 1;
  }
}
