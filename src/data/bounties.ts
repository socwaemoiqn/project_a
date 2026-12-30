/**
 * @file Bảng treo thưởng ở Phường thị (`BOUNTIES`): ba việc săn lặp lại được, đếm ở các ải Chương 2, đủ số thì về bảng lĩnh Linh Thạch.
 * `RunFlow` cộng tiến độ lúc chốt ván và trả thưởng, `BountyDialog` hiện bảng. Số chưa đo cân bằng.
 */
export const BOUNTY_IDS = ['hunt', 'champions', 'victory'] as const;
export type BountyId = (typeof BOUNTY_IDS)[number];
export type BountyProgress = Record<BountyId, number>;

/** `goal`: cần bao nhiêu (yêu ma, tinh anh, trận thắng). `stones`: Linh Thạch mỗi lần lĩnh. */
export const BOUNTIES: Readonly<Record<BountyId, { goal: number; stones: number }>> = {
  hunt: { goal: 800, stones: 6000 },
  champions: { goal: 6, stones: 8000 },
  victory: { goal: 3, stones: 12000 },
};

/** Vùng mà việc săn được đếm. */
export const BOUNTY_REGION = 'chapter_2';
