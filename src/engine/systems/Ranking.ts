/**
 * @file Thành tích đưa lên bảng xếp hạng, suy ra từ các ô lưu: cảnh giới cao nhất và lực chiến cao nhất (hai số có thể đến từ hai ô).
 * Hàm thuần, chỉ tính chỉ số lâu dài (tu luyện, Trúc Cơ, trang bị, luyện thể), nên giữa trận hay ngoài menu đều ra cùng một số. `CloudSync` gọi.
 */
import { STAT_BASE } from '../../data/stats';
import { combatPower } from '../../data/power';
import { FOUNDATION_GRADES, type FoundationGrade } from '../../data/foundation';
import type { SaveData } from '../core/SaveStore';
import { bodyModifiers } from './BodyTree';
import { cultivationModifiers, describeCultivation } from './Cultivation';
import { foundationModifiers } from './Foundation';
import { gearModifiers, setTiers } from './Gear';
import { totalStats } from './statTotals';

export interface Standing {
  /** Số để xếp cảnh giới: Trúc Cơ luôn trên Ngưng Khí; cùng cảnh giới thì xét bậc tu, rồi tới phẩm. */
  realm: number;
  cultivation: number;
  foundation: FoundationGrade | null;
  foundationStep: number;
  power: number;
}

const FOUNDATION_RANK = 1000;

function realmScore(save: SaveData): number {
  if (!save.foundation) return save.cultivation;
  return FOUNDATION_RANK + save.foundationStep * 10 + FOUNDATION_GRADES.indexOf(save.foundation);
}

function powerOf(save: SaveData): number {
  const values = totalStats([
    ...cultivationModifiers(describeCultivation(save.cultivation)),
    ...foundationModifiers(save.foundation, save.foundationStep),
    ...gearModifiers(save.gear),
    ...bodyModifiers(save.bodyNodes),
  ], { ...STAT_BASE });
  return combatPower(values, setTiers(save.gear));
}

/** Null là chưa có ô nào có tiến trình. */
export function standingOf(slots: readonly (SaveData | null)[]): Standing | null {
  const saves = slots.filter((save): save is SaveData => save !== null);
  if (saves.length === 0) return null;
  const top = saves.reduce((best, save) => (realmScore(save) > realmScore(best) ? save : best));
  return {
    realm: realmScore(top), cultivation: top.cultivation, foundation: top.foundation, foundationStep: top.foundationStep,
    power: Math.max(...saves.map(powerOf)),
  };
}
