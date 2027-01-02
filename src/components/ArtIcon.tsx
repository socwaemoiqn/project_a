/**
 * @file Icon vẽ (ảnh trong public/assets/icons/) bọc trong một thẻ SVG, để các quy tắc cỡ sẵn có của `svg` trong global.css vẫn dùng được.
 * Tên file trùng mã trong code; dạng tối thượng thêm `_ultimate`. `upgradeIcons`, `actionIcons`, `BoonModal`, `HerbIcon` và `TitleAssets` dùng.
 */
import { useState } from 'react';
import { iconUrl } from '../data/icons';

export function ArtIcon({ name, className }: { name: string; className?: string }) {
  // Chưa vẽ ảnh thì hiện một ấn thoi vàng, không để ô trống.
  const [missing, setMissing] = useState<string | null>(null);
  return (
    <svg className={className ? `art-icon ${className}` : 'art-icon'} viewBox="0 0 24 24" aria-hidden="true">
      {missing === name
        ? <path d="M12 2l10 10-10 10L2 12zm0 5l-2 3-3 2 3 2 2 3 2-3 3-2-3-2z" fill="#f0c763" stroke="#6d6237" strokeWidth="0.8" fillRule="evenodd" />
        : <image href={iconUrl(name)} width="24" height="24" onError={() => setMissing(name)} />}
    </svg>
  );
}
