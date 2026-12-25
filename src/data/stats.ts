/**
 * @file Danh sách chỉ số của người chơi thay đổi được, và cách khai báo một dòng cộng hoặc nhân (`StatModifier`).
 * `StatSheet` gộp các dòng này thành chỉ số cuối cùng. Tu vi trong upgrades.ts là nguồn đang dùng.
 */

import type { PactId, PassiveId } from './upgrades';

/** Chỉ số của người chơi mà tu vi, và sau này là trang bị, cảnh giới, thẻ bùa, thay đổi được. Gốc của mỗi chỉ số là 1. */
export type StatId = 'damage' | 'moveSpeed' | 'maxHp' | 'magnet' | 'cooldown' | 'regen';

export const STAT_IDS: readonly StatId[] = ['damage', 'moveSpeed', 'maxHp', 'magnet', 'cooldown', 'regen'];

/**
 * Một dòng thay đổi chỉ số. Mọi `add` của mọi nguồn được cộng trước, rồi mới nhân lần lượt các `multiply`:
 * `(1 + tổng add) * tích multiply`. Số âm ở `add` là giảm.
 */
export interface StatModifier {
  stat: StatId;
  add?: number;
  multiply?: number;
}

/** Thứ đã cho một dòng chỉ số: tu vi, Thẻ Nghịch Thiên hoặc mưa của Hoán Vũ. Trang bị, cảnh giới sau này thêm mã của mình vào đây. */
export type StatOrigin = PassiveId | PactId | 'rain';

/** Một dòng đang có hiệu lực, kèm nơi nó đến, để bảng chỉ số giải thích được từng con số. */
export interface ActiveModifier extends StatModifier {
  from: StatOrigin;
}
