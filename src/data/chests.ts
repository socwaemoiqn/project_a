/**
 * @file Rương thưởng của tinh anh: các bậc, tỉ lệ ra, số nâng cấp mỗi bậc và nhịp mở.
 * `RunFlow` bốc bậc bằng `rollChestTier`, `ChestSystem` dùng tầm nhặt, `ChestModal` hiện tỉ lệ và chạy vòng quay, `AudioSFX` phát tiếng theo `ChestCue`.
 */

/** Xếp từ thấp đến cao: gỗ, ngọc, kim. */
export type ChestTierId = 'wood' | 'jade' | 'gold';

export interface ChestTier {
  id: ChestTierId;
  /** Xác suất ra đúng bậc này. Cộng lại phải bằng 1, và hiện nguyên trên bảng mở rương. */
  chance: number;
  /** Số nâng cấp nhận được, đều là thứ người chơi đang có. */
  upgrades: number;
  color: string;
}

export const CHEST_TIERS: readonly ChestTier[] = [
  { id: 'wood', chance: 0.65, upgrades: 1, color: '#d99a55' },
  { id: 'jade', chance: 0.27, upgrades: 2, color: '#5fe0b0' },
  { id: 'gold', chance: 0.08, upgrades: 3, color: '#ffd257' },
];

/** Rương hiện mỗi bậc chừng này giây rồi mới nhảy lên bậc kế hoặc bật nắp. */
export const CHEST_STEP = 0.7;

/** Vòng quay phần thưởng. Rương đóng nắp suốt lúc quay, quay xong mới bật. Thời gian tính bằng giây. */
export const CHEST_WHEEL = {
  /** Từ lúc bật nắp tới lúc thẻ hiện ra. */
  lid: 0.55,
  /** Lượt quay đầu, và các lượt sau của rương nhiều phần thưởng. */
  firstSpin: 2.2,
  nextSpin: 0.8,
  /** Số vòng quay trọn trước khi dừng, của lượt đầu và các lượt sau. */
  firstTurns: 3,
  nextTurns: 1,
  /** Dừng lại ở mỗi phần thưởng để kịp nhìn. */
  hold: 0.5,
  /** Ít món hơn mức này thì lặp lại cho kín vòng. */
  minSlots: 6,
} as const;

/** Một nhịp của bảng mở rương, UI báo cho engine phát tiếng. */
export type ChestCue =
  | { kind: 'tier'; tier: number }
  | { kind: 'lid' }
  /** `steps` là số món chạy qua kim trong `duration` giây. */
  | { kind: 'spin'; duration: number; steps: number }
  | { kind: 'land'; isUltimate: boolean };

/** Lại gần chừng này thì mở, đo từ tâm người chơi. */
export const CHEST_REACH = 1;

/**
 * Bốc một bậc.
 * @param pick số ngẫu nhiên 0..1
 */
export function rollChestTier(pick: number): number {
  let rest = pick;
  const index = CHEST_TIERS.findIndex(({ chance }) => (rest -= chance) < 0);
  return index < 0 ? 0 : index;
}
