/**
 * @file Kiểu dữ liệu và khuôn kiểm tra của kỹ năng thường, cùng danh sách nguồn sát thương (`DamageSource`).
 * Số liệu nằm ở skills.json. Được dùng bởi `SkillSystem`, `UpgradeSystem`, `DamageLedger` và bảng lên cấp.
 */
import {
  atLeastZero, color, count, listOf, loadData, object, oneOf, optional, positive, variants, wholeNumber, type Field,
} from '../schema/dataSchema';
import { SPELL_IDS, type AimedSpellId } from './spells';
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

/** Nguồn sát thương của người chơi: từng kỹ năng thường, đòn chém, đạn phản lại và kỹ năng đặc biệt. Hoán Vũ không tự gây sát thương. */
export type DamageSource = SkillId | Exclude<SpecialSkillId, 'rain'> | 'slash' | 'reflect' | 'environment' | 'nguHanh' | CardSource;
/** Thẻ Cơ Duyên tự gây sát thương. Mã trùng với mã thẻ trong boons.ts, để bảng sát thương lấy đúng tên. */
export const CARD_SOURCES = ['loi_bo', 'kiem_khi', 'tan_hon', 'linh_bao', 'lien_hoan_bao', 'phap_thien'] as const;
export type CardSource = (typeof CARD_SOURCES)[number];

/**
 * Kỹ năng đặc biệt, bấm phím để tung: `slam` là Bất Khuất Quyền ở phím Q và luôn có, còn lại là Nhất Kiếm Trảm, Giáng Long
 * Chưởng, Bát Hoang Lục Hợp, Định Thân Thuật, Hoán Vũ, và các chiêu chạy theo khung chung trong spells.ts.
 */
export const SPECIAL_SKILL_IDS = ['slam', 'sword', 'dragon', 'bagua', 'freeze', 'rain', ...SPELL_IDS] as const;
export type SpecialSkillId = (typeof SPECIAL_SKILL_IDS)[number];

/** Những chiêu người chơi chọn mang theo ở màn hình bắt đầu. */
export const SLOTTED_SPECIAL_IDS = ['sword', ...SPELL_IDS, 'dragon', 'bagua', 'freeze', 'rain'] as const satisfies readonly SpecialSkillId[];

/** Chiêu ở phím E và R gây thêm chừng này sát thương cho mỗi cấp nhân vật trong trận, tính từ cấp 2. Chiêu Q không tính. */
export const SPECIAL_LEVEL_DAMAGE = 0.05;
export type SlottedSpecialId = (typeof SLOTTED_SPECIAL_IDS)[number];
/** Những chiêu tung theo hướng ngắm hoặc vào chỗ ngắm, có vùng chỉ hướng lúc vận. */
export type AimedSpecialId = 'sword' | 'dragon' | AimedSpellId;

/** Hai chiêu mang vào ván: ô thứ nhất là phím E, ô thứ hai là phím R. Không được trùng nhau. */
export type SpecialLoadout = readonly [first: SlottedSpecialId, second: SlottedSpecialId];

/** Cả hai phải có sẵn từ đầu, tức là null trong `SKILL_UNLOCKS`. */
export const DEFAULT_LOADOUT: SpecialLoadout = ['sword', 'fireSnake'];

/** Cấp trong ván để mở ô E và ô R. */
export type SlotLevels = readonly [first: number, second: number];
/** Đạt cấp này trong ván thì ô E và ô R tự mở, dù đặt chiêu nào. Không tốn lượt chọn thẻ. */
export const SPECIAL_SLOT_LEVELS: SlotLevels = [3, 5];
/** Cấp mở hai ô ở ải Luyện tập (`isPractice`): dùng được ngay. */
export const PRACTICE_SLOT_LEVELS: SlotLevels = [1, 1];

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

/** Tia thẳng xuyên mọi con trên làn. */
export interface BeamLevel {
  damage: number;
  cooldown: number;
  /** Số tia mỗi lần. Một con chỉ trúng một lần dù đứng trong nhiều tia. */
  count: number;
  /** Bề rộng của làn trúng đòn. */
  width: number;
  /** Tia quét ngang một góc chừng này, radian, và đi theo nhân vật. Bỏ trống thì đánh ngay rồi tan. */
  sweep?: number;
}

/** Vết nứt chạy trên đất, đá nhọn trồi lên lần lượt. */
export interface FissureLevel {
  damage: number;
  cooldown: number;
  /** Số vết nứt mỗi lần. Một con chỉ trúng gai một lần dù đứng gần nhiều vết. */
  count: number;
  /** Bán kính trúng đòn của mỗi gai đá, hình vẽ to theo. */
  radius: number;
  spread?: number;
  /** Đá tảng rơi ở cuối mỗi vết nứt và nổ với bán kính này. Mặc định không có. */
  collapse?: number;
}

/** Cầu lửa rơi vào chỗ đông rồi để lại vùng cháy. */
export interface MeteorLevel {
  damage: number;
  cooldown: number;
  /** Số cầu lửa mỗi lần, rơi lần lượt. */
  count: number;
  /** Bán kính nổ, cũng là bán kính vùng cháy. */
  radius: number;
  /** Sát thương mỗi lần đốt của vùng cháy. */
  burn: number;
}

/** Ấn nằm trên đất, quái giẫm vào thì nổ. */
export interface SealLevel {
  damage: number;
  cooldown: number;
  /** Số ấn đặt mỗi lần. */
  count: number;
  /** Bán kính nổ. */
  radius: number;
  /** Ấn nổ thì kích luôn các ấn cách tối đa chừng này. Mặc định không nối. */
  link?: number;
}

/** Hồn phách tự đuổi theo quái. */
export interface HomingLevel {
  damage: number;
  cooldown: number;
  count: number;
  /** Số mục tiêu đánh thêm sau mục tiêu đầu tiên. */
  pierce: number;
  /** Có thì hồn không đánh ngay mà trói con chạm phải chừng này giây rồi nổ. Boss và tinh anh không bị đứng khựng. */
  bind?: number;
  /** Bán kính nổ khi hết giờ trói, đi cùng `bind`. */
  burst?: number;
}

/** Dạng cuối của kỹ năng: cần kỹ năng ở cấp tối đa và tu vi `passive`. */
export interface Ultimate<T> {
  passive: PassiveId;
  color: number;
  stats: T;
}

const SOUNDS = ['flyingSword', 'lotus', 'thunder', 'fireWheel', 'finger', 'fissure', 'fireball', 'seal', 'soul'] as const;
const SPRITES = ['sword', 'wheel', 'soul'] as const;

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

/** Bắn tia xuyên thẳng về phía mục tiêu gần nhất. */
export interface BeamSkill extends SkillBase<BeamLevel> {
  type: 'beam';
  sound: SkillSound;
  range: number;
  spread: number;
  /** Số giây của một lượt quét, chỉ dùng ở cấp có `sweep`. */
  sweepTime: number;
}

/** Nứt đất về phía mục tiêu gần nhất. */
export interface FissureSkill extends SkillBase<FissureLevel> {
  type: 'fissure';
  sound: SkillSound;
  /** Vết nứt chạy nhanh và xa chừng này. */
  speed: number;
  range: number;
  /** Khoảng cách giữa hai gai đá liền nhau. */
  spacing: number;
  spread: number;
}

/** Thả cầu lửa xuống chỗ quái đông nhất. */
export interface MeteorSkill extends SkillBase<MeteorLevel> {
  type: 'meteor';
  sound: SkillSound;
  range: number;
  /** Số giây một quả rơi, và khoảng cách giữa hai quả liền nhau. */
  fallTime: number;
  stagger: number;
  /** Vùng cháy kéo dài bao lâu, và cứ bao lâu đốt một lần. */
  burnTime: number;
  burnInterval: number;
}

/** Rải ấn quanh người chơi, không cần có quái ở gần. */
export interface SealSkill extends SkillBase<SealLevel> {
  type: 'seal';
  sound: SkillSound;
  /** Số ấn tối đa trên sân. */
  limit: number;
  /** Ấn nằm lại bao lâu thì tan. */
  life: number;
  /** Đặt xong chừng này giây mới bắt đầu nổ được. */
  armTime: number;
  /** Ấn cách người chơi trong khoảng này. */
  minDistance: number;
  maxDistance: number;
  /** Ấn bị kích thì chờ chừng này giây rồi nổ. */
  chainDelay: number;
}

/** Thả hồn phách đuổi theo quái. */
export interface HomingSkill extends SkillBase<HomingLevel> {
  type: 'homing';
  sprite: SkillSprite;
  sound: SkillSound;
  speed: number;
  /** Quãng bay tối đa trước khi tan. */
  range: number;
  /** Nhìn thấy quái trong tầm này, tính cả lúc thả hồn. */
  lookRange: number;
  /** Đổi hướng nhanh tối đa chừng này radian mỗi giây. */
  turnRate: number;
  hitRadius: number;
  spread: number;
}

/** Số kỹ năng tối đa mang theo trong một ván. Ít hơn số kỹ năng trong `SKILLS`, để mỗi ván một khác. */
export const SKILL_SLOTS = 5;

/** Số kỹ năng thường chọn mang vào màn. Vào ván chưa có kỹ năng nào, thẻ lên cấp chỉ bốc trong bộ này. Bảng chọn tự vẽ đủ số ô. */
export const SKILL_BAG_SIZE = 6;

/** `type` chọn bộ xử lý trong `SkillSystem`. Kỹ năng mới thuộc kiểu có sẵn chỉ cần thêm dữ liệu, chữ và biểu tượng. */
export type SkillDefinition =
  | ProjectileSkill | OrbitSkill | PulseSkill | LightningSkill | BoomerangSkill
  | BeamSkill | FissureSkill | MeteorSkill | SealSkill | HomingSkill;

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
  beam: object<BeamSkill>({
    type: oneOf('beam'), sound, range: positive, spread: atLeastZero, sweepTime: positive,
    ...base(object<BeamLevel>({ damage: positive, cooldown: positive, count, width: positive, sweep: optional(positive) })),
  }),
  fissure: object<FissureSkill>({
    type: oneOf('fissure'), sound, speed: positive, range: positive, spacing: positive, spread: atLeastZero,
    ...base(object<FissureLevel>({
      damage: positive, cooldown: positive, count, radius: positive, spread: optional(atLeastZero), collapse: optional(positive),
    })),
  }),
  meteor: object<MeteorSkill>({
    type: oneOf('meteor'), sound, range: positive, fallTime: positive, stagger: positive, burnTime: positive, burnInterval: positive,
    ...base(object<MeteorLevel>({ damage: positive, cooldown: positive, count, radius: positive, burn: positive })),
  }),
  seal: object<SealSkill>({
    type: oneOf('seal'), sound, limit: count, life: positive, armTime: positive, minDistance: positive, maxDistance: positive,
    chainDelay: positive,
    ...base(object<SealLevel>({ damage: positive, cooldown: positive, count, radius: positive, link: optional(positive) })),
  }),
  homing: object<HomingSkill>({
    type: oneOf('homing'), sprite, sound, speed: positive, range: positive, lookRange: positive, turnRate: positive,
    hitRadius: positive, spread: atLeastZero,
    ...base(object<HomingLevel>({
      damage: positive, cooldown: positive, count, pierce: wholeNumber, bind: optional(positive), burst: optional(positive),
    })),
  }),
});

/** Đọc từ `skills.json`. Sai khuôn thì ném lỗi ngay khi nạp, nên engine không bao giờ thấy số liệu hỏng. */
export const SKILLS: Readonly<Record<SkillId, SkillDefinition>> = loadData('skills.json', raw, 2, 'skills', SKILL);

/** Mọi kỹ năng, theo thứ tự khai báo. Đây cũng là thứ tự chạy trong mỗi frame. */
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
