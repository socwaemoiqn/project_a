/**
 * @file Cảnh giới Ngưng Khí (`CULTIVATION`): 9 tầng, mỗi tầng ba kì, mỗi bậc tăng bao nhiêu sát thương và máu, và giá bằng Linh Thạch.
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
   * `milestone` khi sang tầng chia hết cho `milestoneEvery`. Tổng cả cảnh giới là 20%, trần đã chốt cho phần tu luyện.
   */
  gain: { phase: 0.005, layer: 0.01, milestone: 0.02 },
  milestoneEvery: 3,
  /** Giá của lần nâng thứ `n`, đếm từ 0: `base + linear * n`, làm tròn tới `round` Linh Thạch. Sang tầng mới thì nhân `layerScale`. */
  cost: { base: 200, linear: 90, layerScale: 1.5, round: 10 },
} as const;
