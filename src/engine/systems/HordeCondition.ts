/**
 * @file Trạng thái tạm thời đang phủ lên cả bầy quái: đi chậm lại và nhận thêm sát thương.
 * `RainSystem` ghi, `SpawnSystem` đọc tốc độ và `CombatSystem` đọc sát thương, nên hai hệ thống đó không cần biết tới từng chiêu.
 */
import type { EnemyRank } from '../../data/difficulty';

export class HordeCondition {
  /** Nhân với tốc độ đi của quái theo hạng. */
  readonly pace: Record<EnemyRank, number> = { minion: 1, elite: 1, champion: 1, boss: 1 };
  /** Nhân với sát thương lên quái. */
  damageTaken = 1;

  set(pace: Readonly<Record<EnemyRank, number>>, damageTaken: number): void {
    Object.assign(this.pace, pace);
    this.damageTaken = damageTaken;
  }

  clear(): void {
    this.pace.minion = this.pace.elite = this.pace.champion = this.pace.boss = this.damageTaken = 1;
  }
}
