/**
 * @file Nhãn bậc Thiên Phạt trên HUD, chỉ hiện khi đã lấy Thẻ Nghịch Thiên.
 * `StageBar` dùng cho máy có chuột, `ProgressHUD` dùng cho cảm ứng. Số bậc lấy từ `progress:change`.
 */
import type { Strings } from '../data/locale';

export function TribulationBadge({ rank, strings }: { rank: number; strings: Strings }) {
  if (rank === 0) return null;
  return (
    // `key` theo bậc, nên mỗi lần tăng bậc nhãn lại nháy lên.
    <span key={rank} className="tribulation" title={strings.tribulationHint}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 1L4 14h6l-1 9 10-14h-7z" /></svg>
      {strings.tribulation} <b>{rank}</b>
    </span>
  );
}
