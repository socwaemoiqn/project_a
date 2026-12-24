import type { PresetId } from './characterConfig';
import {
  atLeastZero, color, count, listOf, loadData, object, oneOf, optional, positive, variants, wholeNumber, type Field,
} from '../schema/dataSchema';
import { PASSIVE_IDS, type PassiveId } from './upgrades';
import raw from './weapons.json';

/**
 * Vũ khí tự động. Mỗi phần tử của `levels` là chỉ số trọn vẹn của một cấp, cấp 1 đứng đầu. Dạng tiến hoá là cấp kế
 * sau cấp cuối của `levels`. Thời gian tính bằng giây, khoảng cách theo đơn vị world.
 *
 * Số liệu nằm trong `weapons.json`. File này khai báo ý nghĩa từng trường và khuôn để kiểm tra số liệu lúc nạp.
 */

/** Mã của từng vũ khí, lấy từ `weapons.json`. Tên hiển thị nằm trong `locale.ts`. */
export type WeaponId = keyof typeof raw.weapons;

/** Nguồn sát thương của người chơi: từng vũ khí tự động, đòn chém, chiêu riêng, Giáng Long Chưởng và Bát Hoang Lục Hợp. */
export type DamageSource = WeaponId | 'slash' | 'skill' | 'dragon' | 'bagua';

/** Phi kiếm bắn vào mục tiêu gần nhất. */
export interface ProjectileLevel {
  damage: number;
  cooldown: number;
  /** Số kiếm mỗi loạt, xoè thành hình quạt. */
  count: number;
  /** Số mục tiêu xuyên qua thêm sau mục tiêu đầu tiên. */
  pierce: number;
  /** Góc giữa hai kiếm liền nhau, radian. Bỏ trống thì dùng `spread` của vũ khí. Bằng 2π / `count` thì toả đều cả vòng. */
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

/** Dạng cuối của vũ khí: cần vũ khí ở cấp tối đa và tu vi `passive`. */
export interface Evolution<T> {
  passive: PassiveId;
  color: number;
  stats: T;
}

const SOUNDS = ['flyingSword', 'lotus', 'thunder', 'fireWheel'] as const;
const SPRITES = ['sword', 'wheel'] as const;

/** Tiếng khi ra đòn, là tên trong `AudioSFX`. */
export type WeaponSound = (typeof SOUNDS)[number];
/** Hình của thứ bay hoặc xoay quanh người, vẽ trong `WeaponSprites`. */
export type WeaponSprite = (typeof SPRITES)[number];

export interface WeaponBase<T> {
  color: number;
  knockback: number;
  levels: readonly [T, ...T[]];
  evolution: Evolution<T>;
}

/** Bắn thẳng vào mục tiêu gần nhất. */
export interface ProjectileWeapon extends WeaponBase<ProjectileLevel> {
  type: 'projectile';
  sprite: WeaponSprite;
  sound: WeaponSound;
  speed: number;
  /** Tầm tìm mục tiêu, cũng là quãng bay tối đa. */
  range: number;
  /** Bán kính va chạm của mỗi thanh kiếm. */
  hitRadius: number;
  spread: number;
}

/** Bay quanh người chơi và đánh liên tục, nên không có hồi chiêu và không có tiếng ra đòn. */
export interface OrbitWeapon extends WeaponBase<OrbitLevel> {
  type: 'orbit';
  sprite: WeaponSprite;
  /** Tốc độ quay, radian mỗi giây. */
  spin: number;
  hitRadius: number;
  /** Một mục tiêu phải chờ chừng này giây mới trúng lại. */
  hitInterval: number;
}

/** Nổ quanh người chơi theo nhịp. */
export interface PulseWeapon extends WeaponBase<PulseLevel> {
  type: 'pulse';
  sound: WeaponSound;
  /** Số giây giữa hai lần nở thêm, và mỗi lần rộng gấp bao nhiêu lần trước. */
  echoDelay: number;
  echoGrowth: number;
}

/** Đánh thẳng xuống các mục tiêu ngẫu nhiên. */
export interface LightningWeapon extends WeaponBase<LightningLevel> {
  type: 'lightning';
  sound: WeaponSound;
  range: number;
  /** Sét truyền được sang mục tiêu cách tối đa chừng này. */
  chainRange: number;
}

/** Bay ra rồi quay về người chơi. */
export interface BoomerangWeapon extends WeaponBase<BoomerangLevel> {
  type: 'boomerang';
  sprite: WeaponSprite;
  sound: WeaponSound;
  speed: number;
  /** Bay xa chừng này rồi quay về. */
  range: number;
  spread: number;
}

/** Số vũ khí tối đa mang theo trong một ván. Ít hơn số vũ khí trong `WEAPONS`, để mỗi ván một khác. */
export const WEAPON_SLOTS = 3;

/** `type` chọn bộ xử lý trong `WeaponSystem`. Vũ khí mới thuộc kiểu có sẵn chỉ cần thêm dữ liệu, chữ và biểu tượng. */
export type WeaponDefinition = ProjectileWeapon | OrbitWeapon | PulseWeapon | LightningWeapon | BoomerangWeapon;

/** Các trường mọi kiểu vũ khí đều có. `stats` là khuôn của một cấp. */
const base = <T>(stats: Field<T>) => ({
  color,
  knockback: atLeastZero,
  levels: listOf(stats),
  evolution: object<Evolution<T>>({ passive: oneOf(...PASSIVE_IDS), color, stats }),
});
const sound = oneOf(...SOUNDS);
const sprite = oneOf(...SPRITES);

const WEAPON = variants<WeaponDefinition, 'type'>('type', {
  projectile: object<ProjectileWeapon>({
    type: oneOf('projectile'), sprite, sound, speed: positive, range: positive, hitRadius: positive, spread: atLeastZero,
    ...base(object<ProjectileLevel>({
      damage: positive, cooldown: positive, count, pierce: wholeNumber, spread: optional(atLeastZero),
    })),
  }),
  orbit: object<OrbitWeapon>({
    type: oneOf('orbit'), sprite, spin: positive, hitRadius: positive, hitInterval: positive,
    ...base(object<OrbitLevel>({ damage: positive, count, radius: positive, rings: optional(count) })),
  }),
  pulse: object<PulseWeapon>({
    type: oneOf('pulse'), sound, echoDelay: positive, echoGrowth: positive,
    ...base(object<PulseLevel>({ damage: positive, cooldown: positive, radius: positive, echoes: optional(wholeNumber) })),
  }),
  lightning: object<LightningWeapon>({
    type: oneOf('lightning'), sound, range: positive, chainRange: positive,
    ...base(object<LightningLevel>({
      damage: positive, cooldown: positive, count, radius: positive, chain: optional(wholeNumber),
    })),
  }),
  boomerang: object<BoomerangWeapon>({
    type: oneOf('boomerang'), sprite, sound, speed: positive, range: positive, spread: atLeastZero,
    ...base(object<BoomerangLevel>({
      damage: positive, cooldown: positive, count, radius: positive, spread: optional(atLeastZero),
    })),
  }),
});

/** Đọc từ `weapons.json`. Sai khuôn thì ném lỗi ngay khi nạp, nên engine không bao giờ thấy số liệu hỏng. */
export const WEAPONS: Readonly<Record<WeaponId, WeaponDefinition>> = loadData('weapons.json', raw, 1, 'weapons', WEAPON);

/** Mọi vũ khí, theo thứ tự khai báo. Đây cũng là thứ tự chạy trong mỗi frame. */
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** Vũ khí có sẵn khi bắt đầu tu luyện. */
export const STARTING_WEAPON: Readonly<Record<PresetId, WeaponId>> = {
  swordCultivator: 'ngu_kiem',
  spellCultivator: 'thanh_lien',
  phamNhan: 'ngu_kiem',
  bachBao: 'ngu_kiem',
};
