/**
 * Chỉ số của Yêu Ma, luật chiến đấu của bầy và các đợt quái. Thời gian tính bằng giây, khoảng cách
 * theo đơn vị world.
 */

/** `am_hon` là Âm Hồn, `yeu_lang` là Yêu Lang, `thach_ma` là Thạch Ma. */
export type EnemyId = 'am_hon' | 'yeu_lang' | 'thach_ma';

interface SpecialBase {
  /** Khoảng cách tới người chơi để bắt đầu ra đòn. */
  minRange: number;
  maxRange: number;
  /** Thời gian lấy đà, cũng là thời gian cảnh báo đỏ trên sàn. */
  windup: number;
  damage: number;
  knockback: number;
  /** Nghỉ bao lâu giữa hai lần ra đòn của cùng một con. */
  cooldown: number;
  /** Bị choáng từ chừng này giây trở lên thì đòn bị ngắt. */
  breakStun: number;
}

/** Đòn riêng của một loại quái: `pounce` lao thẳng theo làn, `slam` dậm đất quanh mình. */
export type EnemySpecial = SpecialBase &
  ({ kind: 'pounce'; speed: number; distance: number } | { kind: 'slam'; radius: number });

export interface EnemyDefinition {
  maxHp: number;
  /** Đơn vị world mỗi giây. Tốc độ của người chơi là 4 đến 4.6. */
  moveSpeed: number;
  /** Bán kính va chạm trên mặt sàn. */
  radius: number;
  contactDamage: number;
  /** Lực đẩy lùi người chơi khi chạm trúng. */
  contactKnockback: number;
  /** Nghỉ bao lâu giữa hai lần chạm gây sát thương của cùng một con. */
  attackInterval: number;
  /** 0 là bị đẩy lùi hoàn toàn, 1 là không thể bị đẩy. */
  knockbackResistance: number;
  /** Khi chen nhau, con nặng hơn đẩy con nhẹ ra. */
  mass: number;
  /** Độ cao bay lơ lửng so với mặt sàn. 0 là đi bộ. */
  hover: number;
  /** Tự phát sáng bao nhiêu, 0..1, để hình không bị chìm vào nền tối. */
  glow: number;
  /** Số frame mỗi giây khi đi hết tốc độ. */
  animationFps: number;
  /** Màu tia sáng khi bị tiêu diệt. */
  color: number;
  /** Bỏ trống thì chỉ gây sát thương khi chạm vào người. */
  special?: EnemySpecial;
}

export const ENEMIES: Readonly<Record<EnemyId, EnemyDefinition>> = {
  am_hon: {
    maxHp: 10,
    moveSpeed: 3.3,
    radius: 0.32,
    contactDamage: 5,
    contactKnockback: 3.5,
    attackInterval: 0.9,
    knockbackResistance: 0,
    mass: 1,
    hover: 0.22,
    glow: 0.55,
    animationFps: 7,
    color: 0xb06bff,
  },
  yeu_lang: {
    maxHp: 28,
    moveSpeed: 2.5,
    radius: 0.45,
    contactDamage: 9,
    contactKnockback: 5,
    attackInterval: 1.1,
    knockbackResistance: 0.25,
    mass: 2.5,
    hover: 0,
    glow: 0.18,
    animationFps: 9,
    color: 0xff4b3a,
    special: {
      kind: 'pounce', minRange: 1.8, maxRange: 4.4, windup: 0.6, speed: 12, distance: 5,
      damage: 14, knockback: 7, cooldown: 4, breakStun: 0.1,
    },
  },
  thach_ma: {
    maxHp: 130,
    moveSpeed: 1.25,
    radius: 0.75,
    contactDamage: 18,
    contactKnockback: 8,
    attackInterval: 1.6,
    knockbackResistance: 0.85,
    mass: 12,
    hover: 0,
    glow: 0.12,
    animationFps: 5,
    color: 0xffa53a,
    // Chém thường chỉ làm khựng 0.16 giây nên không ngắt được; phải đỡ trúng đòn hoặc giết.
    special: {
      kind: 'slam', minRange: 0, maxRange: 2, windup: 1, radius: 2.3,
      damage: 24, knockback: 11, cooldown: 5, breakStun: 0.5,
    },
  },
};

/** Giới hạn và cách di chuyển của cả bầy. */
export const HORDE = {
  /** Số quái tối đa cùng lúc. Đầy thì đợt quái chờ có chỗ mới ra tiếp. */
  maxAlive: 220,
  /** Quái ra theo tốp: số con tối đa mỗi tốp, và khoảng cách giữa hai tốp. */
  packSize: 5,
  packInterval: 0.4,
  /** Các con trong tốp toả ra quanh điểm xuất hiện trong bán kính này. */
  packSpread: 1.8,
  /** Khoảng nghỉ trước đợt đầu, và sau khi diệt sạch một đợt. */
  breather: 2,
  /** Khi còn ở ngoài sân, quái chạy nhanh gấp chừng này để không phải chờ lâu. */
  approachBoost: 2.2,
  /** Độ gắt khi tách hai con chồng nhau. Lớn hơn thì tách nhanh hơn nhưng dễ rung. */
  separation: 30,
  /** Bị con phía trước chắn thì đi chậm lại bao nhiêu, 0..1. Nhờ vậy vòng ngoài đứng chờ chứ không ép vòng trong. */
  queueSlowdown: 0.95,
  /** Số quái thả thêm bằng nút thử tải. */
  burst: 150,
} as const;

/** Luật va chạm giữa bầy quái và người chơi. */
export const HORDE_COMBAT = {
  /** Số đòn riêng (lao tới, dậm đất) diễn ra cùng lúc, và khoảng cách tối thiểu giữa hai lần bắt đầu. */
  maxSpecials: 4,
  specialGap: 0.7,
  /** Quái đứng cách người chơi trong khoảng này thì tính là chạm. */
  contactMargin: 0.14,
  /**
   * Sau khi trúng đòn, cả bầy không gây sát thương trong khoảng này. Phải dài hơn iFrames của preset, để người
   * chơi bị vây còn kịp đánh trả.
   */
  hitGrace: 1.1,
  /** Như trên, nhưng sau một lần đỡ thành công. */
  blockGrace: 0.35,
  /** Quái khựng lại bao lâu khi trúng đòn của người chơi. */
  stagger: 0.16,
  /** Đỡ trúng đòn hất văng và làm choáng quái đứng quanh, nhưng không gây sát thương. */
  parry: { radius: 1.7, knockback: 9, stun: 0.7 },
  /** Như trên, khi đỡ hoàn hảo. */
  perfectParry: { radius: 2.4, knockback: 13, stun: 1.5 },
} as const;

export interface WaveDefinition {
  /** Sau chừng này giây thì đợt kế tiếp tới, dù quái cũ còn hay hết. */
  duration: number;
  counts: Readonly<Record<EnemyId, number>>;
}

/** Các đợt quái theo thứ tự. Hết danh sách thì lặp lại đợt cuối, mỗi lần đông hơn theo `WAVE_GROWTH`. */
export const WAVES: readonly [WaveDefinition, ...WaveDefinition[]] = [
  { duration: 14, counts: { am_hon: 10, yeu_lang: 0, thach_ma: 0 } },
  { duration: 16, counts: { am_hon: 14, yeu_lang: 6, thach_ma: 0 } },
  { duration: 18, counts: { am_hon: 20, yeu_lang: 12, thach_ma: 1 } },
  { duration: 20, counts: { am_hon: 28, yeu_lang: 20, thach_ma: 3 } },
  { duration: 22, counts: { am_hon: 40, yeu_lang: 30, thach_ma: 5 } },
  { duration: 25, counts: { am_hon: 60, yeu_lang: 45, thach_ma: 8 } },
  { duration: 30, counts: { am_hon: 90, yeu_lang: 60, thach_ma: 12 } },
];

/** Hệ số nhân số quái cho mỗi lần lặp lại đợt cuối. */
export const WAVE_GROWTH = 1.15;
