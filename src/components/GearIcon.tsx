/**
 * @file Ô hình của trang bị có khung theo phẩm: ảnh 12 món trong public/assets/icons/ (cắt bằng scripts/build-gear-icons.py), ô còn trống vẽ bóng bằng SVG.
 * Túi đồ (`GearBag`), bảng tổng kết (`GearLoot`) và báo nhặt đồ (`GearNotice`) dùng. Màu và độ hoành tráng của phẩm ở `.gear-art` trong global.css.
 */
import { GEAR_GRADES, SET_ART, SET_REALM, setOf, slotOf, type GearGrade, type GearId, type GearSlot } from '../data/gear';
import type { GradeRank } from '../data/grades';
import { iconUrl } from '../data/icons';
import { gradeProps } from './gradeProps';

export const gearRank = (grade: GearGrade): GradeRank => (GEAR_GRADES.indexOf(grade) + 1) as GradeRank;

const PATHS: Readonly<Record<GearSlot, string>> = {
  sword: 'M19 3l2 2-10 11-3-3zM7 14l3 3-2 1 1 2-2 1-1-2-2 1-1-2 2-1-2-2 1-2 2 1z',
  bracer: 'M7 3h10l-1 18H8zM8 8h8M8.3 13h7.4M9 17h6',
  crown: 'M4 18l-1-9 5 4 4-8 4 8 5-4-1 9zM5 21h14',
  robe: 'M8 3l4 3 4-3 5 6-3 2v10H6V11L3 9zM12 6v15M7 14h10',
  boots: 'M8 3h7v11l5 3v4H8zM8 17h12M8 8h7',
  pendant: 'M7 3c0 4 3 5 5 6 2-1 5-2 5-6M12 9a6 6 0 100 12 6 6 0 000-12zm0 4a2 2 0 100 4 2 2 0 000-4z',
};

/** Ô hình của một món, hoặc của ô trang bị còn trống khi không có `grade`. */
export function GearIcon({ slot, id, grade, level = 0 }: { slot?: GearSlot; id?: GearId; grade?: GearGrade; level?: number }) {
  const shown = slot ?? slotOf(id!);
  return (
    <span className="gear-art" data-set={id && setOf(id)} data-grade={grade} {...gradeProps(grade && gearRank(grade))}>
      {id
        ? <img src={iconUrl(`gear_${SET_ART[setOf(id)]}_${shown}`)} alt="" draggable={false} />
        : <svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[shown]} /></svg>}
      {id && SET_REALM[setOf(id)] > 1 && <i className="gear-realm" aria-hidden="true" />}
      {level > 0 && <b className="gear-level">+{level}</b>}
    </span>
  );
}
