/**
 * @file Hàng ba ngôi sao đánh giá một ải, và số sao đang có của ải trong ô lưu (`starsOf`).
 * Dùng ở bảng tổng kết, đường đi và khung thông tin của bảng Chọn Ải. Luật chấm ở `RunFlow.closeRun`.
 */
import { MAX_STARS, type StageId } from '../data/stages';
import type { Strings } from '../data/locale';
import type { SaveData } from '../engine/core/SaveStore';
import { hasWon } from './stageInfo';

/** Ải thắng từ trước khi có sao thì được một sao. */
export const starsOf = (stage: StageId, save: SaveData | null): number => Math.max(save?.stars[stage] ?? 0, hasWon(stage, save) ? 1 : 0);

export function StageStars({ count, strings }: { count: number; strings: Strings }) {
  return (
    <span className="stars" role="img" aria-label={strings.stars.label.replace('{count}', String(count))}>
      {Array.from({ length: MAX_STARS }, (_, index) => <i key={index} data-on={index < count || undefined} aria-hidden="true">★</i>)}
    </span>
  );
}
