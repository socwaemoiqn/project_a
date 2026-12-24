/**
 * @file Các hình nền của màn hình bắt đầu và thời gian đứng lại của mỗi hình.
 * Dùng bởi `MenuBackdrop`. File ảnh nằm trong public/assets/menu/.
 */

export interface MenuBackground {
  file: string;
  /** Phần trăm từ mép trái tới chỗ đáng xem nhất. Màn hình dọc chỉ thấy một dải hẹp quanh điểm này. */
  focus: number;
  /** Lật ngang ở màn hình ngang, để cảnh chính nằm bên phải và chừa bên trái cho menu. */
  isMirrored: boolean;
}

/** Hình nền của màn hình bắt đầu, hiện lần lượt rồi lặp lại. File nằm trong `public/`. */
export const MENU_BACKGROUNDS: readonly MenuBackground[] = [
  { file: 'assets/menu/tien-cung.webp', focus: 67, isMirrored: false },
  { file: 'assets/menu/tien-mon.webp', focus: 27, isMirrored: true },
  { file: 'assets/menu/thuy-mac.webp', focus: 80, isMirrored: false },
];

/** Mỗi hình đứng lại bao nhiêu giây, tính cả lúc đang chuyển. Thời gian chuyển là `menu-fade` trong `global.css`. */
export const MENU_BACKGROUND_SECONDS = 9;
