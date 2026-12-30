/**
 * @file Bảng treo thưởng ở Phường thị (`BOUNTIES`): ba việc săn lặp lại được, đếm ở các ải Chương 2, đủ số thì về bảng lĩnh Linh Thạch.
 * `RunFlow` cộng tiến độ lúc chốt ván và trả thưởng, `BountyDialog` hiện bảng. Số chưa đo cân bằng.
 */
import type { StageTier } from './tiers';

export const BOUNTY_IDS = ['hunt', 'champions', 'victory'] as const;
export type BountyId = (typeof BOUNTY_IDS)[number];
export type BountyProgress = Record<BountyId, number>;

/**
 * `goal`, `stones`: số cần và Linh Thạch của lệnh đầu tiên (yêu ma, tinh anh, trận thắng). Mỗi lệnh sau cộng thêm `goalStep`, `stonesStep`.
 */
export const BOUNTIES: Readonly<Record<BountyId, { goal: number; goalStep: number; stones: number; stonesStep: number }>> = {
  hunt: { goal: 2000, goalStep: 1000, stones: 6000, stonesStep: 2400 },
  champions: { goal: 6, goalStep: 3, stones: 8000, stonesStep: 3200 },
  victory: { goal: 3, goalStep: 1, stones: 12000, stonesStep: 4800 },
};

/** Sau chừng này lần lĩnh thì số cần và thưởng thôi tăng. */
export const BOUNTY_MAX_RANK = 10;

/** Từ lần lĩnh thứ mấy thì lệnh chỉ đếm ở bậc độ khó nào trở lên. Xếp từ cao xuống. */
export const BOUNTY_TIERS: readonly { claims: number; tier: StageTier }[] = [{ claims: 6, tier: 'perilous' }, { claims: 3, tier: 'hard' }];

const rankOf = (claims: number): number => Math.min(claims, BOUNTY_MAX_RANK);
/** Số cần của lệnh đang treo, sau `claims` lần đã lĩnh. */
export const bountyGoal = (id: BountyId, claims: number): number => BOUNTIES[id].goal + BOUNTIES[id].goalStep * rankOf(claims);
export const bountyStones = (id: BountyId, claims: number): number => BOUNTIES[id].stones + BOUNTIES[id].stonesStep * rankOf(claims);
/** Bậc thấp nhất được đếm cho lệnh đang treo. */
export const bountyTier = (claims: number): StageTier => BOUNTY_TIERS.find((step) => claims >= step.claims)?.tier ?? 'normal';

/** Vùng mà việc săn được đếm. */
export const BOUNTY_REGION = 'chapter_2';
