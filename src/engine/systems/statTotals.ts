/**
 * @file Cách gộp các dòng cộng, nhân thành chỉ số cuối cùng.
 * `StatSheet` dùng cho chỉ số thật, bảng xem trước của thẻ (`forecastRows.ts`) dùng để tính "sau khi chọn", nên hai nơi luôn khớp.
 */
import { STAT_BASE, STAT_CAPS, STAT_FLOORS, STAT_IDS, type StatId, type StatModifier } from '../../data/stats';

/** `(gốc + tổng add) * tích multiply`, rồi cắt theo trần và sàn. Ghi vào `totals` để không cấp phát object mới. */
export function totalStats(modifiers: readonly StatModifier[], totals: Record<StatId, number> = { ...STAT_BASE }): Record<StatId, number> {
  for (const id of STAT_IDS) {
    let sum = 0;
    let product = 1;
    for (const { stat, add = 0, multiply = 1 } of modifiers) {
      if (stat !== id) continue;
      sum += add;
      product *= multiply;
    }
    totals[id] = Math.max(STAT_FLOORS[id] ?? -Infinity, Math.min(STAT_CAPS[id] ?? Infinity, (STAT_BASE[id] + sum) * product));
  }
  return totals;
}
