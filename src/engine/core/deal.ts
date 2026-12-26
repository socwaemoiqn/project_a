/**
 * @file Cửa giao dịch: hàm duy nhất được thêm hoặc bớt tiền trong bản lưu, và sau này là đồ. Kiểm tra trước, áp dụng cả gói vào một bản nháp.
 * Chỉ có hàm thuần. `SaveStore.transact` đọc bản lưu, gọi `settle`, rồi ghi đúng một lần. Thưởng cuối ván và tu luyện đi qua đây.
 */
import type { SaveData } from './SaveStore';

export interface Goods {
  /** Linh Thạch. Số nguyên, không âm. */
  stones?: number;
}

export interface Deal {
  /** Những gì phải trả. */
  cost?: Goods;
  /** Những gì được nhận. */
  gain?: Goods;
  /** Trạng thái còn hợp lệ không, ví dụ bậc tu luyện vẫn là bậc lúc tính giá. Bỏ trống là luôn hợp lệ. */
  check?(save: Readonly<SaveData>): boolean;
  /** Thay đổi đi kèm, ghi cùng lúc với tiền nên không bao giờ có cái này mà thiếu cái kia. */
  apply?(draft: SaveData): void;
}

/** Vì sao giao dịch không thành: thiếu Linh Thạch, hoặc trạng thái đã đổi. */
export type DealFailure = 'stones' | 'state';
export type DealResult = { isDone: true; save: SaveData } | { isDone: false; reason: DealFailure };

function readAmount(amount = 0): number {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error(`Invalid deal amount: ${amount}`);
  return amount;
}

/** Không đụng tới `save`: thành công thì trả về bản mới, không thì trả về lý do. */
export function settle(save: Readonly<SaveData>, { cost, gain, check, apply }: Deal): DealResult {
  const price = readAmount(cost?.stones);
  const reward = readAmount(gain?.stones);
  if (check && !check(save)) return { isDone: false, reason: 'state' };
  if (save.stones < price) return { isDone: false, reason: 'stones' };
  const draft: SaveData = structuredClone(save);
  draft.stones += reward - price;
  apply?.(draft);
  return { isDone: true, save: draft };
}
