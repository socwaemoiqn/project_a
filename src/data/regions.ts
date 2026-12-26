/**
 * @file Bản đồ thiên hạ: năm chương của cốt truyện và khu Luyện tập, mỗi vùng một bức tranh nền. Chương chưa có ải nào thì hiện "Sắp ra mắt".
 * Ải thuộc vùng nào ghi ở `region` trong stages.ts, tên và câu dẫn ở `regions` trong locale.ts. `StageDialog` và `WorldMap` vẽ bản đồ này.
 */
import { STAGE_IDS, STAGES, type StageId } from './stages';

export type RegionId = 'chapter_1' | 'chapter_2' | 'chapter_3' | 'chapter_4' | 'chapter_5' | 'practice';

export interface RegionDefinition {
  /** Tranh nền khổ 16:9, nằm trong public/. */
  art: string;
}

/** Xếp theo thứ tự truyện, từ trái sang phải. Tranh đang mượn của phim mở đầu và menu, có tranh riêng thì thay ở đây. */
export const REGIONS: Readonly<Record<RegionId, RegionDefinition>> = {
  chapter_1: { art: 'assets/story/thon_que.webp' },
  chapter_2: { art: 'assets/story/rung_dem.webp' },
  chapter_3: { art: 'assets/menu/tien-mon.webp' },
  chapter_4: { art: 'assets/story/tien_nhan.webp' },
  chapter_5: { art: 'assets/menu/tien-cung.webp' },
  practice: { art: 'assets/menu/thuy-mac.webp' },
};

export const REGION_IDS = Object.keys(REGIONS) as RegionId[];

/** Khu Luyện tập nằm ngoài cốt truyện, nên không đứng chung hàng với các chương. */
export const CHAPTER_IDS: readonly RegionId[] = REGION_IDS.filter((id) => id !== 'practice');

/** Các ải của vùng, theo thứ tự trong `STAGES`. */
export const stagesIn = (region: RegionId): StageId[] => STAGE_IDS.filter((id) => STAGES[id].region === region);
