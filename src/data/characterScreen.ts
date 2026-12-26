/**
 * @file Tranh nền của bảng Nhân vật và đường leo núi của trang Tu luyện: mỗi tầng Ngưng Khí một chỗ đứng, chỗ cuối là cảnh giới kế tiếp.
 * `CharacterDialog` vẽ tranh, `RealmRoute` vẽ đường. Số tầng nằm ở `CULTIVATION` trong cultivation.ts, đổi số tầng thì sửa cả đường ở đây.
 */

export const CHARACTER_SCREEN: Readonly<{ art: string; route: readonly (readonly [x: number, y: number])[] }> = {
  /** Tranh khổ 16:9, nằm trong public/. */
  art: 'assets/story/tien_nhan.webp',
  /** Phần trăm của tranh, xếp từ tầng 1. Thay tranh thì chấm lại các điểm này theo sườn núi. */
  route: [[31, 81], [39, 73], [48, 80], [57, 71], [66, 77], [73, 66], [63, 56], [71, 44], [62, 33], [65, 16]],
};
