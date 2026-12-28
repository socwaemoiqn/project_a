/**
 * @file Tải và giải mã sẵn tranh các chương của bảng Chọn Ải, để bảng không khựng ở lần mở đầu.
 * `MenuScreens` gọi khi menu hiện. Danh sách tranh ở `REGIONS` trong regions.ts, `WorldMap` là nơi vẽ.
 */
import { REGION_IDS, REGIONS } from '../data/regions';

/** Giữ tham chiếu để trình duyệt không bỏ ảnh đã giải mã quá sớm. */
let held: HTMLImageElement[] | null = null;

export function preloadRegionArt(): void {
  if (held) return;
  held = REGION_IDS.map((id) => {
    const image = new Image();
    image.src = REGIONS[id].art;
    // Tải hỏng thì thôi: bảng Chọn Ải tự tải lại khi mở.
    image.decode().catch(() => {});
    return image;
  });
}
