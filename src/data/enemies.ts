import { RANK_GROWTH, type EnemyRank } from './difficulty';
import raw from './enemies.json';
import {
  atLeastZero, color, count, flag, listOf, loadData, object, oneOf, optional, positive, ratio, variants,
} from '../schema/dataSchema';

/**
 * Chỉ số gốc của Yêu Ma và luật chiến đấu của bầy. Độ khó theo đợt nằm ở `difficulty.ts`. Thời gian tính bằng giây, khoảng cách
 * theo đơn vị world.
 *
 * Số liệu từng con nằm trong `enemies.json`. File này khai báo ý nghĩa từng trường và khuôn để kiểm tra lúc nạp.
 */

/** Mã của từng loại Yêu Ma, lấy từ `enemies.json`: Âm Hồn, Yêu Lang, Thạch Ma và Cửu U Yêu Vương. */
export type EnemyId = keyof typeof raw.enemies;
/** Boss không ra theo đợt mà do `BossSystem` thả, xem `STAGES`. */
export type BossId = Extract<EnemyId, 'cuu_u_yeu_vuong'>;

const SOUNDS = ['pounce', 'quake', 'bossDash', 'bloodShot'] as const;

/** Tiếng khi tung đòn, là tên trong `AudioSFX`. */
export type AttackSound = (typeof SOUNDS)[number];

interface SpecialBase {
  /** Khoảng cách tới người chơi để bắt đầu ra đòn. */
  minRange: number;
  /** Trong JSON bỏ trống là ở đâu cũng ra đòn được. */
  maxRange: number;
  /** Thời gian lấy đà, cũng là thời gian cảnh báo đỏ trên sàn. */
  windup: number;
  /** Của mỗi lần trúng; với `nova` là của mỗi viên đạn. */
  damage: number;
  knockback: number;
  /** Nghỉ bao lâu giữa hai lần ra đòn của cùng một con. */
  cooldown: number;
  /**
   * Bị choáng từ chừng này giây trở lên thì đòn bị ngắt. Chém thường chỉ làm khựng `HORDE_COMBAT.stagger` giây, nên
   * lớn hơn mức đó thì phải đỡ đòn mới ngắt được, và từ 1 trở lên thì phải đỡ hoàn hảo.
   */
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

/** Dậm đất quanh mình. */
interface SlamShape {
  kind: 'slam';
  radius: number;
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
export type EnemySpecial = SpecialBase & (PounceShape | SlamShape | NovaShape);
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
   * bị đánh liên tục, vì kỹ năng thường đánh dày hơn thời gian khựng nên nếu không nó sẽ đứng im cả trận.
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

/** Các trường mọi kiểu đòn đều có. */
const base = {
  minRange: atLeastZero, maxRange: optional(positive, Infinity), windup: positive, damage: positive, knockback: atLeastZero,
  cooldown: positive, breakStun: atLeastZero, isMajor: optional(flag), sound: oneOf(...SOUNDS), shake: optional(ratio),
};

const SPECIAL = variants<EnemySpecial, 'kind'>('kind', {
  pounce: object<SpecialBase & PounceShape>({
    ...base, kind: oneOf('pounce'), style: oneOf('leap', 'charge'), speed: positive, distance: positive,
  }),
  slam: object<SpecialBase & SlamShape>({ ...base, kind: oneOf('slam'), radius: positive }),
  nova: object<SpecialBase & NovaShape>({
    ...base, kind: oneOf('nova'), radius: positive, count, volleys: count, volleyGap: positive, speed: positive,
    range: positive, bulletRadius: positive,
  }),
});

const ENEMY = object<EnemyDefinition>({
  maxHp: positive, moveSpeed: positive, radius: positive, rank: oneOf(...(Object.keys(RANK_GROWTH) as EnemyRank[])),
  spawn: optional(object<NonNullable<EnemyDefinition['spawn']>>({ from: atLeastZero, share: positive })),
  contactDamage: positive, contactKnockback: atLeastZero, attackInterval: positive, knockbackResistance: ratio,
  isSteadfast: optional(flag), mass: positive, hover: atLeastZero, glow: ratio, animationFps: positive, color,
  specials: optional(listOf(SPECIAL)),
});

/** Đọc từ `enemies.json`. Sai khuôn thì ném lỗi ngay khi nạp, nên engine không bao giờ thấy số liệu hỏng. */
export const ENEMIES: Readonly<Record<EnemyId, EnemyDefinition>> = loadData('enemies.json', raw, 1, 'enemies', ENEMY);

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

/** Thanh máu nhỏ trên đầu quái, hiện khi trúng đòn mà còn sống. Boss dùng thanh lớn trên HUD. */
export const ENEMY_HEALTH_BAR = {
  /** Hiện bao nhiêu giây sau lần trúng đòn gần nhất, tính cả `fade` giây mờ dần ở cuối. */
  time: 2,
  fade: 0.5,
  /** Bề rộng và bề cao theo đơn vị world. */
  minion: { width: 0.85, height: 0.13 },
  elite: { width: 1.4, height: 0.18 },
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
