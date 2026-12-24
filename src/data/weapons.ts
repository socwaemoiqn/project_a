import type { PresetId } from './characterConfig';
import type { PassiveId } from './upgrades';

/**
 * Vũ khí tự động. Mỗi phần tử của `levels` là chỉ số trọn vẹn của một cấp, cấp 1 đứng đầu. Dạng tiến hoá là cấp kế
 * sau cấp cuối của `levels`. Thời gian tính bằng giây, khoảng cách theo đơn vị world.
 */

/** Ngự Kiếm Thuật, Hộ Thân Kiếm Trận, Thanh Liên Trận, Thiên Lôi Phù và Phong Hoả Luân. */
export type WeaponId = 'ngu_kiem' | 'kiem_tran' | 'thanh_lien' | 'thien_loi' | 'phong_luan';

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
  /** Góc giữa hai kiếm liền nhau, radian. Bỏ trống thì dùng `spread` của vũ khí. */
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

/** Tiếng khi ra đòn, là tên trong `AudioSFX`. */
export type WeaponSound = 'flyingSword' | 'lotus' | 'thunder' | 'fireWheel';
/** Hình của thứ bay hoặc xoay quanh người, vẽ trong `WeaponSprites`. */
export type WeaponSprite = 'sword' | 'wheel';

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

export const WEAPONS: Readonly<Record<WeaponId, WeaponDefinition>> = {
  ngu_kiem: {
    type: 'projectile', sprite: 'sword', sound: 'flyingSword',
    color: 0x5cecff, knockback: 2, speed: 13, range: 9, hitRadius: 0.35, spread: 0.2,
    levels: [
      { damage: 10, cooldown: 0.9, count: 1, pierce: 0 },
      { damage: 10, cooldown: 0.85, count: 2, pierce: 0 },
      { damage: 13, cooldown: 0.8, count: 2, pierce: 1 },
      { damage: 15, cooldown: 0.75, count: 3, pierce: 1 },
      { damage: 18, cooldown: 0.65, count: 4, pierce: 2 },
    ],
    // Vạn Kiếm Quy Tông: kiếm toả đều cả vòng tròn, 12 * 0.5236 = 2 * PI.
    evolution: {
      passive: 'damage', color: 0xc9f6ff, stats: { damage: 22, cooldown: 0.6, count: 12, pierce: 3, spread: 0.5236 },
    },
  },
  kiem_tran: {
    type: 'orbit', sprite: 'sword',
    color: 0xffd36a, knockback: 2.5, spin: 2.8, hitRadius: 0.4, hitInterval: 0.5,
    levels: [
      { damage: 7, count: 2, radius: 1.7 },
      { damage: 8, count: 3, radius: 1.8 },
      { damage: 10, count: 4, radius: 1.9 },
      { damage: 13, count: 5, radius: 2.1 },
      { damage: 16, count: 6, radius: 2.3 },
    ],
    // Kim Cang Kiếm Vực.
    evolution: { passive: 'maxHp', color: 0xff9d3a, stats: { damage: 24, count: 7, radius: 3, rings: 2 } },
  },
  thanh_lien: {
    type: 'pulse', sound: 'lotus',
    color: 0x6dffb5, knockback: 3, echoDelay: 0.25, echoGrowth: 1.2,
    levels: [
      { damage: 10, cooldown: 2.4, radius: 2.4 },
      { damage: 13, cooldown: 2.3, radius: 2.7 },
      { damage: 17, cooldown: 2.1, radius: 3 },
      { damage: 22, cooldown: 1.9, radius: 3.3 },
      { damage: 28, cooldown: 1.7, radius: 3.7 },
    ],
    // Vạn Liên Tịnh Thế.
    evolution: { passive: 'cooldown', color: 0xff9be0, stats: { damage: 28, cooldown: 1.6, radius: 3.7, echoes: 2 } },
  },
  thien_loi: {
    type: 'lightning', sound: 'thunder',
    color: 0xb9a2ff, knockback: 1.5, range: 7.5, chainRange: 2.8,
    levels: [
      { damage: 16, cooldown: 1.5, count: 1, radius: 0.8 },
      { damage: 18, cooldown: 1.4, count: 2, radius: 0.8 },
      { damage: 22, cooldown: 1.35, count: 2, radius: 1 },
      { damage: 26, cooldown: 1.25, count: 3, radius: 1.1 },
      { damage: 32, cooldown: 1.15, count: 4, radius: 1.2 },
    ],
    // Cửu Thiên Huyền Lôi.
    evolution: {
      passive: 'magnet', color: 0xe6dcff, stats: { damage: 38, cooldown: 1, count: 5, radius: 1.3, chain: 3 },
    },
  },
  phong_luan: {
    type: 'boomerang', sprite: 'wheel', sound: 'fireWheel',
    color: 0xff8a4d, knockback: 2, speed: 9, range: 5.5, spread: 0.6,
    levels: [
      { damage: 9, cooldown: 1.9, count: 1, radius: 0.45 },
      { damage: 12, cooldown: 1.8, count: 1, radius: 0.5 },
      { damage: 14, cooldown: 1.7, count: 2, radius: 0.5 },
      { damage: 17, cooldown: 1.6, count: 2, radius: 0.6 },
      { damage: 21, cooldown: 1.5, count: 3, radius: 0.65 },
    ],
    // Phần Thiên Thần Luân: năm bánh toả đều, 5 * 1.2566 = 2 * PI.
    evolution: {
      passive: 'moveSpeed', color: 0xffd04d, stats: { damage: 26, cooldown: 1.4, count: 5, radius: 0.9, spread: 1.2566 },
    },
  },
};

/** Mọi vũ khí, theo thứ tự khai báo. Đây cũng là thứ tự chạy trong mỗi frame. */
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** Vũ khí có sẵn khi bắt đầu tu luyện. */
export const STARTING_WEAPON: Readonly<Record<PresetId, WeaponId>> = {
  swordCultivator: 'ngu_kiem',
  spellCultivator: 'thanh_lien',
  phamNhan: 'ngu_kiem',
  bachBao: 'ngu_kiem',
};
