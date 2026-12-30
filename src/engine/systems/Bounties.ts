/**
 * @file Luật bảng treo thưởng: cộng tiến độ sau một ván và giao dịch lĩnh thưởng. Chỉ có hàm thuần; `RunFlow` đưa vào `SaveStore.transact`, số liệu ở src/data/bounties.ts.
 */
import { BOUNTIES, BOUNTY_IDS, type BountyId, type BountyProgress } from '../../data/bounties';
import type { Deal } from '../core/deal';

/** Cộng phần săn được của một ván, không vượt số cần. */
export const bountyTallyDeal = (gained: BountyProgress): Deal => ({
  apply: (draft) => {
    for (const id of BOUNTY_IDS) draft.bounties[id] = Math.min(BOUNTIES[id].goal, draft.bounties[id] + gained[id]);
  },
});

/** Trả Linh Thạch và đếm lại từ đầu. Chưa đủ số thì giao dịch không thành. */
export const bountyClaimDeal = (id: BountyId): Deal => ({
  gain: { stones: BOUNTIES[id].stones },
  check: (save) => save.bounties[id] >= BOUNTIES[id].goal,
  apply: (draft) => {
    draft.bounties[id] = 0;
    draft.bountyClaims[id]++;
  },
});
