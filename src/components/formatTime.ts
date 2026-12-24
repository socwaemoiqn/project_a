/**
 * @file Hàm đổi số giây thành chữ `phút:giây`.
 * Dùng cho đồng hồ của màn (`StageBar`, `ProgressHUD`) và bảng tổng kết (`MenuScreens`).
 */

/** Đổi số giây thành `phút:giây`, ví dụ 90 thành `1:30`. */
export function formatTime(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
