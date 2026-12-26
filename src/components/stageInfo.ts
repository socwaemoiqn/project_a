/**
 * @file Suy ra thông tin của một map từ dữ liệu có sẵn: các loại quái, độ khó đề xuất, phần thưởng, đã thắng chưa và ải kế tiếp.
 * Map mới không phải khai báo gì thêm ở đây. `StageDialog` và bảng thắng trong `MenuScreens` dùng.
 */
import { CHAMPIONS, type ChampionId } from '../data/champions';
import type { BossId, EnemyId, MinionId } from '../data/enemies';
import type { Strings } from '../data/locale';
import { stagesIn } from '../data/regions';
import { STAGE_IDS, STAGES, type StageId } from '../data/stages';
import { SKILL_UNLOCKS, STAGE_UNLOCKS, type CollectibleId, type MilestoneId } from '../data/unlocks';
import type { SaveData } from '../engine/core/SaveStore';

/** Ải kế trong cùng chương, để chơi tiếp sau khi thắng. Null khi đây là ải cuối hoặc ải kế còn khoá. */
export function nextStage(stage: StageId, open: readonly StageId[]): StageId | null {
  const stages = stagesIn(STAGES[stage].region);
  const next = stages[stages.indexOf(stage) + 1];
  return next && open.includes(next) ? next : null;
}

/** Số giây của lần thắng nhanh nhất bằng bất kỳ nhân vật nào. Null là chưa có. */
export function fastestWin(stage: StageId, save: SaveData | null): number | null {
  const times = Object.values(save?.records[stage] ?? {}).flatMap(({ fastestWin: time }) => (time === null ? [] : [time]));
  return times.length > 0 ? Math.min(...times) : null;
}

export const MAX_DIFFICULTY = 5;

/** Độ khó đề xuất, 1 tới `MAX_DIFFICULTY`: quái mạnh, đông và boss trâu thì cao. */
export function rateStage(stage: StageId): number {
  const { power, budget, bossHp } = STAGES[stage];
  return Math.min(MAX_DIFFICULTY, Math.max(1, Math.round(power * budget * bossHp * 2)));
}

export interface Foe {
  key: string;
  kind: 'minion' | 'champion' | 'boss';
  /** Loại quái cho mượn hình khi `key` không có hình riêng. */
  portrait: EnemyId;
  name: string;
  text: string;
}

/** Mọi thứ phải đánh trong map: quái thường, tinh anh theo thứ tự ra, rồi boss. */
export function listFoes(stage: StageId, strings: Strings): Foe[] {
  const { enemies, champions, boss } = STAGES[stage];
  const minion = (id: MinionId): Foe => ({ key: id, kind: 'minion', portrait: id, ...strings.minions[id] });
  const champion = (id: ChampionId): Foe => ({
    key: id, kind: 'champion', portrait: CHAMPIONS[id].base, name: strings.champions[id], text: strings.championTexts[id],
  });
  const chief = (id: BossId): Foe => ({ key: id, kind: 'boss', portrait: id, name: strings.bosses[id].name, text: strings.bosses[id].text });
  return [...enemies.map(minion), ...[...new Set(champions.map(({ id }) => id))].map(champion), chief(boss)];
}

/** Thứ mở được ở một mốc của map. */
export interface Reward {
  milestone: MilestoneId;
  skills: readonly CollectibleId[];
  stages: readonly StageId[];
}

/** Kỹ năng và map mở được nhờ thắng map này, hoặc nhờ hạ tinh anh của nó. */
export function listRewards(stage: StageId): Reward[] {
  const milestones: MilestoneId[] = [`stage:${stage}`, ...STAGES[stage].champions.map(({ id }) => `champion:${id}` as const)];
  return [...new Set(milestones)]
    .map((milestone) => ({
      milestone,
      skills: (Object.keys(SKILL_UNLOCKS) as CollectibleId[]).filter((id) => SKILL_UNLOCKS[id] === milestone),
      stages: STAGE_IDS.filter((id) => STAGE_UNLOCKS[id] === milestone),
    }))
    .filter(({ skills, stages }) => skills.length + stages.length > 0);
}

/** Đã thắng bằng bất kỳ nhân vật nào. */
export const hasWon = (stage: StageId, save: SaveData | null): boolean =>
  Object.values(save?.records[stage] ?? {}).some(({ wins }) => wins > 0) || (save?.milestones.includes(`stage:${stage}`) ?? false);
