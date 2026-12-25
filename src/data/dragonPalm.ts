/**
 * @file Chỉ số của Giáng Long Chưởng: hồi chiêu, số vòng xoay quanh nhân vật, quãng bay, tốc độ và sát thương của rồng.
 * `DragonSystem` cho rồng bay và gây sát thương, `CharacterController` giữ hồi chiêu.
 */

/**
 * Giáng Long Chưởng: chiêu thứ hai, dùng chung cho mọi nhân vật. Rồng xoắn từ thân người ra, bay quanh nhân
 * vật vài vòng, rồi uốn lượn về phía con trỏ chuột (không ngắm bằng chuột thì theo hướng đang đi, đứng yên thì theo hướng
 * mặt), xuyên qua quái và nổ ở cuối đường. Hướng chốt lúc đẩy chưởng. Khoảng cách theo đơn vị world, thời gian tính bằng giây.
 */
export const DRAGON_PALM = {
  /** Tính từ lúc đẩy chưởng, khi rồng rời thân người. */
  cooldown: 12,
  /**
   * Lúc xoay quanh nhân vật. `turns` là số vòng, nhận cả số lẻ như 0.5; bằng 0 thì rồng bay thẳng ra ngay. Mỗi con quái trúng
   * một lần trong lúc xoay, và vẫn trúng thêm được lúc rồng lao đi. `hitRadius` đo từ đầu rồng, phải đủ rộng để chạm
   * tới cả quái đang áp sát người.
   */
  orbit: { turns: 1, radius: 2.6, speed: 11, damage: 20, hitRadius: 1.3, knockback: 5 },
  /** Quãng bay thẳng về phía trước. Gặp mép sân thì nổ sớm hơn. */
  distance: 10,
  minDistance: 2.5,
  speed: 9,
  /** Độ lệch sang hai bên và độ dài một lượt uốn. */
  sway: 1.35,
  wavelength: 5.6,
  bodyLength: 7,
  /** Mỗi con quái trúng thân rồng một lần. `radius` đo từ đầu rồng. */
  pierce: { damage: 40, radius: 0.95, knockback: 5 },
  blast: { damage: 60, radius: 3.4, knockback: 9 },
  color: 0x3ff0b8,
} as const;

/** Khoảng của thanh kéo số vòng xoay trong bảng Debug. Giá trị mặc định là `DRAGON_PALM.orbit.turns`. */
export const DRAGON_TURNS = { min: 0, max: 3, step: 0.5 } as const;
