/**
 * @file Diễn biến của sân Tâm Hải: Tâm ma sang giai đoạn cuối thì trời chuyển đỏ, đài nứt, vành ngoài vỡ chìm và vùng đi lại co lại.
 * Nghe `enemy:phase` qua `RunEvents`, đổi hình và cỡ sân qua `ArenaBuilder`, đổi trời qua `SkyMood`. Sân khác thì không làm gì. Số liệu ở src/data/mindSea.ts.
 */
import { MIND_SEA } from '../../data/mindSea';
import type { RunEvents } from '../core/RunEvents';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { SkyMood } from '../sandbox/SkyMood';
import type { GameSystem } from './GameSystem';

export class MindSeaSystem implements GameSystem {
  private isRaging = false;
  private rage = 0;

  constructor(private readonly arena: ArenaBuilder, private readonly sky: SkyMood, events: RunEvents) {
    events.on('enemy:phase', (enemy) => {
      if (enemy.isBoss && arena.current.scene === 'mindSea') this.isRaging = true;
    });
  }

  reset(): void {
    this.isRaging = false;
    if (this.rage > 0) this.apply(0);
  }

  update(dt: number): void {
    if (!this.isRaging || this.rage >= 1) return;
    this.apply(Math.min(1, this.rage + dt / MIND_SEA.rageTime));
  }

  private apply(rage: number): void {
    this.rage = rage;
    const { radius, rageRadius } = MIND_SEA;
    // Sân đã đổi (về thôn) thì `ArenaBuilder` tự đặt lại cỡ của sân mới.
    if (this.arena.current.scene === 'mindSea') {
      this.arena.confine(rage > 0 ? radius + (rageRadius - radius) * rage : undefined);
      this.arena.setRage(rage);
    }
    this.sky.setBloodMoon(rage);
  }
}
