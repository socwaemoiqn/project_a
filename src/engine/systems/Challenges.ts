/**
 * @file Luật của thử thách: thử thách nào đã đạt (suy từ ô lưu, hoặc từ trận vừa thắng) và giao dịch trao thưởng đúng một lần.
 * `RunFlow` gọi `claimChallenges` lúc mở ô lưu, cuối trận và sau đột phá. Dữ liệu ở src/data/challenges.ts; tiền đi qua `SaveStore.transact`.
 */
import type { AnomalyId } from '../../data/anomalies';
import { CHALLENGE_FIRST_STAGE, CHALLENGE_IDS, CHALLENGES, type ChallengeId, type TallyId } from '../../data/challenges';
import { isVuongBody } from './BodyTree';
import { LAST_STEP } from './Cultivation';
import { equippedItems, setTiers } from './Gear';
import { PILL_IDS } from '../../data/alchemy';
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
  kills: number;
  /** Số giây từ lúc boss ra tới lúc hạ, null nếu ải không có boss. */
  bossSeconds: number | null;
  pacts: number;
  anomaly: AnomalyId | null;
  hasFiveElements: boolean;
  /** Số viên đan đã uống trong trận. */
  pills: number;
}

/** Các ải thật, theo thứ tự truyện. */
export const CHALLENGE_STAGES: readonly StageId[] = STAGE_IDS.filter((id) => !STAGES[id].isPractice);

/** Các ải Chương 1: thử thách tính cả chương ("3 sao cả chương", "Hiểm mọi ải") chỉ đòi các ải này. */
export const CHAPTER_ONE_STAGES: readonly StageId[] = CHALLENGE_STAGES.filter((id) => STAGES[id].region === 'chapter_1');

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
      return run !== null && CHALLENGE_STAGES.indexOf(run.stage) >= CHALLENGE_STAGES.indexOf(CHALLENGE_FIRST_STAGE)
        && run[goal.limit] <= goal.max && (!goal.hasBoss || run.bossSeconds !== null) && (!goal.stage || run.stage === goal.stage);
    case 'kills':
      return run !== null && run.kills >= goal.min;
    case 'bossTime':
      return run !== null && run.bossSeconds !== null && goal.stages.includes(run.stage) && run.bossSeconds <= goal.max;
    case 'pacts':
      return run !== null && run.pacts >= goal.min;
    case 'anomaly':
      return run !== null && run.anomaly === goal.id;
    case 'fiveElements':
      return run !== null && run.hasFiveElements;
    case 'pills':
      return run !== null && run.pills >= goal.min;
    case 'noPills':
      return run !== null && run.pills === 0 && STAGES[run.stage].region === goal.region;
    case 'recipes':
      return PILL_IDS.every((pill) => save.recipes.includes(pill));
    case 'enhance':
      return (goal.pieces === 1 ? save.gear.items : equippedItems(save.gear)).filter(({ level }) => level >= goal.level).length >= goal.pieces;
    case 'crystal':
      return save.crystals.some((realm) => realm.some((count, index) => count > 0 && index + 1 >= goal.level));
    case 'cultivation':
      return save.cultivation >= LAST_STEP;
    case 'vuongBody':
      return isVuongBody(save.bodyNodes);
    case 'gearSet':
      return Object.values(setTiers(save.gear)).some((pieces) => pieces >= goal.pieces);
    case 'gearGrade':
      return save.gear.items.some(({ grade }) => grade === goal.grade);
    case 'tally':
      return save.tally[goal.stat] >= goal.min;
    case 'allTier':
      return CHAPTER_ONE_STAGES.every((stage) => isClearedPerilous(save, stage));
    case 'tier': {
      if (run && run.tier === goal.tier && (!goal.stage || run.stage === goal.stage)) return true;
      return (goal.stage ? [goal.stage] : CHALLENGE_STAGES).some((stage) => wonCleanly(save, goal.tier, stage));
    }
    case 'stars':
      return CHAPTER_ONE_STAGES.every((stage) => (save.stars[stage] ?? 0) >= goal.stars);
    case 'tamMa':
      return save.tamMa !== null && (tamMaMaxHits(save.tamMa) ?? Infinity) <= goal.maxHits;
    case 'foundation':
      return goal.grade ? save.foundation === goal.grade : save.foundation !== null;
  }
}

/** Đã thắng sạch ải này ở bậc Hiểm. Trận dùng châu chỉ được một sao, nên hai sao trở lên cũng là thắng sạch. */
export const isClearedPerilous = (save: Readonly<SaveData>, stage: StageId): boolean =>
  save.cleanPerilous.includes(stage) || (save.tierStars.perilous[stage] ?? 0) >= 2;

/** Cộng vào bộ đếm cộng dồn của ô lưu; `clean` là ải vừa thắng sạch ở bậc Hiểm. */
export const tallyDeal = (add: Partial<Record<TallyId, number>>, clean?: StageId): Deal => ({
  check: () => true,
  apply: (draft) => {
    const next = { ...draft.tally };
    for (const key of Object.keys(next) as TallyId[]) next[key] += add[key] ?? 0;
    draft.tally = next;
    if (clean && !draft.cleanPerilous.includes(clean)) draft.cleanPerilous = [...draft.cleanPerilous, clean];
  },
});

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
