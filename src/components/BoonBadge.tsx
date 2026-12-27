/**
 * @file Nhãn trên HUD cho biết quái đang mạnh thêm bao nhiêu vì thẻ Cơ Duyên, chỉ hiện khi đã lấy thẻ.
 * `StageBar` dùng cho máy có chuột, `ProgressHUD` dùng cho cảm ứng. Số điểm lấy từ `progress:change`.
 */
import { BOON_PRESSURE } from '../data/boons';
import type { Strings } from '../data/locale';
import { formatChange } from './UpgradeCardBody';

/** Câu "quái mạnh thêm bao nhiêu" của số điểm này. */
export const formatPressure = (points: number, strings: Strings, withChampion = true): string => {
  const text = strings.boonPressure
    .replace('{count}', formatChange(BOON_PRESSURE.count * points))
    .replace('{hp}', formatChange(BOON_PRESSURE.hp * points));
  return withChampion && points >= BOON_PRESSURE.champion.points ? `${text}, ${strings.boonChampion}` : text;
};

export function BoonBadge({ points, strings }: { points: number; strings: Strings }) {
  if (points === 0) return null;
  const text = formatPressure(points, strings);
  return (
    <span className="boon-badge" title={`${strings.boonPressureHint} ${text}`}>
      {strings.boon} <b>{text}</b>
    </span>
  );
}
