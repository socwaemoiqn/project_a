/**
 * @file Hình nhỏ của linh dược (ba lá trên gốc, tô màu theo phẩm; phẩm cao nhất có vệt sáng lướt qua lá) và của Trúc Cơ Đan (không thuộc phẩm nào). Vẽ bằng SVG.
 * `InventoryDialog`, `SeclusionDialog`, `ShopDialog` và bảng tổng kết (`SummaryRewards`) dùng. Màu ở `HERBS` trong src/data/herbs.ts, độ toả sáng và vệt sáng ở global.css.
 */
import { useId } from 'react';
import { HERBS, type HerbGrade } from '../data/herbs';

const LEAVES = [
  'M24 24C18 17 18 9 24 4c6 5 6 13 0 20Z',
  'M23 32C14 33 8 28 7 19c9-1 15 4 16 13Z',
  'M25 32c9 1 15-4 16-13-9-1-15 4-16 13Z',
] as const;

export function HerbIcon({ grade }: { grade: HerbGrade }) {
  const color = HERBS.colors[grade];
  const clip = useId().replace(/:/g, '');
  return (
    <svg className="herb-icon" viewBox="0 0 48 48" aria-hidden="true">
      {grade !== 'pham' && <circle cx="24" cy="24" r="21" fill={color} opacity="0.16" />}
      <path d="M24 42V22" stroke="#5c7a3c" strokeWidth="3" strokeLinecap="round" />
      {LEAVES.map((leaf, index) => <path key={leaf} d={leaf} fill={color} opacity={index === 0 ? 1 : 0.85} />)}
      {grade === 'tien' && (
        <>
          <clipPath id={clip}>{LEAVES.map((leaf) => <path key={leaf} d={leaf} />)}</clipPath>
          <g clipPath={`url(#${clip})`}><path className="herb-shine" d="M2 0h9L1 48h-9z" fill="#fff" /></g>
        </>
      )}
    </svg>
  );
}

export function PillIcon() {
  return (
    <svg className="herb-icon" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="25" r="13" fill="#b8462f" stroke="#e3a08c" strokeWidth="2.5" />
      <path d="M16 22c2-6 8-8 12-6" stroke="#ffe3da" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
