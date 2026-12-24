/**
 * @file Chỉ số của Giáng Long Chưởng: hồi chiêu, quãng bay, tốc độ và sát thương của rồng.
 * `DragonSystem` cho rồng bay và gây sát thương, `CharacterController` giữ hồi chiêu.
 */

/**
 * Giáng Long Chưởng: chiêu thứ hai, dùng chung cho mọi nhân vật. Rồng bay uốn lượn về phía con trỏ chuột (không
 * ngắm bằng chuột thì theo hướng đang đi, đứng yên thì theo hướng mặt), xuyên qua quái rồi nổ ở cuối đường. Khoảng cách theo đơn vị world, thời gian tính bằng giây.
 */
export const DRAGON_PALM = {
  /** Tính từ lúc rồng bay ra. */
  cooldown: 12,
  /** Quãng bay thẳng về phía trước. Gặp mép sân thì nổ sớm hơn. */
  distance: 10,
  minDistance: 2.5,
  speed: 11,
  /** Độ lệch sang hai bên và độ dài một lượt uốn. */
  sway: 1.35,
  wavelength: 5.6,
  bodyLength: 7,
  /** Mỗi con quái trúng thân rồng một lần. `radius` đo từ đầu rồng. */
  pierce: { damage: 40, radius: 0.95, knockback: 5 },
  blast: { damage: 60, radius: 3.4, knockback: 9 },
  color: 0x3ff0b8,
} as const;
