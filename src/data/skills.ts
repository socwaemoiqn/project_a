/**
 * @file Kiểu dữ liệu và khuôn kiểm tra của kỹ năng thường, cùng danh sách nguồn sát thương (`DamageSource`).
 * Số liệu nằm ở skills.json. Được dùng bởi `SkillSystem`, `UpgradeSystem`, `DamageLedger` và bảng lên cấp.
 */
import type { PresetId } from './characterConfig';
import {
  atLeastZero, color, count, listOf, loadData, object, oneOf, optional, positive, variants, wholeNumber, type Field,
} from '../schema/dataSchema';
import { PASSIVE_IDS, type PassiveId } from './upgrades';
import raw from './skills.json';

/**
 * Kỹ năng thường. Mỗi phần tử của `levels` là chỉ số trọn vẹn của một cấp, cấp 1 đứng đầu. Dạng tối thượng là cấp kế
 * sau cấp cuối của `levels`. Thời gian tính bằng giây, khoảng cách theo đơn vị world.
 *
 * Số liệu nằm trong `skills.json`. File này khai báo ý nghĩa từng trường và khuôn để kiểm tra số liệu lúc nạp.
 */

/** Mã của từng kỹ năng, lấy từ `skills.json`. Tên hiển thị nằm trong `locale.ts`. */
export type SkillId = keyof typeof raw.skills;

/** Nguồn sát thương của người chơi: từng kỹ năng thường, đòn chém, đạn phản lại, chiêu riêng, Giáng Long Chưởng và Bát Hoang Lục Hợp. */
export type DamageSource = SkillId | SpecialSkillId | 'slash' | 'reflect';

/** Kỹ năng đặc biệt, bấm phím để tung: chiêu riêng của nhân vật, Giáng Long Chưởng và Bát Hoang Lục Hợp. */
export type SpecialSkillId = 'slam' | 'dragon' | 'bagua';

/** Đạt cấp này trong ván thì kỹ năng đặc biệt tự mở, không tốn lượt chọn thẻ. Cấp 1 là có sẵn từ đầu. */
export const SPECIAL_UNLOCK_LEVELS: Readonly<Record<SpecialSkillId, number>> = { slam: 1, dragon: 3, bagua: 5 };

export const SPECIAL_SKILL_IDS = Object.keys(SPECIAL_UNLOCK_LEVELS) as SpecialSkillId[];

/** Phi kiếm bắn vào mục tiêu gần nhất. */
export interface ProjectileLevel {
  damage: number;
  cooldown: number;
  /** Số kiếm mỗi loạt, xoè thành hình quạt. */
  count: number;
  /** Số mục tiêu xuyên qua thêm sau mục tiêu đầu tiên. */
  pierce: number;
  /** Góc giữa hai kiếm liền nhau, radian. Bỏ trống thì dùng `spread` của kỹ năng. Bằng 2π / `count` thì toả đều cả vòng. */
  spread?: number;
}

/** Kiếm bay vòng quanh người chơi. */
export interface OrbitLevel {
  damage: number;
  /** Số kiếm của mỗi vòng. */
  count: number;
  radius: number;
  /** Số vòng, mặc định 1. Vòng sau nằm trong vòng trước và quay ngược lại. */
  rings?: number;
}

/** Sóng sen nổ quanh người chơi theo chu kỳ. */
export interface PulseLevel {
  damage: number;
  cooldown: number;
  radius: number;
  /** Số lần nở thêm ngay sau lần đầu, mỗi lần rộng hơn. Mặc định 0. */
  echoes?: number;
}

/** Sét đánh xuống các mục tiêu ngẫu nhiên. */
export interface LightningLevel {
  damage: number;
  cooldown: number;
  /** Số tia mỗi lần. */
  count: number;
  /** Bán kính nổ quanh điểm sét đánh. */
  radius: number;
  /** Mỗi tia truyền tiếp sang chừng này mục tiêu gần đó. Mặc định 0. */
  chain?: number;
}

/** Bánh xe bay ra rồi quay về, xuyên qua mọi thứ và trúng lại ở lượt về. */
export interface BoomerangLevel {
  damage: number;
  cooldown: number;
  count: number;
  /** Bán kính va chạm, hình vẽ to theo. */
  radius: number;
  spread?: number;
}

/** Dạng cuối của kỹ năng: cần kỹ năng ở cấp tối đa và tu vi `passive`. */
export interface Ultimate<T> {
  passive: PassiveId;
  color: number;
  stats: T;
}

const SOUNDS = ['flyingSword', 'lotus', 'thunder', 'fireWheel'] as const;
const SPRITES = ['sword', 'wheel'] as const;

/** Tiếng khi ra đòn, là tên trong `AudioSFX`. */
export type SkillSound = (typeof SOUNDS)[number];
/** Hình của thứ bay hoặc xoay quanh người, vẽ trong `SkillSprites`. */
export type SkillSprite = (typeof SPRITES)[number];

export interface SkillBase<T> {
  color: number;
  knockback: number;
  levels: readonly [T, ...T[]];
  ultimate: Ultimate<T>;
}

/** Bắn thẳng vào mục tiêu gần nhất. */
export interface ProjectileSkill extends SkillBase<ProjectileLevel> {
  type: 'projectile';
  sprite: SkillSprite;
  sound: SkillSound;
  speed: number;
  /** Tầm tìm mục tiêu, cũng là quãng bay tối đa. */
  range: number;
  /** Bán kính va chạm của mỗi thanh kiếm. */
  hitRadius: number;
  spread: number;
}

/** Bay quanh người chơi và đánh liên tục, nên không có hồi chiêu và không có tiếng ra đòn. */
export interface OrbitSkill extends SkillBase<OrbitLevel> {
  type: 'orbit';
  sprite: SkillSprite;
  /** Tốc độ quay, radian mỗi giây. */
  spin: number;
  hitRadius: number;
  /** Một mục tiêu phải chờ chừng này giây mới trúng lại. */
  hitInterval: number;
}

/** Nổ quanh người chơi theo nhịp. */
export interface PulseSkill extends SkillBase<PulseLevel> {
  type: 'pulse';
  sound: SkillSound;
  /** Số giây giữa hai lần nở thêm, và mỗi lần rộng gấp bao nhiêu lần trước. */
  echoDelay: number;
  echoGrowth: number;
}

/** Đánh thẳng xuống các mục tiêu ngẫu nhiên. */
export interface LightningSkill extends SkillBase<LightningLevel> {
  type: 'lightning';
  sound: SkillSound;
  range: number;
  /** Sét truyền được sang mục tiêu cách tối đa chừng này. */
  chainRange: number;
}

/** Bay ra rồi quay về người chơi. */
export interface BoomerangSkill extends SkillBase<BoomerangLevel> {
  type: 'boomerang';
  sprite: SkillSprite;
  sound: SkillSound;
  speed: number;
  /** Bay xa chừng này rồi quay về. */
  range: number;
  spread: number;
}

/** Số kỹ năng tối đa mang theo trong một ván. Ít hơn số kỹ năng trong `SKILLS`, để mỗi ván một khác. */
export const SKILL_SLOTS = 3;

/** `type` chọn bộ xử lý trong `SkillSystem`. Kỹ năng mới thuộc kiểu có sẵn chỉ cần thêm dữ liệu, chữ và biểu tượng. */
export type SkillDefinition = ProjectileSkill | OrbitSkill | PulseSkill | LightningSkill | BoomerangSkill;

/** Các trường mọi kiểu kỹ năng đều có. `stats` là khuôn của một cấp. */
const base = <T>(stats: Field<T>) => ({
  color,
  knockback: atLeastZero,
  levels: listOf(stats),
  ultimate: object<Ultimate<T>>({ passive: oneOf(...PASSIVE_IDS), color, stats }),
});
const sound = oneOf(...SOUNDS);
const sprite = oneOf(...SPRITES);

const SKILL = variants<SkillDefinition, 'type'>('type', {
  projectile: object<ProjectileSkill>({
    type: oneOf('projectile'), sprite, sound, speed: positive, range: positive, hitRadius: positive, spread: atLeastZero,
    ...base(object<ProjectileLevel>({
      damage: positive, cooldown: positive, count, pierce: wholeNumber, spread: optional(atLeastZero),
    })),
  }),
  orbit: object<OrbitSkill>({
    type: oneOf('orbit'), sprite, spin: positive, hitRadius: positive, hitInterval: positive,
    ...base(object<OrbitLevel>({ damage: positive, count, radius: positive, rings: optional(count) })),
  }),
  pulse: object<PulseSkill>({
    type: oneOf('pulse'), sound, echoDelay: positive, echoGrowth: positive,
    ...base(object<PulseLevel>({ damage: positive, cooldown: positive, radius: positive, echoes: optional(wholeNumber) })),
  }),
  lightning: object<LightningSkill>({
    type: oneOf('lightning'), sound, range: positive, chainRange: positive,
    ...base(object<LightningLevel>({
      damage: positive, cooldown: positive, count, radius: positive, chain: optional(wholeNumber),
    })),
  }),
  boomerang: object<BoomerangSkill>({
    type: oneOf('boomerang'), sprite, sound, speed: positive, range: positive, spread: atLeastZero,
    ...base(object<BoomerangLevel>({
      damage: positive, cooldown: positive, count, radius: positive, spread: optional(atLeastZero),
    })),
  }),
});

/** Đọc từ `skills.json`. Sai khuôn thì ném lỗi ngay khi nạp, nên engine không bao giờ thấy số liệu hỏng. */
export const SKILLS: Readonly<Record<SkillId, SkillDefinition>> = loadData('skills.json', raw, 2, 'skills', SKILL);

/** Mọi kỹ năng, theo thứ tự khai báo. Đây cũng là thứ tự chạy trong mỗi frame. */
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** Kỹ năng có sẵn khi bắt đầu tu luyện. */
export const STARTING_SKILL: Readonly<Record<PresetId, SkillId>> = {
  swordCultivator: 'ngu_kiem',
  spellCultivator: 'thanh_lien',
  phamNhan: 'ngu_kiem',
  bachBao: 'ngu_kiem',
  hacBao: 'ngu_kiem',
};
