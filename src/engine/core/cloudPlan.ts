/**
 * @file Luật đồng bộ một ô lưu giữa máy và tài khoản: giữ nguyên, đẩy lên, tải về hay hỏi người chơi. Hàm thuần, không đọc ghi gì.
 * `CloudSync` gọi cho từng ô. Các chuỗi đưa vào phải cùng được chuẩn hoá bằng `SaveStore`, để so bằng nhau được.
 */
export type SlotAction = 'same' | 'push' | 'pull' | 'ask';

export interface SlotState {
  /** Nội dung ô trên máy, null là trống. */
  local: string | null;
  /** Nội dung ô trên mạng, null là trống. */
  remote: string | null;
  /** Nội dung hai bên ở lần đồng bộ gần nhất. */
  base: string | null;
  /** Người chơi đã bấm xoá ô này từ lần đồng bộ gần nhất. */
  isDeleted: boolean;
  /** Máy đang giữ bản lưu của tài khoản khác: không được tự đẩy lên. */
  isForeign: boolean;
}

export function planSlot({ local, remote, base, isDeleted, isForeign }: SlotState): SlotAction {
  if (local === remote) return 'same';
  if (local === null) {
    // Ô trống mà không phải do bấm xoá (máy mới, dữ liệu trình duyệt mất hoặc hỏng) thì không bao giờ xoá bản trên mạng.
    if (!isDeleted) return 'pull';
    return remote === base ? 'push' : 'ask';
  }
  if (isForeign) return 'ask';
  if (local === base) return 'pull';
  if (remote === base) return 'push';
  return 'ask';
}
