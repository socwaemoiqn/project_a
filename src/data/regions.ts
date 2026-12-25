/**
 * @file Bản đồ lớn: năm chương của cốt truyện và khu Luyện tập, kèm chỗ đặt trên hình bản đồ. Chương chưa có map nào thì hiện "Sắp có".
 * Map thuộc vùng nào ghi ở `region` trong stages.ts, tên và câu dẫn ở `regions` trong locale.ts. `StageDialog` vẽ bản đồ này.
 */
import { STAGE_IDS, STAGES, type StageId } from './stages';

export type RegionId = 'chapter_1' | 'chapter_2' | 'chapter_3' | 'chapter_4' | 'chapter_5' | 'practice';

export interface RegionDefinition {
  /** Tâm của vùng trên bản đồ, tính theo phần trăm từ góc trên bên trái. */
  x: number;
  y: number;
}

/** Xếp theo thứ tự truyện. Đường đi trên bản đồ nối các chương theo thứ tự này. */
export const REGIONS: Readonly<Record<RegionId, RegionDefinition>> = {
  chapter_1: { x: 13, y: 60 },
  chapter_2: { x: 32, y: 27 },
  chapter_3: { x: 51, y: 60 },
  chapter_4: { x: 70, y: 27 },
  chapter_5: { x: 88, y: 60 },
  practice: { x: 32, y: 76 },
};

export const REGION_IDS = Object.keys(REGIONS) as RegionId[];

/** Khu Luyện tập nằm ngoài cốt truyện, nên không có trên đường đi. */
export const CHAPTER_IDS: readonly RegionId[] = REGION_IDS.filter((id) => id !== 'practice');

/** Các map của vùng, theo thứ tự trong `STAGES`. */
export const stagesIn = (region: RegionId): StageId[] => STAGE_IDS.filter((id) => STAGES[id].region === region);
