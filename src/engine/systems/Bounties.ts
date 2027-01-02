/**
 * @file Luật bảng treo thưởng: cộng tiến độ sau một ván và giao dịch lĩnh thưởng. Chỉ có hàm thuần; `RunFlow` đưa vào `SaveStore.transact`, số liệu ở src/data/bounties.ts.
 */
import { BOUNTY_IDS, bountyGoal, bountyStones, bountyTier, type BountyId, type BountyProgress } from '../../data/bounties';
import { STAGE_TIERS, type StageTier } from '../../data/tiers';
import { MANUALS, type ManualElement } from '../../data/manuals';
import type { Deal } from '../core/deal';

/** Cộng phần săn được của một ván ở bậc `tier`, không vượt số cần. Lệnh đòi bậc cao hơn thì ván này không được đếm. */
export const bountyTallyDeal = (gained: BountyProgress, tier: StageTier): Deal => ({
  apply: (draft) => {
    for (const id of BOUNTY_IDS) {
      const claims = draft.bountyClaims[id];
      if (STAGE_TIERS.indexOf(tier) < STAGE_TIERS.indexOf(bountyTier(claims))) continue;
      draft.bounties[id] = Math.min(bountyGoal(id, claims), draft.bounties[id] + gained[id]);
    }
  },
});

/** Trả Linh Thạch (lệnh săn tinh anh thêm Mảnh công pháp hệ `element`), đếm lại từ đầu và treo lệnh kế. Chưa đủ số thì giao dịch không thành. `claims` là số lần đã lĩnh lúc tạo giao dịch. */
export const bountyClaimDeal = (id: BountyId, claims: number, element?: ManualElement): Deal => ({
  gain: { stones: bountyStones(id, claims) },
  check: (save) => save.bountyClaims[id] === claims && save.bounties[id] >= bountyGoal(id, claims) && (id !== 'champions' || element !== undefined),
  apply: (draft) => {
    draft.bounties[id] = 0;
    draft.bountyClaims[id]++;
    if (id === 'champions' && element) draft.manuals[element] += MANUALS.bounty;
  },
});
