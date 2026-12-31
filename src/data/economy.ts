/**
 * @file Tiền của người chơi, gọi là Linh Thạch: mỗi hạng quái cho bao nhiêu (`STONES`), thắng được thưởng thêm bao nhiêu.
 * `RunFlow` cộng dồn trong ván và ghi một lần lúc kết thúc. Giá tu luyện nằm ở cultivation.ts. Đừng nhầm với Linh Khí, là viên XP trong upgrades.ts.
 */
import { STAGES, type StageId } from './stages';
import type { StageTier } from './tiers';
import type { EnemyRank } from './difficulty';

export const STONES = {
  /** Diệt một con thì được chừng này, theo `rank` của nó. Cộng thẳng, không rơi ra sân. Số nguyên. */
  perKill: { minion: 1, elite: 3, champion: 60, boss: 250 } satisfies Record<EnemyRank, number>,
  /** Nhân với toàn bộ Linh Thạch kiếm trong trận (quái, sự kiện) ở mọi ải. Không nhân thưởng thắng lần đầu, treo thưởng và thử thách. */
  gain: 1.2,
  /** Thắng thì nhân cả ván với hệ số này. Thua vẫn giữ nguyên số đã nhặt. */
  victory: 1.25,
} as const;

/** Phần còn lại của Linh Thạch và tỉ lệ rơi trang bị khi đã Trúc Cơ, đã hạ Thanh Mộc Giao Long, mà đánh lại ải Chương 1. */
export const SUPPRESSION: Readonly<Record<StageTier, number>> = { normal: 0.4, hard: 0.6, perilous: 0.8 };

/** 1 là không bị áp chế. Không giảm linh dược, thưởng thắng lần đầu và thưởng thử thách. */
export function suppressionOf(stage: StageId, tier: StageTier, foundation: string | null, milestones: readonly string[]): number {
  const { region, isPractice } = STAGES[stage];
  return !isPractice && region === 'chapter_1' && foundation !== null && milestones.includes('stage:co_dam') ? SUPPRESSION[tier] : 1;
}
