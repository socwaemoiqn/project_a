/**
 * @file Trạng thái tạm thời đang phủ lên cả bầy quái: đi chậm lại và nhận thêm sát thương.
 * `RainSystem` và `DodgeSystem` ghi, `SpawnSystem` đọc tốc độ và `CombatSystem` đọc sát thương, nên hai hệ thống đó không cần biết tới từng chiêu.
 */
import type { EnemyRank } from '../../data/difficulty';

export class HordeCondition {
  /** Nhân với tốc độ đi của quái theo hạng. */
  readonly pace: Record<EnemyRank, number> = { minion: 1, elite: 1, champion: 1, boss: 1 };
  /** Nhân thêm vào tốc độ đi của quái thường và Thạch Ma trong một nhịp sau cú né hoàn hảo. `clear` không đụng tới, vì đó là việc của `DodgeSystem`. */
  dodgePace = 1;
  /** Nhân với sát thương lên quái. */
  damageTaken = 1;

  set(pace: Readonly<Record<EnemyRank, number>>, damageTaken: number): void {
    Object.assign(this.pace, pace);
    this.damageTaken = damageTaken;
  }

  /** Tốc độ đi của một hạng, gộp mọi nguồn. */
  paceOf(rank: EnemyRank, isChampion: boolean): number {
    return this.pace[rank] * (!isChampion && (rank === 'minion' || rank === 'elite') ? this.dodgePace : 1);
  }

  clear(): void {
    this.pace.minion = this.pace.elite = this.pace.champion = this.pace.boss = this.damageTaken = 1;
  }
}
