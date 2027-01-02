/**
 * @file Số liệu quái, tinh anh và boss cho mục Ải và yêu ma của Cẩm Nang: máu, sát thương, và hệ nào đánh đau hơn hay yếu đi.
 * Không chép số: hỏi `DifficultySystem` và các file trong src/data/, đúng như lúc vào trận ở bậc đang chọn (chưa tính dị tượng, thẻ và trang bị).
 * Dùng bởi `WikiFoes`.
 */
import { CHAMPIONS, FINALE_BOOST, type ChampionId } from '../../data/champions';
import { WAVE_RULES, type EnemyRank } from '../../data/difficulty';
import { COUNTER_DAMAGE, counterOf, DAMAGE_ELEMENTS, isImmuneTo, isUsedByPlayer, type DamageElement } from '../../data/elements';
import { ENEMIES, UPGRADED_ENEMIES, type BossId, type EnemyDefinition, type MinionId } from '../../data/enemies';
import { STAGES, WEAK_DAMAGE, type StageId } from '../../data/stages';
import { championsOf, minutesOf, type StageTier } from '../../data/tiers';
import { DifficultySystem } from '../../engine/systems/DifficultySystem';
import type { Foe } from '../stageInfo';

export interface FoeNumbers {
  /** Lúc mở màn và lúc cuối màn; con chỉ ra một lúc thì hai số bằng nhau. */
  hp: readonly [number, number];
  contact: readonly [number, number];
  /** Đòn riêng đau nhất, 0 nếu không có đòn nào ghi sát thương. */
  strike: readonly [number, number];
  rank: EnemyRank;
  isFinale: boolean;
  immuneSources: NonNullable<EnemyDefinition['immuneSources']>;
  /** Hệ số nhân sát thương theo hệ, chỉ những hệ khác 1. 0 là miễn nhiễm. */
  matchups: readonly (readonly [DamageElement, number])[];
}

/** Sát thương lớn nhất ghi trong các đòn riêng, gồm cả đòn của các giai đoạn. */
function strongest(...definitions: readonly EnemyDefinition[]): number {
  const specials = definitions.flatMap((definition) => [...(definition.specials ?? []), ...(definition.phases ?? []).flatMap((phase) => phase.specials ?? [])]);
  return Math.max(0, ...specials.map((special) => ('damage' in special ? special.damage : 0)));
}

/** Số liệu từng con của một ải ở một bậc. */
export function foeNumbers(stage: StageId, tier: StageTier): (foe: Foe) => FoeNumbers {
  const data = STAGES[stage];
  const system = new DifficultySystem(data);
  system.setTier(tier);
  const seconds = minutesOf(data, tier) * 60;
  const scaleAt = (progress: number, rank: EnemyRank, wave = 1) => {
    system.restart();
    system.advance(progress * seconds);
    system.beginWave(wave);
    return { ...system.scaleFor(rank) };
  };
  return (foe) => {
    const isFinale = foe.kind === 'champion' && data.finale === foe.key;
    let definition: EnemyDefinition;
    let moves: readonly EnemyDefinition[];
    let times: readonly [number, number];
    let waves: readonly [number, number] = [1, 1];
    if (foe.kind === 'minion') {
      const id = foe.key as MinionId;
      definition = ENEMIES[id];
      // `share` nhỏ hơn 1 thì chỉ một phần số con dùng đòn mới, nên xét cả hai bộ đòn.
      moves = data.hasUpgradedMoves ? ((ENEMIES[id].upgrade?.share ?? 1) < 1 ? [ENEMIES[id], UPGRADED_ENEMIES[id]] : [UPGRADED_ENEMIES[id]]) : [definition];
      times = [0, 1];
      waves = [1, WAVE_RULES.late.fromWave];
    } else if (foe.kind === 'champion') {
      definition = CHAMPIONS[foe.key as ChampionId].enemy;
      moves = [definition];
      const at = championsOf(data, tier).filter(({ id }) => id === foe.key).map((entry) => entry.at);
      times = isFinale || at.length === 0 ? [1, 1] : [at[0], at[at.length - 1]];
    } else {
      definition = ENEMIES[foe.key as BossId];
      moves = [definition];
      times = [1, 1];
    }
    const { rank, elements, immuneSources = [] } = definition;
    const boost = isFinale ? FINALE_BOOST : { hp: 1, damage: 1 };
    const scales = [scaleAt(times[0], rank, waves[0]), scaleAt(times[1], rank, waves[1])] as const;
    const pair = (base: number, key: 'hp' | 'damage'): readonly [number, number] => [
      Math.round(base * scales[0][key] * boost[key]), Math.round(base * scales[1][key] * boost[key]),
    ];
    const matchups = DAMAGE_ELEMENTS.filter(isUsedByPlayer).map((element) => {
      if (isImmuneTo(element, { rank, elements })) return [element, 0] as const;
      const ratio = COUNTER_DAMAGE[counterOf(element, elements)] * (1 - (data.resist?.[element] ?? 0)) * (data.weak?.includes(element) ? WEAK_DAMAGE : 1);
      return [element, ratio] as const;
    }).filter(([, ratio]) => Math.abs(ratio - 1) > 0.001);
    return { hp: pair(definition.maxHp, 'hp'), contact: pair(definition.contactDamage, 'damage'), strike: pair(strongest(...moves), 'damage'), rank, isFinale, immuneSources, matchups };
  };
}
