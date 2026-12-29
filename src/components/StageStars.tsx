/**
 * @file Hàng ba ngôi sao đánh giá một ải, và số sao đang có của ải ở một bậc độ khó trong ô lưu (`starsOf`).
 * Dùng ở bảng tổng kết, đường đi và khung thông tin của bảng Chọn Ải. Luật chấm ở `RunFlow.closeRun`, chữ của từng điều kiện ở `starRules`.
 */
import { MAX_STARS, STAGES, type StageId } from '../data/stages';
import type { StageTier } from '../data/tiers';
import type { Strings } from '../data/locale';
import type { SaveData } from '../engine/core/SaveStore';
import { hasWon } from './stageInfo';

/** Ải thắng từ trước khi có sao thì được một sao. */
export const starsOf = (stage: StageId, save: SaveData | null, tier: StageTier = 'normal'): number =>
  tier === 'normal' ? Math.max(save?.stars[stage] ?? 0, hasWon(stage, save) ? 1 : 0) : save?.tierStars[tier][stage] ?? 0;

/** Điều kiện của 1, 2, 3 sao ở ải này, theo thứ tự. Ải có `starHp` chỉ tính máu còn lại. */
export const starRules = (stage: StageId, strings: Strings): readonly string[] => {
  const { starHp } = STAGES[stage];
  if (!starHp) return strings.stars.rules;
  return strings.stars.hpRules.map((rule, index) => rule.replace('{percent}', String(Math.round((starHp[index - 1] ?? 0) * 100))));
};

export function StageStars({ count, strings }: { count: number; strings: Strings }) {
  return (
    <span className="stars" role="img" aria-label={strings.stars.label.replace('{count}', String(count))}>
      {Array.from({ length: MAX_STARS }, (_, index) => <i key={index} data-on={index < count || undefined} aria-hidden="true">★</i>)}
    </span>
  );
}
