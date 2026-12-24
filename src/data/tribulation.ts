/**
 * @file Thiên Phạt: thiên lôi đánh xuống chỗ người chơi, dày dần theo số Thẻ Nghịch Thiên đã lấy.
 * `TribulationSystem` giữ nhịp, `SkyStrikes` đánh sét. Các thẻ ở `PACTS` trong upgrades.ts.
 */

/** Một tia thiên lôi. */
export interface SkyStrikeShape {
  /** Vòng cảnh báo hiện chừng này giây rồi sét mới đánh. */
  fuse: number;
  radius: number;
  /** Sát thương lúc mở màn, tăng theo độ khó của màn như quái thường. */
  damage: number;
  knockback: number;
}

export const TRIBULATION = {
  strike: { fuse: 1.1, radius: 1.7, damage: 14, knockback: 5 } satisfies SkyStrikeShape,
  /** Bậc 1 đứng đầu. Quá bậc cuối thì dùng bậc cuối. `interval` là số giây giữa hai loạt, `count` là số tia mỗi loạt. */
  ranks: [
    { interval: 15, count: 1 },
    { interval: 11.5, count: 2 },
    { interval: 9, count: 2 },
    { interval: 7, count: 3 },
    { interval: 5.5, count: 3 },
  ],
  /** Khoảng cách giữa hai tia trong một loạt. Tia đầu nhắm đúng chỗ người chơi, các tia sau lệch tối đa `scatter`. */
  gap: 0.4,
  scatter: 2.2,
  color: 0xc9a2ff,
} as const;
