/**
 * @file Luật đột phá Trúc Cơ: từ bản lưu suy ra phẩm đạt được bây giờ, giao dịch đột phá và các dòng chỉ số của phẩm đang có.
 * Chỉ có hàm thuần. `RunFlow` gọi rồi đưa vào `SaveStore.transact` và `StatSheet`, `SeclusionDialog` dùng để bày điều kiện; số liệu ở src/data/foundation.ts.
 */
import { FOUNDATION, FOUNDATION_BASE_SPEED, FOUNDATION_GRADES, FOUNDATION_TRAINING, type FoundationGrade } from '../../data/foundation';
import type { ActiveModifier, StatId } from '../../data/stats';
import { TRIBULATION_STEP } from '../../data/tamMa';
import type { Deal } from '../core/deal';
import type { SaveData } from '../core/SaveStore';

/** Vị trí trên thang phẩm, -1 là chưa có. */
export const gradeIndex = (grade: FoundationGrade | null): number => (grade ? FOUNDATION_GRADES.indexOf(grade) : -1);

export interface FoundationState {
  /** Phẩm đang có, null là chưa đột phá. */
  current: FoundationGrade | null;
  /**
   * Phẩm sẽ nhận nếu đột phá bây giờ: cao nhất trong các phẩm không vượt thành tích Tâm ma, cao hơn phẩm đang có, và đang có đúng gốc linh dược của nó.
   * Null là chưa có phẩm nào như vậy.
   */
  target: FoundationGrade | null;
  /** Đan chỉ tốn ở lần đột phá đầu. */
  pills: number;
  canBreak: boolean;
}

export function describeFoundation(save: Readonly<SaveData> | null): FoundationState {
  const current = save?.foundation ?? null;
  const cap = gradeIndex(save?.tamMa ?? null);
  const target = [...FOUNDATION_GRADES].reverse().find((grade) =>
    gradeIndex(grade) <= cap && gradeIndex(grade) > gradeIndex(current) && (save?.herbs[FOUNDATION[grade].herb] ?? 0) > 0) ?? null;
  const pills = current ? 0 : 1;
  const canBreak = target !== null && (save?.cultivation ?? 0) >= TRIBULATION_STEP && (save?.foundationPills ?? 0) >= pills;
  return { current, target, pills, canBreak };
}

/** Trừ đúng một gốc của phẩm nhận được (và một viên đan ở lần đầu), rồi ghi phẩm mới. Null khi chưa đủ điều kiện. */
export function foundationDeal(save: Readonly<SaveData> | null): Deal | null {
  const { current, target, pills, canBreak } = describeFoundation(save);
  if (!canBreak || !target) return null;
  return {
    cost: { herbs: { [FOUNDATION[target].herb]: 1 }, pills },
    check: (fresh) => fresh.foundation === current,
    apply: (draft) => { draft.foundation = target; },
  };
}

/** Các dòng cho nguồn `foundation` của `StatSheet`. Lượt đổi thẻ không phải chỉ số, `UpgradeSystem` nhận riêng. */
export function foundationModifiers(grade: FoundationGrade | null, step = 0): ActiveModifier[] {
  if (!grade) return [];
  const { rerolls: _, ...stats } = FOUNDATION[grade].bonus;
  // Phẩm và bậc tu cộng chung một dòng cho mỗi chỉ số, vì bảng chỉ số liệt kê theo nguồn.
  const total = new Map(Object.entries(stats) as [StatId, number][]);
  for (const [stat, add] of Object.entries(FOUNDATION_TRAINING.bonus) as [StatId, number][]) total.set(stat, (total.get(stat) ?? 0) + add * step);
  const lines: ActiveModifier[] = [...total].filter(([, add]) => add !== 0).map(([stat, add]) => ({ stat, add, from: 'foundation' }));
  return [...lines, { stat: 'moveSpeed', multiply: FOUNDATION_BASE_SPEED.to / FOUNDATION_BASE_SPEED.from, from: 'foundation' }];
}

/** Giá của bậc tu luyện Trúc Cơ thứ `step`, đếm từ 0. */
export function trainingCost(step: number): number {
  const { perPhase, cost: { base, linear, phaseScale } } = FOUNDATION_TRAINING;
  return Math.round((base + linear * step) * (step > 0 && step % perPhase === 0 ? phaseScale : 1));
}

/** Trả Linh Thạch để lên một bậc Trúc Cơ. Null khi chưa đột phá hoặc đã viên mãn. */
export function trainingDeal(save: Readonly<SaveData> | null): Deal | null {
  if (!save?.foundation || save.foundationStep >= FOUNDATION_TRAINING.steps) return null;
  const step = save.foundationStep;
  return {
    cost: { stones: trainingCost(step) },
    check: (fresh) => fresh.foundation !== null && fresh.foundationStep === step,
    apply: (draft) => { draft.foundationStep = step + 1; },
  };
}
