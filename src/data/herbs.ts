/**
 * @file Linh dược rơi từ boss và Trúc Cơ Đan bán ở Thương Các: bốn cấp, tỉ lệ rơi, luật ghép và giá đan.
 * Chỉ có số liệu. Luật nằm ở src/engine/systems/Inventory.ts; `RunFlow` bốc lúc thắng, `InventoryDialog` và `ShopDialog` hiện. Chữ ở `herbs` trong locale.ts.
 */
export const HERB_GRADES = ['pham', 'linh', 'thuong', 'tien'] as const;
export type HerbGrade = (typeof HERB_GRADES)[number];
export type Herbs = Record<HerbGrade, number>;

export const HERBS = {
  /** Mỗi lần hạ boss được đúng một gốc, cấp bốc theo tỉ lệ phần trăm này. Tổng phải bằng 100. */
  drop: { pham: 57, linh: 28, thuong: 10, tien: 5 },
  /** Số gốc cùng cấp ghép thành một gốc cấp trên. */
  fuse: 3,
  /** Màu lá và quầng của từng cấp trên UI. */
  colors: { pham: '#b9c8a8', linh: '#6fd8c0', thuong: '#c59cff', tien: '#ffcf4a' },
} as const satisfies { drop: Herbs; fuse: number; colors: Record<HerbGrade, string> };

/** Giá một viên Trúc Cơ Đan, tính bằng Linh Thạch. */
export const FOUNDATION_PILL_PRICE = 10_000;

export const noHerbs = (): Herbs => ({ pham: 0, linh: 0, thuong: 0, tien: 0 });
