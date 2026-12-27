/**
 * @file Cơ Duyên: thẻ đổi lối chơi trong một trận. Lúc nào được chọn, mỗi lần mấy thẻ, điểm của thẻ, quái bù bao nhiêu và
 * tác dụng của từng thẻ. `BoonSystem` đọc file này, `DifficultySystem` đọc phần bù. Tên và mô tả ở `boons` trong locale.ts.
 * Đợt 1 lượt 1 mới có 5 thẻ Phàm; thẻ Linh và Tiên thêm vào `BOONS` sau.
 */

export const CO_DUYEN = {
  /** Được chọn khi màn đã qua chừng này phần thời gian, mỗi mốc một lần. */
  at: [0.1, 0.4, 0.65],
  /** Số thẻ mỗi lần. */
  offer: 3,
  /** Số lần đổi thẻ trong một trận. */
  rerolls: 1,
} as const;

/**
 * Quái bù khoảng một nửa sức mạnh của bộ thẻ, tính theo điểm, không theo tay nghề. Có hiệu lực từ đợt kế tiếp.
 * XP mỗi con giảm đúng theo số quái tăng. Sát thương quái, tinh anh và boss không đổi.
 */
export const BOON_PRESSURE = {
  maxPoints: 10,
  /** Mỗi điểm thêm chừng này phần số quái. */
  count: 0.03,
  /** Mỗi điểm thêm chừng này phần máu quái thường. */
  hp: 0.015,
} as const;

export type BoonTier = 'common';

/** Điểm của mỗi phẩm. */
export const BOON_POINTS: Readonly<Record<BoonTier, number>> = { common: 1 };

export type BoonEffect =
  /** Lướt ngắn tốn `cost` linh lực. */
  | { readonly kind: 'dashCost'; readonly cost: number }
  /** Lướt xong, mọi sát thương tăng `damage` trong `seconds` giây. */
  | { readonly kind: 'dashFury'; readonly damage: number; readonly seconds: number }
  /** Máu dưới `below` phần máu tối đa thì nhận ít hơn `reduction` sát thương. */
  | { readonly kind: 'lowHpGuard'; readonly below: number; readonly reduction: number }
  /** `delay` giây không mất máu thì mỗi giây hồi `perSecond` phần máu tối đa. */
  | { readonly kind: 'restRegen'; readonly delay: number; readonly perSecond: number }
  /** Đỡ trúng đòn thì hất văng và làm choáng trong vùng rộng gấp `scale`. */
  | { readonly kind: 'parryReach'; readonly scale: number };

export const BOON_IDS = ['khinh_than', 'thua_thang', 'co_thu', 'duong_khi', 'phan_chan'] as const;
export type BoonId = (typeof BOON_IDS)[number];

export const BOONS: Readonly<Record<BoonId, { readonly tier: BoonTier; readonly effect: BoonEffect }>> = {
  khinh_than: { tier: 'common', effect: { kind: 'dashCost', cost: 20 } },
  thua_thang: { tier: 'common', effect: { kind: 'dashFury', damage: 0.25, seconds: 1.5 } },
  co_thu: { tier: 'common', effect: { kind: 'lowHpGuard', below: 0.4, reduction: 0.25 } },
  duong_khi: { tier: 'common', effect: { kind: 'restRegen', delay: 5, perSecond: 0.01 } },
  phan_chan: { tier: 'common', effect: { kind: 'parryReach', scale: 1.5 } },
};
