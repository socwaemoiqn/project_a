import type { DamageSource, WeaponId } from '../../data/weapons';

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
    slash: 0, skill: 0, dragon: 0, bagua: 0, ngu_kiem: 0, kiem_tran: 0, thanh_lien: 0, thien_loi: 0, phong_luan: 0,
  };
  /** Thời điểm nhận từng vũ khí. Nguồn không có ở đây thì có từ đầu ván. */
  private readonly ownedSince = new Map<DamageSource, number>();

  reset(): void {
    for (const source of Object.keys(this.amounts) as DamageSource[]) this.amounts[source] = 0;
    this.ownedSince.clear();
  }

  /** Ghi thời điểm nhận những vũ khí vừa có thêm. Gọi lại nhiều lần không đổi thời điểm cũ. */
  track(levels: Readonly<Record<WeaponId, number>>, time: number): void {
    for (const id of Object.keys(levels) as WeaponId[]) {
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
        // Ít nhất một giây, để vũ khí vừa nhận không ra con số vô lý.
        perSecond: this.amounts[source] / Math.max(1, time - (this.ownedSince.get(source) ?? 0)),
      }))
      .sort((a, b) => b.amount - a.amount);
  }
}
