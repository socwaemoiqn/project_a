import type { EnemyRank } from './difficulty';

/**
 * Chỉ số gốc của Yêu Ma và luật chiến đấu của bầy. Độ khó theo đợt nằm ở `difficulty.ts`. Thời gian tính bằng giây, khoảng cách
 * theo đơn vị world.
 */

/** `cuu_u_yeu_vuong` là Cửu U Yêu Vương. Boss không ra theo đợt mà do `BossSystem` thả, xem `STAGES`. */
export type BossId = 'cuu_u_yeu_vuong';
/** `am_hon` là Âm Hồn, `yeu_lang` là Yêu Lang, `thach_ma` là Thạch Ma. */
export type EnemyId = 'am_hon' | 'yeu_lang' | 'thach_ma' | BossId;

/** Tiếng khi tung đòn, là tên trong `AudioSFX`. */
export type AttackSound = 'pounce' | 'quake' | 'bossDash' | 'bloodShot';

interface SpecialBase {
  /** Khoảng cách tới người chơi để bắt đầu ra đòn. */
  minRange: number;
  maxRange: number;
  /** Thời gian lấy đà, cũng là thời gian cảnh báo đỏ trên sàn. */
  windup: number;
  /** Của mỗi lần trúng; với `nova` là của mỗi viên đạn. */
  damage: number;
  knockback: number;
  /** Nghỉ bao lâu giữa hai lần ra đòn của cùng một con. */
  cooldown: number;
  /** Bị choáng từ chừng này giây trở lên thì đòn bị ngắt. */
  breakStun: number;
  /** Đòn lớn: được ưu tiên lượt ra đòn, và có tiếng báo trước. */
  isMajor?: boolean;
  sound: AttackSound;
  /** Màn hình rung bao nhiêu khi tung đòn, 0..1. Bỏ trống là không rung. */
  shake?: number;
}

/** Lao thẳng. `leap` là bật nhảy vồ tới, `charge` là húc sát đất, cuốn theo bụi. */
interface PounceShape {
  kind: 'pounce';
  style: 'leap' | 'charge';
  speed: number;
  distance: number;
}

/** Đạn toả đều ra mọi hướng, `volleys` loạt cách nhau `volleyGap` giây. Loạt sau xen vào khe của loạt trước. */
interface NovaShape {
  kind: 'nova';
  /** Bán kính vòng cảnh báo quanh chỗ đứng. */
  radius: number;
  /** Số viên mỗi loạt. */
  count: number;
  volleys: number;
  volleyGap: number;
  speed: number;
  range: number;
  /** Bán kính va chạm của một viên. */
  bulletRadius: number;
}

/** Đòn riêng của một loại quái: `pounce` lao thẳng theo làn, `slam` dậm đất quanh mình, `nova` bắn đạn toả tròn. */
export type EnemySpecial = SpecialBase &
  (PounceShape | { kind: 'slam'; radius: number } | NovaShape);
export type SpecialKind = EnemySpecial['kind'];

export interface EnemyDefinition {
  maxHp: number;
  /** Đơn vị world mỗi giây. Tốc độ của người chơi là 4 đến 4.6. */
  moveSpeed: number;
  /** Bán kính va chạm trên mặt sàn. */
  radius: number;
  /** Hạng quyết định máu và sát thương tăng nhanh hay chậm theo đợt. */
  rank: EnemyRank;
  /**
   * `from` là mức áp lực bắt đầu xuất hiện (0 là mở màn, xem `PRESSURE` trong `difficulty.ts`), `share` là phần ngân
   * sách của đợt. Bỏ trống thì không tự ra theo đợt.
   */
  spawn?: { from: number; share: number };
  contactDamage: number;
  /** Lực đẩy lùi người chơi khi chạm trúng. */
  contactKnockback: number;
  /** Nghỉ bao lâu giữa hai lần chạm gây sát thương của cùng một con. */
  attackInterval: number;
  /** 0 là bị đẩy lùi hoàn toàn, 1 là không thể bị đẩy. */
  knockbackResistance: number;
  /**
   * Đứng vững: trúng đòn không khựng và chỉ nháy nhẹ, và người chơi mới là bên bị đẩy ra khi chen vào nhau. Dành cho con
   * bị đánh liên tục, vì vũ khí tự động đánh dày hơn thời gian khựng nên nếu không nó sẽ đứng im cả trận.
   */
  isSteadfast?: boolean;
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
  /** Các đòn riêng, dùng lần lượt rồi quay lại từ đầu. Bỏ trống thì chỉ gây sát thương khi chạm vào người. */
  specials?: readonly EnemySpecial[];
}

export const ENEMIES: Readonly<Record<EnemyId, EnemyDefinition>> = {
  am_hon: {
    maxHp: 10,
    moveSpeed: 3.3,
    radius: 0.32,
    rank: 'minion',
    spawn: { from: 0, share: 3 },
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
    rank: 'minion',
    spawn: { from: 1, share: 4 },
    contactDamage: 9,
    contactKnockback: 5,
    attackInterval: 1.1,
    knockbackResistance: 0.25,
    mass: 2.5,
    hover: 0,
    glow: 0.18,
    animationFps: 9,
    color: 0xff4b3a,
    specials: [{
      kind: 'pounce', style: 'leap', sound: 'pounce', minRange: 1.8, maxRange: 4.4, windup: 0.6, speed: 12, distance: 5,
      damage: 14, knockback: 7, cooldown: 4, breakStun: 0.1,
    }],
  },
  thach_ma: {
    maxHp: 130,
    moveSpeed: 1.25,
    radius: 0.75,
    rank: 'elite',
    spawn: { from: 2, share: 3 },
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
    specials: [{
      kind: 'slam', isMajor: true, sound: 'quake', shake: 0.35, minRange: 0, maxRange: 2, windup: 1, radius: 2.3,
      damage: 24, knockback: 11, cooldown: 5, breakStun: 0.5,
    }],
  },
  cuu_u_yeu_vuong: {
    maxHp: 1500,
    moveSpeed: 2.1,
    radius: 1.05,
    rank: 'boss',
    contactDamage: 15,
    contactKnockback: 9,
    attackInterval: 1.4,
    knockbackResistance: 1,
    isSteadfast: true,
    mass: 60,
    hover: 0,
    glow: 0.3,
    animationFps: 5,
    color: 0xff2d4a,
    // Hai đòn luân phiên và không cần khoảng cách nhất định. Chỉ cú choáng của đỡ hoàn hảo mới ngắt được.
    specials: [
      // Ma Trảo Xung Kích
      {
        kind: 'pounce', style: 'charge', isMajor: true, sound: 'bossDash', shake: 0.35, minRange: 0, maxRange: Infinity, windup: 1, speed: 17, distance: 11,
        damage: 26, knockback: 12, cooldown: 2.4, breakStun: 1,
      },
      // Huyết Ma Đạn
      {
        kind: 'nova', isMajor: true, sound: 'bloodShot', shake: 0.35, minRange: 0, maxRange: Infinity, windup: 1, radius: 2.6,
        count: 14, volleys: 2, volleyGap: 0.45, speed: 6, range: 16, bulletRadius: 0.32,
        damage: 12, knockback: 5, cooldown: 2.4, breakStun: 1,
      },
    ],
  },
};

export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];

/** Bán kính của con to nhất, để tìm trong lưới không bỏ sót con nào. */
export const MAX_ENEMY_RADIUS = Math.max(...ENEMY_IDS.map((id) => ENEMIES[id].radius));

/** Giới hạn và cách di chuyển của cả bầy. */
export const HORDE = {
  /** Số quái tối đa cùng lúc. Đầy thì đợt quái chờ có chỗ mới ra tiếp. */
  maxAlive: 220,
  /** Quái ra theo tốp, mỗi tốp tối đa chừng này con. Nhịp ra tốp do `WAVE_RULES` quyết định. */
  packSize: 5,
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
