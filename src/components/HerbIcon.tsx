/**
 * @file Hình nhỏ của linh dược (ba lá trên gốc, tô màu theo cấp) và của Trúc Cơ Đan. Vẽ bằng SVG.
 * `InventoryDialog`, `ShopDialog` và bảng tổng kết (`MenuScreens`) dùng. Màu ở `HERBS` trong src/data/herbs.ts.
 */
import { HERBS, type HerbGrade } from '../data/herbs';

export function HerbIcon({ grade }: { grade: HerbGrade }) {
  const color = HERBS.colors[grade];
  return (
    <svg className="herb-icon" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill={color} opacity="0.16" />
      <path d="M24 42V22" stroke="#5c7a3c" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 24C18 17 18 9 24 4c6 5 6 13 0 20Z" fill={color} />
      <path d="M23 32C14 33 8 28 7 19c9-1 15 4 16 13Z" fill={color} opacity="0.85" />
      <path d="M25 32c9 1 15-4 16-13-9-1-15 4-16 13Z" fill={color} opacity="0.85" />
    </svg>
  );
}

export function PillIcon() {
  return (
    <svg className="herb-icon" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="#f0c763" opacity="0.16" />
      <circle cx="24" cy="25" r="13" fill="#b8462f" stroke="#f0c763" strokeWidth="2.5" />
      <path d="M16 22c2-6 8-8 12-6" stroke="#ffe7b0" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
