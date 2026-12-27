/**
 * @file Luật của trận đấu một đối một (Tâm ma): gọi đối thủ lúc vào trận và đếm số lần người chơi trúng đòn.
 * `SandboxEngine` bật `isActive` theo `RunFlow.isDuel` và gọi `count` mỗi khi người chơi nhận đòn. Báo ra UI qua `duel:change`. Số liệu ở src/data/tamMa.ts.
 */
import { TAM_MA } from '../../data/tamMa';
import type { HitResult } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { BossSystem } from './BossSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export class DuelSystem implements GameSystem {
  /** Đang ở trận một đối một. Đặt trước khi ván được đưa về đầu, nên `reset` không xoá. */
  isActive = false;
  private hits = 0;
  private isCalled = false;

  constructor(private readonly bus: EventBus, private readonly boss: BossSystem) {}

  reset(): void {
    this.hits = 0;
    this.isCalled = false;
    this.report();
  }

  update(_: number, { canFight }: FrameContext): void {
    if (!this.isActive || this.isCalled || !canFight) return;
    this.isCalled = true;
    this.boss.summon(TAM_MA.boss, TAM_MA.scale);
  }

  /** Chỉ đòn làm mất máu mới tính. Né được hoặc đỡ được thì không. */
  count(result: Exclude<HitResult, 'IGNORED'>): void {
    if (!this.isActive || (result !== 'HIT' && result !== 'CRUSHED')) return;
    this.hits++;
    this.report();
  }

  private report(): void {
    this.bus.emit('duel:change', this.isActive ? { hits: this.hits } : null);
  }
}
