/**
 * @file Số liệu của Nhất Kiếm Trảm, chiêu có sẵn ở phím E: hồi chiêu, quãng bay, bề rộng và sát thương của đường kiếm khí.
 * `SwordStrikeSystem` cho kiếm khí bay và gây sát thương, `CharacterController` giữ hồi chiêu.
 */

/**
 * Nhất Kiếm Trảm: chém ra một đường kiếm khí bay thẳng về phía con trỏ chuột (không ngắm bằng chuột thì theo hướng đang đi,
 * đứng yên thì theo hướng mặt), xuyên qua mọi con quái trên đường. Chiêu đầu game nên yếu hơn Giáng Long Chưởng, bù lại hồi
 * nhanh hơn. Khoảng cách theo đơn vị world, thời gian tính bằng giây.
 */
export const SWORD_STRIKE = {
  /** Tính từ lúc kiếm khí rời tay. */
  cooldown: 6,
  /** Mỗi con quái trúng một lần. */
  damage: 45,
  knockback: 4,
  /** Quãng bay. Gặp mép sân thì tan sớm hơn. */
  distance: 9,
  speed: 24,
  /** Nửa bề rộng của đường chém, cũng là bán kính trúng đòn. */
  radius: 1,
  color: 0xffe9a6,
} as const;
