/**
 * @file Gắn màu phẩm cấp lên một phần tử UI: `data-rank` để global.css chọn độ toả sáng, biến `--grade` là màu.
 * `GoodsSlot`, `InventoryDialog`, `SeclusionDialog`, `BreakthroughDone` và `CharacterDialog` dùng; màu ở src/data/grades.ts.
 */
import type { CSSProperties } from 'react';
import { FOUNDATION_GRADES, type FoundationGrade } from '../data/foundation';
import { GRADE_COLORS, type GradeRank } from '../data/grades';
import { HERB_GRADES, type HerbGrade } from '../data/herbs';

export const herbRank = (grade: HerbGrade): GradeRank => (HERB_GRADES.indexOf(grade) + 1) as GradeRank;
export const foundationRank = (grade: FoundationGrade): GradeRank => (FOUNDATION_GRADES.indexOf(grade) + 1) as GradeRank;

/** Không có hạng (đồ không thuộc phẩm nào) thì không gắn gì, phần tử giữ màu trung tính. */
export const gradeProps = (rank: GradeRank | undefined) =>
  (rank ? { 'data-rank': rank, style: { '--grade': GRADE_COLORS[rank - 1] } as CSSProperties } : {});
