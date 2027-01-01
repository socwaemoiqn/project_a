/**
 * @file Sổ ghi sát thương của ván theo từng nguồn.
 * `CombatSystem` ghi vào, bảng tổng kết (`DamageTable`) hiển thị. Danh sách nguồn là `DamageSource` trong skills.ts.
 */
import { CARD_SOURCES, SKILL_IDS, type DamageSource, type SkillId } from '../../data/skills';
import { SPELL_IDS } from '../../data/spells';
import { fillRecord } from '../core/records';

/** Một dòng của bảng sát thương. */
export interface DamageEntry {
  source: DamageSource;
  amount: number;
  /** Trung bình mỗi giây, tính từ lúc có nguồn này. */
  perSecond: number;
}

/** Cộng dồn sát thương thật của ván theo nguồn. Mọi ô có sẵn từ đầu, nên cộng thêm không tốn bộ nhớ. */
export class DamageLedger {
  private readonly amounts: Record<DamageSource, number> = {
    slash: 0, reflect: 0, environment: 0, nguHanh: 0, gearBurst: 0, phan_than: 0, chan_song: 0, extreme: 0, slam: 0, sword: 0, dragon: 0, bagua: 0, freeze: 0, ...fillRecord(SPELL_IDS, 0), ...fillRecord(SKILL_IDS, 0), ...fillRecord(CARD_SOURCES, 0),
  };
  /** Thời điểm nhận từng kỹ năng. Nguồn không có ở đây thì có từ đầu ván. */
  private readonly ownedSince = new Map<DamageSource, number>();

  reset(): void {
    for (const source of Object.keys(this.amounts) as DamageSource[]) this.amounts[source] = 0;
    this.ownedSince.clear();
  }

  /** Ghi thời điểm nhận những kỹ năng vừa có thêm. Gọi lại nhiều lần không đổi thời điểm cũ. */
  track(levels: Readonly<Record<SkillId, number>>, time: number): void {
    for (const id of SKILL_IDS) {
      if (levels[id] > 0 && !this.ownedSince.has(id)) this.ownedSince.set(id, time);
    }
  }

  add(source: DamageSource, amount: number): void {
    this.amounts[source] += amount;
  }

  /** Các nguồn đã gây sát thương, nhiều nhất đứng trước. */
  report(time: number): DamageEntry[] {
    return (Object.keys(this.amounts) as DamageSource[])
      .filter((source) => this.amounts[source] > 0)
      .map((source) => ({
        source,
        amount: this.amounts[source],
        // Ít nhất một giây, để kỹ năng vừa nhận không ra con số vô lý.
        perSecond: this.amounts[source] / Math.max(1, time - (this.ownedSince.get(source) ?? 0)),
      }))
      .sort((a, b) => b.amount - a.amount);
  }
}
