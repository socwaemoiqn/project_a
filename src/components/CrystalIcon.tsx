/**
 * @file Hình một viên Huyền Tinh: khối tinh thể vẽ bằng SVG, màu theo cấp (`CRYSTAL_COLORS`), số cấp ở giữa. Viên cấp cao có thêm mảnh phụ.
 * Màn Chế tạo (`CraftDialog`), Túi đồ và bảng tổng kết dùng. Dáng ở `.crystal` trong global.css.
 */
import type { CSSProperties } from 'react';
import { CRYSTAL_COLORS, HAS_CRYSTAL_ART } from '../data/crystalColors';
import { iconUrl } from '../data/icons';

export function CrystalIcon({ level, realm = 2 }: { level: number; realm?: number }) {
  const color = `#${CRYSTAL_COLORS[level - 1].toString(16).padStart(6, '0')}`;
  if (HAS_CRYSTAL_ART) {
    return (
      <span className="crystal crystal-art" data-realm={realm} style={{ '--crystal': color } as CSSProperties}>
        <img src={iconUrl(`crystal_${level}`)} alt="" draggable={false} />
        <b>{level}</b>
      </span>
    );
  }
  return (
    <span className="crystal" data-realm={realm} style={{ '--crystal': color } as CSSProperties}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        {level >= 4 && <path className="crystal-shard" d="M7 17l5-6 4 7-3 14-5-5z" />}
        {level >= 7 && <path className="crystal-shard" d="M33 17l-5-6-4 7 3 14 5-5z" />}
        <path className="crystal-body" d="M20 2l9 11-3 19-6 6-6-6-3-19z" />
        <path className="crystal-light" d="M20 2v36l-6-6-3-19z" />
        <path className="crystal-edge" d="M11 13l9 5 9-5M20 18v20" />
        <text x="20" y="27">{level}</text>
      </svg>
    </span>
  );
}
