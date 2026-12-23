import type { PresetId } from './characterConfig';

/**
 * Vũ khí tự động. Mỗi phần tử của `levels` là chỉ số trọn vẹn của một cấp, cấp 1 đứng đầu. Thời gian tính bằng
 * giây, khoảng cách theo đơn vị world.
 */

/** `ngu_kiem` là Ngự Kiếm Thuật, `kiem_tran` là Hộ Thân Kiếm Trận, `thanh_lien` là Thanh Liên Trận. */
export type WeaponId = 'ngu_kiem' | 'kiem_tran' | 'thanh_lien';

/** Phi kiếm bắn vào mục tiêu gần nhất. */
export interface ProjectileLevel {
  damage: number;
  cooldown: number;
  /** Số kiếm mỗi loạt, xoè thành hình quạt. */
  count: number;
  /** Số mục tiêu xuyên qua thêm sau mục tiêu đầu tiên. */
  pierce: number;
}

/** Kiếm bay vòng quanh người chơi. */
export interface OrbitLevel {
  damage: number;
  count: number;
  radius: number;
}

/** Sóng sen nổ quanh người chơi theo chu kỳ. */
export interface PulseLevel {
  damage: number;
  cooldown: number;
  radius: number;
}

interface WeaponBase {
  color: number;
  knockback: number;
}

type Levels<T> = readonly [T, ...T[]];

export interface ProjectileWeapon extends WeaponBase {
  kind: 'projectile';
  speed: number;
  /** Tầm tìm mục tiêu, cũng là quãng bay tối đa. */
  range: number;
  /** Bán kính va chạm của mỗi thanh kiếm. */
  hitRadius: number;
  /** Góc giữa hai kiếm liền nhau trong một loạt, radian. */
  spread: number;
  levels: Levels<ProjectileLevel>;
}

export interface OrbitWeapon extends WeaponBase {
  kind: 'orbit';
  /** Tốc độ quay, radian mỗi giây. */
  spin: number;
  hitRadius: number;
  /** Một mục tiêu phải chờ chừng này giây mới trúng lại. */
  hitInterval: number;
  levels: Levels<OrbitLevel>;
}

export interface PulseWeapon extends WeaponBase {
  kind: 'pulse';
  levels: Levels<PulseLevel>;
}

export const WEAPONS = {
  ngu_kiem: {
    kind: 'projectile', color: 0x5cecff, knockback: 2, speed: 13, range: 9, hitRadius: 0.35, spread: 0.2,
    levels: [
      { damage: 10, cooldown: 0.9, count: 1, pierce: 0 },
      { damage: 10, cooldown: 0.85, count: 2, pierce: 0 },
      { damage: 13, cooldown: 0.8, count: 2, pierce: 1 },
      { damage: 15, cooldown: 0.75, count: 3, pierce: 1 },
      { damage: 18, cooldown: 0.65, count: 4, pierce: 2 },
    ],
  },
  kiem_tran: {
    kind: 'orbit', color: 0xffd36a, knockback: 2.5, spin: 2.8, hitRadius: 0.4, hitInterval: 0.5,
    levels: [
      { damage: 7, count: 2, radius: 1.7 },
      { damage: 8, count: 3, radius: 1.8 },
      { damage: 10, count: 4, radius: 1.9 },
      { damage: 13, count: 5, radius: 2.1 },
      { damage: 16, count: 6, radius: 2.3 },
    ],
  },
  thanh_lien: {
    kind: 'pulse', color: 0x6dffb5, knockback: 3,
    levels: [
      { damage: 10, cooldown: 2.4, radius: 2.4 },
      { damage: 13, cooldown: 2.3, radius: 2.7 },
      { damage: 17, cooldown: 2.1, radius: 3 },
      { damage: 22, cooldown: 1.9, radius: 3.3 },
      { damage: 28, cooldown: 1.7, radius: 3.7 },
    ],
  },
} as const satisfies Readonly<Record<WeaponId, ProjectileWeapon | OrbitWeapon | PulseWeapon>>;

/** Vũ khí có sẵn khi bắt đầu tu luyện. */
export const STARTING_WEAPON: Readonly<Record<PresetId, WeaponId>> = {
  swordCultivator: 'ngu_kiem',
  spellCultivator: 'thanh_lien',
  phamNhan: 'ngu_kiem',
  bachBao: 'ngu_kiem',
};
