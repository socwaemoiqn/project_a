/**
 * @file Suy ra thông tin của một map từ dữ liệu có sẵn: các loại quái, phần thưởng, đã thắng chưa và ải kế tiếp.
 * Map mới không phải khai báo gì thêm ở đây. `StageDialog`, `VillageHUD` và bảng thắng trong `MenuScreens` dùng.
 */
import { CHAMPIONS, type ChampionId } from '../data/champions';
import type { DamageElement } from '../data/elements';
import { ENEMIES, type BossId, type EnemyId, type MinionId } from '../data/enemies';
import type { Strings } from '../data/locale';
import { stagesIn } from '../data/regions';
import { STAGE_IDS, STAGES, type StageId } from '../data/stages';
import { ADVISED_TIER } from '../data/power';
import type { StageTier } from '../data/tiers';
import { SKILL_UNLOCKS, STAGE_UNLOCKS, type CollectibleId, type MilestoneId } from '../data/unlocks';
import type { SaveData } from '../engine/core/SaveStore';

/** Lực chiến đề xuất của ải theo bậc, làm tròn 50. Bậc Thường lấy từ số đo; Khó và Hiểm nhân `ADVISED_TIER`. */
export function advisedPower(stage: StageId, tier: StageTier): number | undefined {
  const base = STAGES[stage].advisedPower;
  return base && Math.round((base * ADVISED_TIER[tier]) / 50) * 50;
}

/** Ải kế trong cùng chương, để chơi tiếp sau khi thắng. Null khi đây là ải cuối hoặc ải kế còn khoá. */
export function nextStage(stage: StageId, open: readonly StageId[]): StageId | null {
  const stages = stagesIn(STAGES[stage].region);
  const next = stages[stages.indexOf(stage) + 1];
  return next && open.includes(next) ? next : null;
}

/** Ải nên đánh tiếp trong các ải này: ải chưa thắng đầu tiên, thắng hết thì ải cuối. Có ải thật thì không gợi ý ải Luyện tập. */
export function suggestStage(stages: readonly StageId[], save: SaveData | null): StageId {
  const real = stages.filter((id) => !STAGES[id].isPractice);
  return real.find((id) => !hasWon(id, save)) ?? real.at(-1) ?? stages[0];
}

/** Số giây của lần thắng nhanh nhất bằng bất kỳ nhân vật nào. Null là chưa có. */
export function fastestWin(stage: StageId, save: SaveData | null): number | null {
  const times = Object.values(save?.records[stage] ?? {}).flatMap(({ fastestWin: time }) => (time === null ? [] : [time]));
  return times.length > 0 ? Math.min(...times) : null;
}

/** Bậc cao nhất của `difficulty` trong `STAGES`. */
export const MAX_DIFFICULTY = 5;

export interface Foe {
  key: string;
  kind: 'minion' | 'champion' | 'boss';
  /** Loại quái cho mượn hình khi `key` không có hình riêng. */
  portrait: EnemyId;
  name: string;
  text: string;
  elements: readonly DamageElement[];
}

/** Mọi thứ phải đánh trong map: quái thường, tinh anh theo thứ tự ra, rồi boss (trận ngắn thì là tinh anh cuối). */
export function listFoes(stage: StageId, strings: Strings): Foe[] {
  const { enemies, champions, boss, finale } = STAGES[stage];
  const minion = (id: MinionId): Foe => ({ key: id, kind: 'minion', portrait: id, ...strings.minions[id], elements: ENEMIES[id].elements });
  const champion = (id: ChampionId): Foe => ({
    key: id, kind: 'champion', portrait: CHAMPIONS[id].base, name: strings.champions[id], text: strings.championTexts[id],
    elements: CHAMPIONS[id].enemy.elements,
  });
  const chief = (id: BossId): Foe => ({ key: id, kind: 'boss', portrait: id, name: strings.bosses[id].name, text: strings.bosses[id].text, elements: ENEMIES[id].elements });
  const mid = [...new Set(champions.map(({ id }) => id))].filter((id) => id !== finale).map(champion);
  return [...enemies.map(minion), ...mid, boss ? chief(boss) : champion(finale)];
}

/** Thứ mở được ở một mốc của map. */
export interface Reward {
  milestone: MilestoneId;
  skills: readonly CollectibleId[];
  stages: readonly StageId[];
}

/** Ải đầu tiên theo thứ tự truyện có tinh anh này. Thưởng hạ nó chỉ liệt kê ở đó, để ải sau không kể lại. */
const firstStageOf = (champion: ChampionId): StageId | undefined =>
  STAGE_IDS.find((id) => !STAGES[id].isPractice && (STAGES[id].finale === champion || STAGES[id].champions.some((entry) => entry.id === champion)));

/** Kỹ năng và map mở được nhờ thắng map này, hoặc nhờ hạ tinh anh của nó. Ải chỉ để thử thì không có gì. */
export function listRewards(stage: StageId): Reward[] {
  if (STAGES[stage].isPractice) return [];
  const { champions, finale } = STAGES[stage];
  const ids = [...champions.map(({ id }) => id), ...(finale ? [finale] : [])].filter((id) => firstStageOf(id) === stage);
  const milestones: MilestoneId[] = [`stage:${stage}`, ...ids.map((id) => `champion:${id}` as const)];
  return [...new Set(milestones)]
    .map((milestone) => ({
      milestone,
      skills: (Object.keys(SKILL_UNLOCKS) as CollectibleId[]).filter((id) => SKILL_UNLOCKS[id] === milestone),
      stages: STAGE_IDS.filter((id) => STAGE_UNLOCKS[id] === milestone),
    }))
    .filter(({ skills, stages }) => skills.length + stages.length > 0);
}

/** Tình trạng của một ải với người chơi, quyết định dấu trên đường đi. */
export type StageState = 'locked' | 'new' | 'won' | 'practice';

/** Đã thắng bằng bất kỳ nhân vật nào. */
export const hasWon = (stage: StageId, save: SaveData | null): boolean =>
  Object.values(save?.records[stage] ?? {}).some(({ wins }) => wins > 0) || (save?.milestones.includes(`stage:${stage}`) ?? false);
