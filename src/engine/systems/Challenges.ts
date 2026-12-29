/**
 * @file Luật của thử thách: thử thách nào đã đạt (suy từ ô lưu, hoặc từ trận vừa thắng) và giao dịch trao thưởng đúng một lần.
 * `RunFlow` gọi `claimChallenges` lúc mở ô lưu, cuối trận và sau đột phá. Dữ liệu ở src/data/challenges.ts; tiền đi qua `SaveStore.transact`.
 */
import { CHALLENGE_FIRST_STAGE, CHALLENGE_IDS, CHALLENGES, type ChallengeId } from '../../data/challenges';
import { STAGE_IDS, STAGES, type StageId } from '../../data/stages';
import { tamMaMaxHits } from '../../data/tamMa';
import type { StageTier } from '../../data/tiers';
import type { Deal } from '../core/deal';
import type { SaveData, SaveStore } from '../core/SaveStore';

/** Trận vừa thắng và được tính (không Debug, Luyện tập, Phòng thử, Tâm ma). Trận dùng Thiên Nghịch Châu thì không đưa vào đây. */
export interface ChallengeRun {
  stage: StageId;
  tier: StageTier;
  dashes: number;
  /** Số đòn trúng người, không tính đỡ được và độc ngấm. */
  hits: number;
  /** Số kỹ năng thường mang vào trận. */
  skills: number;
}

/** Các ải thật, theo thứ tự truyện. */
export const CHALLENGE_STAGES: readonly StageId[] = STAGE_IDS.filter((id) => !STAGES[id].isPractice);

/**
 * Đã thắng bậc này của ải mà không dùng châu, chỉ dựa vào ô lưu. Trận dùng châu được một sao, nên từ hai sao là chắc chắn;
 * ải chấm sao theo máu (`starHp`) không phân biệt được, chỉ tính lúc vừa thắng.
 */
const wonCleanly = (save: Readonly<SaveData>, tier: 'hard' | 'perilous', stage: StageId): boolean =>
  !STAGES[stage].starHp && (save.tierStars[tier][stage] ?? 0) >= 2;

function isMet(id: ChallengeId, save: Readonly<SaveData>, run: ChallengeRun | null): boolean {
  const { goal } = CHALLENGES[id];
  switch (goal.kind) {
    case 'run':
      return run !== null && CHALLENGE_STAGES.indexOf(run.stage) >= CHALLENGE_STAGES.indexOf(CHALLENGE_FIRST_STAGE) && run[goal.limit] <= goal.max;
    case 'tier': {
      if (run && run.tier === goal.tier && (!goal.stage || run.stage === goal.stage)) return true;
      return (goal.stage ? [goal.stage] : CHALLENGE_STAGES).some((stage) => wonCleanly(save, goal.tier, stage));
    }
    case 'stars':
      return CHALLENGE_STAGES.every((stage) => (save.stars[stage] ?? 0) >= goal.stars);
    case 'tamMa':
      return save.tamMa !== null && (tamMaMaxHits(save.tamMa) ?? Infinity) <= goal.maxHits;
    case 'foundation':
      return save.foundation !== null;
  }
}

/** Ghi mốc, skin và Linh Thạch trong cùng một lần. Đã có mốc thì giao dịch không thành, nên không bao giờ nhận hai lần. */
function claimDeal(id: ChallengeId, isUnseen: boolean): Deal {
  const milestone = `challenge:${id}` as const;
  const { stones, skin } = CHALLENGES[id].reward;
  return {
    gain: { stones },
    check: (save) => !save.milestones.includes(milestone),
    apply: (draft) => {
      draft.milestones = [...draft.milestones, milestone];
      if (skin && !draft.skins.includes(skin)) draft.skins = [...draft.skins, skin];
      if (isUnseen) draft.unseenChallenges = [...draft.unseenChallenges, id];
    },
  };
}

/**
 * Trao mọi thử thách vừa đủ điều kiện. Ô trống thì không làm gì. Trả về những thử thách vừa trao.
 * @param isUnseen không có bảng nào báo lúc này, nên ghi lại để báo ở thôn
 */
export function claimChallenges(saves: SaveStore, slot: number, run: ChallengeRun | null = null, isUnseen = false): ChallengeId[] {
  const save = saves.loadSlot(slot);
  if (!save) return [];
  return CHALLENGE_IDS.filter((id) => !save.milestones.includes(`challenge:${id}`) && isMet(id, save, run) && saves.transact(slot, claimDeal(id, isUnseen)).isDone);
}
