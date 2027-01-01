/**
 * @file Đột phá Trúc Cơ (Phase 9A mục 4B): bốn phẩm, linh dược mỗi phẩm cần, chỉ số được cộng, tốc độ chạy cơ bản trước và sau đột phá, chín bậc tu luyện sau đột phá và màu của cảnh đột phá.
 * Luật ở src/engine/systems/Foundation.ts; `SeclusionDialog` và `BreakthroughDone` bày ra cho người chơi. Bản lưu chỉ ghi phẩm, nên chỉ số thêm sau này tự áp dụng.
 */
import { CULTIVATION_PHASES, type CultivationPhase } from './cultivation';
import { GRADE_COLORS } from './grades';
import type { HerbGrade } from './herbs';
import { TAM_MA_GRADES, type TamMaGrade } from './tamMa';

/** Phẩm Trúc Cơ dùng chung thang với phẩm Tâm ma, xếp từ thấp lên cao. */
export const FOUNDATION_GRADES = TAM_MA_GRADES;
export type FoundationGrade = TamMaGrade;

/** Tốc độ chạy cơ bản trước và sau khi đột phá Trúc Cơ, phẩm nào cũng vậy. `from` phải bằng `moveSpeed` của preset trong characterConfig.ts. Các phần trăm cộng thêm tính trên mức mới. */
export const FOUNDATION_BASE_SPEED = { from: 4.2, to: 4.5 } as const;

/** Cột chỉ số của từng phẩm. Số là phần cộng thêm (0.06 là 6%), `rerolls` là số lượt đổi thẻ mỗi ván. Chưa đo bằng máy cân bằng. */
export interface FoundationBonus {
  damage: number;
  maxHp: number;
  spirit: number;
  moveSpeed: number;
  cooldown: number;
  recovery: number;
  rerolls: number;
  critChance: number;
  dodge: number;
  finalAmp: number;
  finalReduce: number;
}

/** Màu phẩm cấp chung, dạng số cho Three.js. */
const colorOf = (rank: 0 | 1 | 2 | 3): number => Number.parseInt(GRADE_COLORS[rank].slice(1), 16);

export const FOUNDATION: Readonly<Record<FoundationGrade, {
  herb: HerbGrade;
  color: number;
  /** Hào quang quanh người chơi: 0 không có, 1 nhẹ, 2 riêng của phẩm cao nhất. Hình ở src/engine/entities/FoundationAura.ts. */
  aura: 0 | 1 | 2;
  bonus: Readonly<FoundationBonus>;
}>> = {
  pham: { herb: 'pham', color: colorOf(0), aura: 0, bonus: { damage: 0.06, maxHp: 0.06, spirit: 0.1, moveSpeed: 0, cooldown: 0, recovery: 0, rerolls: 0, critChance: 0, dodge: 0, finalAmp: 0, finalReduce: 0 } },
  nhan: { herb: 'linh', color: colorOf(1), aura: 0, bonus: { damage: 0.07, maxHp: 0.08, spirit: 0.15, moveSpeed: 0.03, cooldown: 0, recovery: 0, rerolls: 0, critChance: 0.03, dodge: 0, finalAmp: 0, finalReduce: 0 } },
  dia: { herb: 'thuong', color: colorOf(2), aura: 1, bonus: { damage: 0.08, maxHp: 0.1, spirit: 0.2, moveSpeed: 0.04, cooldown: -0.02, recovery: 0.1, rerolls: 1, critChance: 0.04, dodge: 0.03, finalAmp: 0, finalReduce: 0 } },
  thien: { herb: 'tien', color: colorOf(3), aura: 2, bonus: { damage: 0.09, maxHp: 0.12, spirit: 0.25, moveSpeed: 0.05, cooldown: -0.03, recovery: 0.15, rerolls: 1, critChance: 0.05, dodge: 0.05, finalAmp: 0.03, finalReduce: 0.03 } },
};

/**
 * Tu luyện Trúc Cơ sau khi đột phá: ba kì (Sơ, Trung, Hậu) mỗi kì `perPhase` bậc, trả bằng Linh Thạch. Mỗi bậc cộng đủ các dòng
 * trong `bonus`. Giá bậc thứ `n` (đếm từ 0) là `base + linear * n`, bậc đầu của kì mới nhân `phaseScale`. Chưa đo bằng máy chơi thử.
 */
export const FOUNDATION_TRAINING = {
  perPhase: 3,
  steps: 9,
  /** Linh lực tối đa được cộng thêm mỗi bậc (điểm, không phải phần trăm). */
  spirit: 5,
  bonus: { damage: 0.1, maxHp: 0.12, critChance: 0.01, critDamage: 0.03, finalAmp: 0.01, finalReduce: 0.01, accuracy: 0.02, dodge: 0.005, spirit: 0.02 },
  cost: { base: 12_000, linear: 3000, phaseScale: 1.5 },
} as const;

/** Kì đang ở sau khi tu `step` bậc. Vừa đột phá, chưa tu bậc nào, cũng là Sơ kì. */
export const foundationPhase = (step: number): CultivationPhase =>
  CULTIVATION_PHASES[Math.floor(Math.max(0, step - 1) / FOUNDATION_TRAINING.perPhase)];
