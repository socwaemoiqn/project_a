/**
 * @file Danh sách chỉ số của người chơi thay đổi được, và cách khai báo một dòng cộng hoặc nhân (`StatModifier`).
 * `StatSheet` gộp các dòng này thành chỉ số cuối cùng. Nguồn đang dùng: tu vi và Thẻ Nghịch Thiên trong upgrades.ts, cảnh giới trong cultivation.ts, mưa của Hoán Vũ.
 */

import type { PactId, PassiveId } from './upgrades';

/** Chỉ số của người chơi mà tu vi, cảnh giới, và sau này là trang bị, thay đổi được. Gốc của mỗi chỉ số là 1. */
export type StatId = 'damage' | 'moveSpeed' | 'maxHp' | 'magnet' | 'cooldown' | 'regen';

export const STAT_IDS: readonly StatId[] = ['damage', 'moveSpeed', 'maxHp', 'magnet', 'cooldown', 'regen'];

export type StatGroupId = 'attack' | 'defence' | 'utility';

/** Các nhóm ở trang Chỉ số của bảng Nhân vật, và nhóm đứng bên nào của nhân vật. Mỗi chỉ số thuộc đúng một nhóm. */
export const STAT_GROUPS: readonly { id: StatGroupId; side: 'left' | 'right'; stats: readonly StatId[] }[] = [
  { id: 'attack', side: 'left', stats: ['damage', 'cooldown'] },
  { id: 'defence', side: 'right', stats: ['maxHp', 'regen'] },
  { id: 'utility', side: 'right', stats: ['moveSpeed', 'magnet'] },
];

/**
 * Một dòng thay đổi chỉ số. Mọi `add` của mọi nguồn được cộng trước, rồi mới nhân lần lượt các `multiply`:
 * `(1 + tổng add) * tích multiply`. Số âm ở `add` là giảm.
 */
export interface StatModifier {
  stat: StatId;
  add?: number;
  multiply?: number;
}

/** Thứ đã cho một dòng chỉ số: tu vi, Thẻ Nghịch Thiên, mưa của Hoán Vũ hoặc cảnh giới (`cultivation`). Trang bị sau này thêm mã của mình vào đây. */
export type StatOrigin = PassiveId | PactId | 'rain' | 'cultivation';

/** Một dòng đang có hiệu lực, kèm nơi nó đến, để bảng chỉ số giải thích được từng con số. */
export interface ActiveModifier extends StatModifier {
  from: StatOrigin;
}
