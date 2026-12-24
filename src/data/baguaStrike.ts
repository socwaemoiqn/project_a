/**
 * @file Chỉ số của Bát Hoang Lục Hợp, Duy Ngã Độc Tôn: hồi chiêu, bán kính trận, nhịp dịch chuyển và sát thương.
 * `BaguaSystem` chạy chiêu, `CharacterController` giữ thế vận chiêu và hồi chiêu.
 */

/**
 * Bát Hoang Lục Hợp, Duy Ngã Độc Tôn: chiêu thứ ba, dùng chung cho mọi nhân vật. Nhân vật dịch chuyển qua tám góc của
 * một trận bát quái, mỗi góc để lại một cột sáng. Đủ tám góc thì các cột nối thành trận rồi nổ. Khoảng cách theo đơn vị
 * world, thời gian tính bằng giây.
 */
export const BAGUA_STRIKE = {
  /** Tính từ lúc bắt đầu dịch chuyển. */
  cooldown: 10,
  /** Từ tâm trận tới mỗi góc. */
  radius: 5,
  /** Khoảng nghỉ giữa hai lần dịch chuyển. */
  blinkInterval: 0.11,
  /** Thời gian các cột nối lại thành trận, tính từ lúc tới góc cuối. */
  linkTime: 0.32,
  /** Trận tan trong chừng này giây sau khi nổ. */
  fadeTime: 0.6,
  /** Bất tử thêm chừng này giây kể từ lúc về tâm trận. Trong lúc dịch chuyển thì luôn bất tử. */
  invulnerable: 0.5,
  blast: { damage: 150, radius: 6, knockback: 11 },
  color: 0xffb23a,
} as const;
