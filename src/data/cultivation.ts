/**
 * @file Cảnh giới Ngưng Khí (`CULTIVATION`): 9 tầng, mỗi tầng ba kì, mỗi bậc tăng bao nhiêu sát thương và máu, giá bằng Linh Thạch, và ba mốc đổi cách chơi (`CULTIVATION.perks`, tầng 3, 6, 9).
 * Luật tính nằm ở src/engine/systems/Cultivation.ts, bản lưu chỉ nhớ số bậc đã lên. Tên cảnh giới và tên kì ở locale.ts.
 */

/** Ba kì của một tầng, theo thứ tự. */
export const CULTIVATION_PHASES = ['early', 'middle', 'late'] as const;
export type CultivationPhase = (typeof CULTIVATION_PHASES)[number];

export const CULTIVATION = {
  /** Số tầng. Người mới ở tầng 1 Sơ kì, nên số lần nâng là `layers * 3 - 1`. */
  layers: 9,
  /**
   * Mỗi lần nâng cộng thêm chừng này phần sát thương và máu tối đa: `phase` khi sang kì kế, `layer` khi sang tầng mới,
   * `milestone` khi sang tầng chia hết cho `milestoneEvery`. Tổng cả cảnh giới là 40% (người dùng chốt ngày 2026-12-29, trước đó 20%).
   */
  gain: { phase: 0.01, layer: 0.02, milestone: 0.04 },
  milestoneEvery: 3,
  /** Linh lực tối đa được cộng thêm mỗi lần nâng, cùng nhịp với `gain`. Tổng cả cảnh giới là 40 trên gốc `GUARD.max`. */
  spirit: { phase: 1, layer: 2, milestone: 4 },
  /**
   * Mốc đổi cách chơi, mở ngay khi lên tới tầng đó (Sơ kì). `value` là số lượt đổi thẻ thêm (`reroll`), số thẻ được chọn lúc
   * vào trận (`startCard`), hoặc phần cộng vào tầm hút Linh Khí (`magnet`). Mở mốc nào thì game hiện bảng báo một lần.
   */
  perks: [
    { id: 'reroll', layer: 3, value: 1 },
    { id: 'startCard', layer: 6, value: 1 },
    { id: 'magnet', layer: 9, value: 0.5 },
  ],
  /** Giá của lần nâng thứ `n`, đếm từ 0: `base + linear * n`, làm tròn tới `round` Linh Thạch. Sang tầng mới thì nhân `layerScale`. */
  cost: { base: 400, linear: 250, layerScale: 1.5, round: 10 },
} as const;

export type CultivationPerkId = (typeof CULTIVATION.perks)[number]['id'];
export const CULTIVATION_PERK_IDS: readonly CultivationPerkId[] = CULTIVATION.perks.map(({ id }) => id);
