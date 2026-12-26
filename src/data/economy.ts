/**
 * @file Tiền của người chơi, gọi là Linh Thạch: mỗi hạng quái cho bao nhiêu (`STONES`), thắng được thưởng thêm bao nhiêu.
 * `RunFlow` cộng dồn trong ván và ghi một lần lúc kết thúc. Giá tu luyện nằm ở cultivation.ts. Đừng nhầm với Linh Khí, là viên XP trong upgrades.ts.
 */
import type { EnemyRank } from './difficulty';

export const STONES = {
  /** Diệt một con thì được chừng này, theo `rank` của nó. Cộng thẳng, không rơi ra sân. Số nguyên. */
  perKill: { minion: 1, elite: 3, champion: 60, boss: 250 } satisfies Record<EnemyRank, number>,
  /** Thắng thì nhân cả ván với hệ số này. Thua vẫn giữ nguyên số đã nhặt. */
  victory: 1.25,
} as const;
