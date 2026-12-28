/**
 * @file Hình nhỏ của linh dược (ảnh vẽ, quầng màu theo phẩm; phẩm cao nhất có vệt sáng lướt qua) và của Trúc Cơ Đan (không thuộc phẩm nào).
 * `InventoryDialog`, `SeclusionDialog`, `ShopDialog` và bảng tổng kết (`SummaryRewards`) dùng. Màu ở `HERBS` trong src/data/herbs.ts, độ toả sáng và vệt sáng ở global.css.
 */
import { useId } from 'react';
import { HERBS, type HerbGrade } from '../data/herbs';
import { iconUrl } from '../data/icons';
import { ArtIcon } from './ArtIcon';

export function HerbIcon({ grade }: { grade: HerbGrade }) {
  const mask = useId().replace(/:/g, '');
  const image = <image href={iconUrl(`linh_duoc_${grade}`)} width="48" height="48" />;
  return (
    <svg className="herb-icon" viewBox="0 0 48 48" aria-hidden="true">
      {grade !== 'pham' && <circle cx="24" cy="24" r="21" fill={HERBS.colors[grade]} opacity="0.16" />}
      {image}
      {grade === 'tien' && (
        <>
          <mask id={mask} style={{ maskType: 'alpha' }}>{image}</mask>
          <g mask={`url(#${mask})`}><path className="herb-shine" d="M2 0h9L1 48h-9z" fill="#fff" /></g>
        </>
      )}
    </svg>
  );
}

export const PillIcon = () => <ArtIcon name="truc_co_dan" className="herb-icon" />;
