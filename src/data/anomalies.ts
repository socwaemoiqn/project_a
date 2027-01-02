/**
 * @file Số liệu của dị tượng (Phase 6C đợt 3): luật đổi cả trận, khả năng gặp, hệ số quái, hệ số Linh Thạch, sát thương theo hệ (`CombatSystem.elementScale`), XP, hồi chiêu, sét, mưa gió của Mưa Sét, đốm của Linh Triều và màu trời, màn sương.
 * `RunFlow` bốc lúc vào trận, `DifficultySystem` nhân tốc độ và sát thương, `SkyMood` làm trời đỏ hoặc xám, `AnomalyMist` vẽ sương, `AnomalySystem` đánh sét và vẽ linh khí. Tên và luật hiện cho người chơi nằm ở `anomalies` trong locale.ts.
 * Dị tượng mới: thêm mã vào `AnomalyId`, một mục trong `ANOMALIES`, chữ trong locale.ts, biểu tượng trong `AnomalyBadge` và hình của nó.
 */

import type { DamageElement } from './elements';

export type AnomalyId = 'bloodMoon' | 'mist' | 'thunder' | 'tide';

export const ANOMALY_IDS: readonly AnomalyId[] = ['bloodMoon', 'mist', 'thunder', 'tide'];

export interface AnomalyDefinition {
  /** Nhân với tốc độ chạy của mọi quái, tinh anh và boss. Máu và XP không đổi. */
  speed: number;
  /** Nhân với sát thương của chúng. */
  damage: number;
  /** Nhân với Linh Thạch kiếm trong trận, cộng dồn với bậc độ khó. */
  stones: number;
  /** Nhân với XP nhận được. Không ghi là 1. */
  xp?: number;
  /** Cộng vào hệ số hồi chiêu; âm là hồi nhanh hơn. */
  cooldown?: number;
  /** Nhân với sát thương người chơi gây ra theo hệ (dưới 1 là yếu đi, trên 1 là mạnh thêm), gồm cả thiêu đốt. Hệ không ghi thì giữ nguyên. */
  elementDamage?: Readonly<Partial<Record<DamageElement, number>>>;
}

export const ANOMALIES: Readonly<Record<AnomalyId, AnomalyDefinition>> = {
  bloodMoon: { speed: 1.1, damage: 1.2, stones: 1.5 },
  mist: { speed: 1, damage: 1, stones: 1.25, elementDamage: { fire: 0.8, water: 1.2 } },
  thunder: { speed: 1, damage: 1, stones: 1.5 },
  // Dị tượng có lợi, nên không thưởng Linh Thạch.
  tide: { speed: 1, damage: 1, stones: 1, xp: 1.2, cooldown: -0.15 },
};

/** Khả năng một trận đủ điều kiện có dị tượng. Dị tượng nào thì chia đều. */
export const ANOMALY_PLAN = { chance: 0.35 } as const;

/** Trời lúc trăng máu: đèn ngả về `tint` chừng `tintStrength`, nền về `sky`, cảnh vật còn `scenery` độ sáng. */
export const BLOOD_MOON = { tint: 0xff3a2a, tintStrength: 0.62, sky: 0x3a0509, scenery: 0.86 } as const;

/**
 * Màn sương: trong bán kính `clear` quanh nhân vật (đo trên mặt sàn) còn rõ, từ `full` trở ra thì đặc nhất với độ đục `opacity`.
 * `drift` là tốc độ sương trôi.
 */
export const MIST = { color: 0x8fa6ad, clear: 6.5, full: 12.5, opacity: 0.75, drift: 0.35 } as const;

/**
 * Mưa Sét: cứ `interval` giây một tia quanh người chơi (lệch tối đa `scatter`) và một tia vào một con quái trong tầm `reach`.
 * Quái trúng mất phần máu tối đa: `minionShare` với quái thường, `majorShare` với tinh anh và boss.
 */
export const THUNDERSTORM = {
  interval: 4,
  scatter: 3.5,
  reach: 10,
  strike: { fuse: 1.1, radius: 1.6, damage: 12, knockback: 4 },
  minionShare: 0.35,
  majorShare: 0.02,
  color: 0x9fe8ff,
  /**
   * Mưa nhẹ bay xiên kèm lá, chỉ để nhìn và nghe. `slant` là độ nghiêng theo gió, `volume` là tiếng mưa so với Hoán Vũ.
   * `lowDensity` là phần hạt còn lại ở đồ hoạ Cân bằng.
   */
  rain: { drops: 900, ripples: 110, leaves: 90, opacity: 0.7, slant: 0.42, volume: 0.45, lowDensity: 0.45 },
  /**
   * Gió giật: cứ `every` giây một luồng quét ngang chỗ người chơi trong `seconds` giây, rộng `width`, làm cỏ rạp và lá bay.
   * `calm` là tiếng gió lúc lặng so với lúc giật.
   */
  gust: { every: 3.4, seconds: 1.3, width: 9, travel: 16, radius: 2.4, step: 0.09, calm: 0.3 },
  /** Chớp loé cả trời khi sét đánh, tắt dần trong chừng này giây. */
  flash: 0.4,
  /** Trời tối đi chừng này, 0..1. */
  sky: { tint: 0x1a2740, light: 0.6, scenery: 0.72 },
} as const;

/** Linh Triều: đốm linh khí bay lên quanh người chơi. */
export const SPIRIT_TIDE = { motes: 70, spread: 11, height: 2.6, rise: 0.16, color: 0x7dffd4 } as const;

/** Bảng tên và luật lúc vào trận ở lại chừng này giây. */
export const ANOMALY_BANNER_SECONDS = 4;
