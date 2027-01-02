/**
 * @file Luật của túi đồ: bốc cấp linh dược khi hạ boss, ghép linh dược lên cấp, và mua Trúc Cơ Đan.
 * Chỉ có hàm thuần. `RunFlow` gọi rồi đưa giao dịch vào `SaveStore.transact`; số liệu ở src/data/herbs.ts.
 */
import { FOUNDATION_PILL_PRICE, HERB_GRADES, HERBS, type HerbGrade, type HerbStage } from '../../data/herbs';
import type { Deal } from '../core/deal';

/** @param roll số ngẫu nhiên trong [0, 1) */
export function rollHerb(stage: HerbStage, roll: number): HerbGrade {
  let left = roll * 100;
  for (const grade of HERB_GRADES) {
    left -= HERBS.drops[stage][grade];
    if (left < 0) return grade;
  }
  return HERB_GRADES[0];
}

/** Cấp ghép ra từ cấp này. Null là cấp cao nhất, không ghép được nữa. */
export const nextGrade = (grade: HerbGrade): HerbGrade | null => HERB_GRADES[HERB_GRADES.indexOf(grade) + 1] ?? null;

export function fuseDeal(grade: HerbGrade): Deal | null {
  const next = nextGrade(grade);
  return next && { cost: { herbs: { [grade]: HERBS.fuse } }, gain: { herbs: { [next]: 1 } } };
}

/** Đan chỉ dùng cho lần đột phá đầu, nên đã đột phá hoặc đang có sẵn một viên thì không bán nữa. */
export const pillDeal = (): Deal => ({
  cost: { stones: FOUNDATION_PILL_PRICE },
  gain: { pills: 1 },
  check: (save) => save.foundation === null && save.foundationPills < 1,
});
