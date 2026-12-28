/**
 * @file Icon vẽ (ảnh trong public/assets/icons/) bọc trong một thẻ SVG, để các quy tắc cỡ sẵn có của `svg` trong global.css vẫn dùng được.
 * Tên file trùng mã trong code; dạng tối thượng thêm `_ultimate`. `upgradeIcons`, `actionIcons`, `BoonModal`, `HerbIcon` và `TitleAssets` dùng.
 */
import { iconUrl } from '../data/icons';

export function ArtIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg className={className ? `art-icon ${className}` : 'art-icon'} viewBox="0 0 24 24" aria-hidden="true">
      <image href={iconUrl(name)} width="24" height="24" />
    </svg>
  );
}
