/** `dan_duoc` là Đan Dược hồi máu, `tu_linh_phu` là Tụ Linh Phù hút hết Linh Thạch trên sân. */
export type ItemId = 'dan_duoc' | 'tu_linh_phu';

export interface ItemDefinition {
  /** Tỉ lệ rơi mỗi khi diệt một con quái bất kỳ, 0..1. */
  dropChance: number;
  /**
   * Vừa rơi một viên thì chờ chừng này giây mới rơi viên kế. Nhờ vậy về sau diệt quái nhanh gấp mười lần thì vật
   * phẩm vẫn hiếm như lúc đầu.
   */
  dropCooldown: number;
  /** Màu tia sáng quanh vật phẩm. */
  color: number;
}

export const ITEMS: Readonly<Record<ItemId, ItemDefinition>> = {
  dan_duoc: { dropChance: 0.04, dropCooldown: 25, color: 0xff6a5a },
  tu_linh_phu: { dropChance: 0.015, dropCooldown: 50, color: 0xffd75a },
};

/** Đan Dược hồi chừng này phần máu tối đa. Máu đang đầy thì không nhặt, để dành lại trên sân. */
export const PILL_HEAL = 0.25;

/** Số vật phẩm tối đa nằm trên sân. Đầy thì không rơi thêm. */
export const MAX_ITEMS = 8;
/** Lại gần chừng này thì nhặt, đo từ tâm người chơi. Vật phẩm không bị hút như Linh Thạch. */
export const ITEM_REACH = 0.75;
