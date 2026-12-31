/**
 * @file Số liệu Cực Cảnh: thanh sát ý nạp bằng gì, bật được bao lâu, mạnh thêm bao nhiêu, và màu sét quanh người.
 * `ExtremeSystem` và `ExtremeAura` đọc. Chỉ có dữ liệu. Số chưa đo bằng máy chơi thử.
 */
import type { MilestoneId } from './unlocks';

export const EXTREME = {
  /** Hạ ải này rồi thì có thanh sát ý ở mọi ải, trừ Luyện tập và Tâm ma. */
  unlock: 'stage:thon_chay' as MilestoneId,
  /** Phần thanh nạp được khi hạ một con, theo hạng. */
  kill: { normal: 0.02, champion: 0.2 },
  perfectBlock: 0.25,
  /** Lướt xuyên qua một đòn, mỗi lần lướt tính một lần. */
  dodge: 0.1,
  /** Đang đánh bầy mà chừng này giây không hạ được con nào thì thanh bắt đầu tụt. Đánh boss và lúc thanh đã đầy thì không tụt. */
  decayAfter: 4,
  decayPerSecond: 0.06,
  duration: 6,
  /** Phần chạy và đánh nhanh thêm. */
  haste: 0.3,
  /** Đòn đầu trúng boss làm nó khựng chừng này giây. */
  stagger: 1.5,
} as const;

/** Tia sét đỏ đen bám quanh người lúc đang Cực Cảnh. */
export const EXTREME_AURA = {
  bolts: 7,
  segments: 6,
  /** Bán kính quanh trục người và chiều cao tia đạt tới. */
  radius: 0.68,
  height: 1.9,
  /** Độ lệch ngang của mỗi khúc. */
  jitter: 0.22,
  width: 0.06,
  /** Bề rộng lớp viền đen bọc ngoài lõi đỏ. */
  edge: 0.17,
  /** Số lần vẽ lại hình tia mỗi giây. */
  rate: 18,
  core: 0xff2a3c,
  shadow: 0x14000a,
} as const;
