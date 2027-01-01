/**
 * @file Hình của luyện đan (ảnh vẽ, quầng màu theo src/data/alchemy.ts): linh dược, viên đan và cuộn đan phương.
 * Màn Chế tạo, Thương Các, HUD trong trận và bảng tổng kết dùng. Ảnh cắt bằng scripts/build-item-icons.py, dáng ở `.alchemy-icon` trong global.css.
 */
import type { CSSProperties } from 'react';
import { MATERIAL_COLORS, PILLS, type MaterialId, type PillId } from '../data/alchemy';
import { iconUrl } from '../data/icons';

const tint = (color: string): CSSProperties => ({ '--tint': color } as CSSProperties);

const art = (name: string) => <img src={iconUrl(name)} alt="" draggable={false} />;

export function MaterialIcon({ id }: { id: MaterialId }) {
  return <span className="alchemy-icon" style={tint(MATERIAL_COLORS[id])}>{art(`material_${id}`)}</span>;
}

export function ElixirIcon({ id }: { id: PillId }) {
  return <span className="alchemy-icon" style={tint(PILLS[id].color)}>{art(`pill_${id}`)}</span>;
}

/** Đan phương: cuộn giấy, góc dưới là viên đan nó luyện ra. */
export function RecipeIcon({ id }: { id: PillId }) {
  return <span className="alchemy-icon alchemy-recipe" style={tint(PILLS[id].color)}>{art('recipe_scroll')}{art(`pill_${id}`)}</span>;
}
