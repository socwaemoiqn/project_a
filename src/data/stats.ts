/**
 * @file Danh sách chỉ số của người chơi thay đổi được, và cách khai báo một dòng cộng hoặc nhân (`StatModifier`).
 * `StatSheet` gộp các dòng này thành chỉ số cuối cùng. Nguồn đang dùng: tu vi và Thẻ Nghịch Thiên trong upgrades.ts, cảnh giới trong cultivation.ts, mưa của Hoán Vũ, thẻ Cơ Duyên trong boons.ts.
 */

import type { BoonId } from './boons';
import type { PactId, PassiveId } from './upgrades';

/**
 * Chỉ số của người chơi mà tu vi, cảnh giới, và sau này là trang bị, thay đổi được. `resist` là tỉ lệ không dính hiệu ứng bất lợi,
 * `recovery` làm hiệu ứng hết nhanh hơn: thời gian nhân với 1 / (1 + chỉ số).
 * `spirit` là tốc độ hồi linh lực, dùng cho lướt né và đỡ đòn; `maxSpirit` nhân vào linh lực tối đa.
 */
export type StatId = 'damage' | 'moveSpeed' | 'maxHp' | 'magnet' | 'cooldown' | 'regen' | 'resist' | 'recovery' | 'spirit' | 'maxSpirit'
  | 'critChance' | 'critDamage' | 'finalAmp' | 'dodge' | 'finalReduce' | 'accuracy';

export const STAT_IDS: readonly StatId[] = ['damage', 'moveSpeed', 'maxHp', 'magnet', 'cooldown', 'regen', 'resist', 'recovery', 'spirit', 'maxSpirit', 'critChance', 'critDamage', 'finalAmp', 'dodge', 'finalReduce', 'accuracy'];

/** Giá trị khi chưa có nguồn nào. Gốc 1 là hệ số nhân, gốc 0 là phần trăm cộng thêm. */
export const STAT_BASE: Readonly<Record<StatId, number>> = {
  damage: 1, moveSpeed: 1, maxHp: 1, magnet: 1, cooldown: 1, regen: 1, resist: 0, recovery: 0, spirit: 1, maxSpirit: 1,
  critChance: 0, critDamage: 1.5, finalAmp: 0, dodge: 0, finalReduce: 0, accuracy: 0,
};

/** Không vượt quá mức này, dù cộng bao nhiêu nguồn. */
export const STAT_CAPS: Readonly<Partial<Record<StatId, number>>> = {
  resist: 0.6, recovery: 1, critChance: 0.5, critDamage: 3, finalAmp: 0.3, dodge: 0.35, finalReduce: 0.5,
};

/** Không xuống dưới mức này. Hồi chiêu còn ít nhất 40% thời gian gốc dù cộng bao nhiêu nguồn. */
export const STAT_FLOORS: Readonly<Partial<Record<StatId, number>>> = { cooldown: 0.4 };

export type StatGroupId = 'attack' | 'defence' | 'utility';

/** Các nhóm ở trang Chỉ số của bảng Nhân vật, và nhóm đứng bên nào của nhân vật. Mỗi chỉ số thuộc đúng một nhóm. */
export const STAT_GROUPS: readonly { id: StatGroupId; side: 'left' | 'right'; stats: readonly StatId[] }[] = [
  { id: 'attack', side: 'left', stats: ['damage', 'critChance', 'critDamage', 'finalAmp', 'accuracy', 'cooldown'] },
  { id: 'defence', side: 'right', stats: ['maxHp', 'regen', 'maxSpirit', 'spirit', 'dodge', 'finalReduce', 'resist', 'recovery'] },
  { id: 'utility', side: 'right', stats: ['moveSpeed', 'magnet'] },
];

/**
 * Một dòng thay đổi chỉ số. Mọi `add` của mọi nguồn được cộng trước, rồi mới nhân lần lượt các `multiply`:
 * `(gốc + tổng add) * tích multiply`. Số âm ở `add` là giảm.
 */
export interface StatModifier {
  stat: StatId;
  add?: number;
  multiply?: number;
}

/** Thứ đã cho một dòng chỉ số: tu vi, Thẻ Nghịch Thiên, thẻ Cơ Duyên, mưa của Hoán Vũ, cảnh giới (`cultivation`) Trúc Cơ (`foundation`) hoặc nội tại skin (`skin`), Tế đàn (`altar`), trang bị đang mặc (`gear`), thân thể Thể Tu (`body`), Cực Cảnh (`extreme`), đan uống trong trận (`elixir`). */
export type StatOrigin = PassiveId | PactId | BoonId | 'rain' | 'cultivation' | 'foundation' | 'skin' | 'altar' | 'gear' | 'body' | 'extreme' | 'elixir' | 'anomaly';

/** Một dòng đang có hiệu lực, kèm nơi nó đến, để bảng chỉ số giải thích được từng con số. */
export interface ActiveModifier extends StatModifier {
  from: StatOrigin;
}
