/**
 * @file Số liệu của dị tượng (Phase 6C đợt 3): luật đổi cả trận, khả năng gặp, hệ số quái, hệ số Linh Thạch, sát thương theo hệ (`CombatSystem.elementScale`) và màu trời, màn sương.
 * `RunFlow` bốc lúc vào trận, `DifficultySystem` nhân tốc độ và sát thương, `SkyMood` làm trời đỏ, `AnomalyMist` vẽ sương. Tên và luật hiện cho người chơi nằm ở `anomalies` trong locale.ts.
 * Dị tượng mới: thêm mã vào `AnomalyId`, một mục trong `ANOMALIES`, chữ trong locale.ts, biểu tượng trong `AnomalyBadge` và hình của nó.
 */

import type { DamageElement } from './elements';

export type AnomalyId = 'bloodMoon' | 'mist';

export const ANOMALY_IDS: readonly AnomalyId[] = ['bloodMoon', 'mist'];

export interface AnomalyDefinition {
  /** Nhân với tốc độ chạy của mọi quái, tinh anh và boss. Máu và XP không đổi. */
  speed: number;
  /** Nhân với sát thương của chúng. */
  damage: number;
  /** Nhân với Linh Thạch kiếm trong trận, cộng dồn với bậc độ khó. */
  stones: number;
  /** Nhân với sát thương người chơi gây ra theo hệ (dưới 1 là yếu đi, trên 1 là mạnh thêm), gồm cả thiêu đốt. Hệ không ghi thì giữ nguyên. */
  elementDamage?: Readonly<Partial<Record<DamageElement, number>>>;
}

export const ANOMALIES: Readonly<Record<AnomalyId, AnomalyDefinition>> = {
  bloodMoon: { speed: 1.1, damage: 1.2, stones: 1.5 },
  mist: { speed: 1, damage: 1, stones: 1.25, elementDamage: { fire: 0.8, water: 1.2 } },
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

/** Bảng tên và luật lúc vào trận ở lại chừng này giây. */
export const ANOMALY_BANNER_SECONDS = 4;
