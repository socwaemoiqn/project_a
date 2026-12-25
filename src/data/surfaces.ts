/**
 * @file Vân bề mặt của sân (`SURFACES`), mặt nước (`WATER`), gió (`WIND`), đèn lồng (`LANTERN`) và hạt bay (`MOTES`).
 * `surfaceMaterial.ts` và `ArenaAmbience` dùng. Ảnh vân do scripts/build-surface-art.mjs tạo; script Blender ghi loại vân vào từng mặt.
 */

/** Thứ tự ô trong `surfaces.webp`, phải trùng `SURFACES` trong scripts/blender/common.py. */
export const SURFACE_IDS = ['stone', 'wood', 'thatch', 'dirt', 'grass', 'leaf', 'plaster', 'water'] as const;
export type SurfaceId = (typeof SURFACE_IDS)[number];

/** `scale`: số lần lặp trên mỗi đơn vị world. `bump`: độ nổi. `tone`: đậm nhạt của vân. */
export const SURFACES: Readonly<Record<SurfaceId, { scale: number; bump: number; tone: number }>> = {
  stone: { scale: 0.42, bump: 0.7, tone: 0.55 },
  wood: { scale: 0.7, bump: 0.6, tone: 0.7 },
  thatch: { scale: 0.6, bump: 0.75, tone: 0.7 },
  dirt: { scale: 0.32, bump: 0.55, tone: 0.6 },
  grass: { scale: 0.36, bump: 0.5, tone: 0.55 },
  leaf: { scale: 0.7, bump: 0.8, tone: 0.8 },
  plaster: { scale: 0.45, bump: 0.45, tone: 0.45 },
  water: { scale: 0.2, bump: 1, tone: 0 },
};

/** Màu đường đất, trộn vào cỏ theo `path.jpg`. `rim` là vành sẫm nơi đất gặp cỏ. */
export const PATH = { color: 0xb8965f, rim: 0x7d6238 } as const;

export const WATER = {
  /** Màu ở mép và ở chỗ sâu nhất. */
  shallow: 0x63998a, deep: 0x2f5666, foam: 0xc6dccb,
  /** Hai lớp gợn trôi ngược nhau, đơn vị ô ảnh mỗi giây. */
  drift: [0.012, -0.009],
  /** Lấp lánh của nắng: càng lớn thì đốm càng nhỏ, và sáng bao nhiêu. */
  sparkle: { sharpness: 260, strength: 0.9 },
} as const;

/** Biên độ và nhịp lay, đơn vị world. `blade` là cỏ, lau sậy; `crown` là tán cây. */
export const WIND = { blade: 0.11, crown: 0.045, speed: 1.5 } as const;

export const LANTERN = {
  color: 0xffa04a,
  /** Đèn thật ở gần người chơi: độ mạnh và tầm chiếu. Số đèn ở `GRAPHICS`. */
  intensity: 9, distance: 6.5,
  /** Quầng sáng của mọi đèn: cỡ và độ đậm. */
  halo: { size: 2.3, strength: 0.24 },
  /** Phần độ sáng lên xuống khi nhấp nháy. */
  flicker: 0.16,
} as const;

/** Hạt bay lơ lửng quanh người chơi. */
export interface MoteField {
  color: number;
  count: number;
  /** Bề ngang của hạt, đơn vị world. */
  size: number;
}
