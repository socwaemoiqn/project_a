/**
 * @file Linh dược rơi từ Cửu U Yêu Vương và Thanh Mộc Giao Long (các ải trong `HERBS.drops`) và Trúc Cơ Đan bán ở Thương Các: bốn cấp, tỉ lệ rơi, luật ghép và giá đan.
 * Chỉ có số liệu. Luật nằm ở src/engine/systems/Inventory.ts; `RunFlow` bốc lúc thắng, `InventoryDialog` và `ShopDialog` hiện. Chữ ở `herbs` trong locale.ts.
 */
import { GRADE_COLORS } from './grades';

import type { StageId } from './stages';

export const HERB_GRADES = ['pham', 'linh', 'thuong', 'tien'] as const;
export type HerbGrade = (typeof HERB_GRADES)[number];
export type Herbs = Record<HerbGrade, number>;

export const HERBS = {
  /**
   * Chỉ thắng ải có ở đây mới rơi linh dược, mỗi lần đúng một gốc, cấp bốc theo tỉ lệ phần trăm (tổng mỗi ải bằng 100).
   * Linh Mạch Cổ Đàm khó hơn Hậu sơn nên ra cấp cao nhiều hơn.
   */
  drops: {
    stage_1: { pham: 57, linh: 28, thuong: 10, tien: 5 },
    co_dam: { pham: 45, linh: 33, thuong: 15, tien: 7 },
  },
  /** Số gốc cùng cấp ghép thành một gốc cấp trên. */
  fuse: 3,
  /** Màu lá và quầng của từng cấp trên UI, theo màu phẩm cấp chung. */
  colors: { pham: GRADE_COLORS[0], linh: GRADE_COLORS[1], thuong: GRADE_COLORS[2], tien: GRADE_COLORS[3] },
} as const satisfies { drops: Partial<Record<StageId, Herbs>>; fuse: number; colors: Record<HerbGrade, string> };

export type HerbStage = keyof typeof HERBS.drops;
export const HERB_STAGES = Object.keys(HERBS.drops) as HerbStage[];
export const isHerbStage = (stage: StageId): stage is HerbStage => stage in HERBS.drops;

/** Giá một viên Trúc Cơ Đan, tính bằng Linh Thạch. */
export const FOUNDATION_PILL_PRICE = 10_000;

export const noHerbs = (): Herbs => ({ pham: 0, linh: 0, thuong: 0, tien: 0 });
