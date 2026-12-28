/**
 * @file Thiên Nghịch Châu: số liệu quay ngược thời gian lúc ngã xuống và cái giá phải trả.
 * Chỉ có số liệu. Luật của ván nằm ở `RunFlow`, việc quay ngược ở src/engine/systems/PearlSystem.ts, bảng chọn ở src/components/PearlModal.tsx.
 */
export const PEARL = {
  /** Quay về chỗ đứng chừng này giây trước. */
  rewind: 3,
  /** Cách nhau chừng này giây thì ghi lại một chỗ đứng. */
  sampleEvery: 0.1,
  /** Phần máu tối đa có lại sau khi quay ngược, 0..1. */
  hpRatio: 0.4,
  /** Số giây bất tử sau đó, kể cả với đòn không né được. */
  guard: 2,
  /** Quái trong bán kính này bị đẩy lùi chừng `push` đơn vị. Boss đứng vững. */
  pushRadius: 6,
  push: 3.5,
  color: 0x8fd8ff,
  /** Cái giá của ván đã dùng châu. */
  price: {
    /** Phần Linh Thạch kiếm trong ván còn giữ được. */
    stones: 0.5,
    /** Tỉ lệ rơi đồ (linh dược của boss và vật phẩm trên sân) còn lại. */
    drops: 0.75,
  },
} as const;
