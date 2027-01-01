/**
 * @file Mười sao cường hoá dưới tên trang bị: số sao sáng bằng cấp, cả hàng đổi màu theo bốn mốc (1–2 bạc, 3–5 lam, 6–8 tím, 9–10 vàng), có vệt sáng và sao nhấp nháy.
 * `GearDetail` (Túi đồ, bảng Nhân vật) và màn Chế tạo (`CraftDialog`) dùng. Dáng ở `.gear-stars` trong global.css.
 */
import type { CSSProperties } from 'react';
import { ENHANCE_MAX } from '../data/enhance';

export function GearStars({ level }: { level: number }) {
  const tier = level >= 9 ? 4 : level >= 6 ? 3 : level >= 3 ? 2 : level >= 1 ? 1 : 0;
  return (
    <p className="gear-stars" data-tier={tier} role="img" aria-label={`+${level}/${ENHANCE_MAX}`}>
      {Array.from({ length: ENHANCE_MAX }, (_, index) => <i key={index} data-lit={index < level || undefined} style={{ '--star': index } as CSSProperties}>★</i>)}
    </p>
  );
}
