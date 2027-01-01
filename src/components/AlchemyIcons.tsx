/**
 * @file Hình tạm của luyện đan, vẽ bằng SVG theo màu trong src/data/alchemy.ts: linh dược, viên đan và cuộn đan phương.
 * Màn Chế tạo, Thương Các, HUD trong trận và bảng tổng kết dùng. Có ảnh vẽ thì thay ở đây. Dáng ở `.alchemy-icon` trong global.css.
 */
import type { CSSProperties } from 'react';
import { MATERIAL_COLORS, PILLS, type MaterialId, type PillId } from '../data/alchemy';

const tint = (color: string): CSSProperties => ({ '--tint': color } as CSSProperties);

export function MaterialIcon({ id }: { id: MaterialId }) {
  return (
    <span className="alchemy-icon" style={tint(MATERIAL_COLORS[id])}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path className="alchemy-stem" d="M20 37c0-8 1-13 0-19" />
        <path className="alchemy-leaf" d="M20 29c-7 1-12-2-14-8 7-2 12 1 14 8zM20 26c7 0 11-3 13-9-7-1-12 2-13 9z" />
        <circle className="alchemy-bloom" cx="20" cy="12" r="7" />
        <circle className="alchemy-shine" cx="17.5" cy="9.5" r="2.2" />
      </svg>
    </span>
  );
}

export function ElixirIcon({ id }: { id: PillId }) {
  return (
    <span className="alchemy-icon" style={tint(PILLS[id].color)}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle className="alchemy-bloom" cx="20" cy="21" r="13" />
        <path className="alchemy-swirl" d="M11 23c5 6 16 4 17-4 1-6-9-8-11-3-1 4 4 6 6 3" />
        <ellipse className="alchemy-shine" cx="15" cy="15" rx="4" ry="2.6" />
      </svg>
    </span>
  );
}
