/**
 * @file Vật phẩm hiếm rơi từ quái: Đan Dược hồi máu và Tụ Linh Phù hút hết Linh Thạch, cùng tầm nhặt và số lượng tối đa.
 * `ItemSystem` cho rơi và nhặt, `ItemEffects` xử lý tác dụng.
 */

/** `dan_duoc` là Đan Dược hồi máu, `tu_linh_phu` là Tụ Linh Phù hút hết Linh Thạch trên sân. */
export type ItemId = 'dan_duoc' | 'tu_linh_phu';

/** Tác dụng khi nhặt. Kiểu mới cần một bộ xử lý cùng tên trong `ItemEffects`, thiếu thì TypeScript báo lỗi. */
export type ItemEffect =
  /** Hồi chừng này phần máu tối đa. Máu đang đầy thì không nhặt, để dành lại trên sân. */
  | { kind: 'heal'; ratio: number }
  /** Hút hết Linh Thạch trên sân. */
  | { kind: 'attract' };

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
  /** Tiếng khi nhặt, là tên trong `AudioSFX`. */
  sound: 'heal' | 'talisman';
  effect: ItemEffect;
}

export const ITEMS: Readonly<Record<ItemId, ItemDefinition>> = {
  dan_duoc: { dropChance: 0.04, dropCooldown: 25, color: 0xff6a5a, sound: 'heal', effect: { kind: 'heal', ratio: 0.25 } },
  tu_linh_phu: { dropChance: 0.015, dropCooldown: 50, color: 0xffd75a, sound: 'talisman', effect: { kind: 'attract' } },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

/** Số vật phẩm tối đa nằm trên sân. Đầy thì không rơi thêm. */
export const MAX_ITEMS = 8;
/** Lại gần chừng này thì nhặt, đo từ tâm người chơi. Vật phẩm không bị hút như Linh Thạch. */
export const ITEM_REACH = 0.75;
