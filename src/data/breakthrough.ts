/**
 * @file Nhịp của hiệu ứng lúc lên bậc ở trang Tu luyện (`BREAKTHROUGH`): hạt ngọc bay, số chạy, chữ nổi, biển ngang và lời khen của Tư Đồ Nam.
 * Dùng bởi `useBreakthrough`, `BreakthroughBanner`, `StoneFlight`, `CultivationPanel` và `RealmRoute`. Hình dáng ở các class `realm-`, `breakthrough`, `stone-` trong global.css. Giá và mức cộng nằm ở cultivation.ts.
 */

/** 1 là lên kì kế trong cùng tầng, 2 là sang tầng mới, 3 là bậc cuối cùng của cảnh giới. */
export type RaiseLevel = 1 | 2 | 3;

/** Mọi khoảng thời gian tính bằng giây. */
export const BREAKTHROUGH = {
  /** Mỗi lần nâng có `count` hạt, hạt sau bay chậm hơn hạt trước `gap`. Trên màn hình không bao giờ quá `max` hạt. */
  motes: { count: 4, max: 12, seconds: 0.5, gap: 0.03 },
  /** Phần trăm đang cộng chạy từ số cũ tới số mới. */
  count: 0.4,
  /** Chữ nổi trên đầu nhân vật ở mức 1. */
  float: 1.2,
  /** Đoạn đường sang tầng mới sáng dần, rồi nhân vật tới nơi và vòng sáng nở ra. */
  path: 0.4,
  arrive: 0.45,
  /** Biển ngang ở lại bao lâu, tính từ lúc hiện ra. */
  banner: { 2: 1.8, 3: 2.6 },
  /** Lời khen của Tư Đồ Nam. Hết khoảng này thì mọi hiệu ứng của lần nâng cũng được gỡ, nên đừng ngắn hơn biển ngang. */
  praise: { 1: 2.5, 2: 2.5, 3: 4.5 },
} as const;
