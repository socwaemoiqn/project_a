/**
 * @file Bốn màu phẩm cấp dùng chung cho cả game, xếp từ thấp lên cao: Phàm, Linh (Nhân), Địa (Thượng), Thiên (Tiên).
 * Chỉ có số liệu. `HERBS` (herbs.ts) và `FOUNDATION` (foundation.ts) lấy màu ở đây; UI gắn màu bằng `gradeProps` trong src/components/gradeProps.ts, độ toả sáng ở `[data-rank]` trong global.css.
 */
export const GRADE_COLORS = ['#cbd5e1', '#38bdf8', '#c084fc', '#facc15'] as const;

/** Thứ hạng phẩm, 1 là thấp nhất. */
export type GradeRank = 1 | 2 | 3 | 4;
