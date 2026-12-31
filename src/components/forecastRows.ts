/**
 * @file Tính các dòng cho bảng xem trước của thẻ: chỉ số nào đổi, giá trị hiện tại và sau khi nhận.
 * Dùng cho thẻ lên cấp, thẻ rương và thẻ Cơ Duyên; `CardForecast.tsx` vẽ bảng. Chỉ số của người chơi tính bằng `totalStats`, cùng phép tính với game.
 */
import { BOONS, type BoonId } from '../data/boons';
import { DASH, type CharacterPreset } from '../data/characterConfig';
import type { SkillStat, Strings } from '../data/locale';
import { SKILLS } from '../data/skills';
import { STAT_CAPS, STAT_FLOORS, type ActiveModifier, type StatId } from '../data/stats';
import { PACT_NO_HEAL, PACT_REVIVE, PACTS, PASSIVES, type UpgradeChoice } from '../data/upgrades';
import { boonModifiers } from '../engine/systems/boonModifiers';
import { totalStats } from '../engine/systems/statTotals';
import { round } from './SkillInfo';
import { formatStat } from './StatsDialog';
import { formatChange, formatStatChange, isGain } from './UpgradeCardBody';

export interface ForecastRow {
  label: string;
  from: string;
  to: string;
  /** Phần chênh, ghi nhỏ cạnh giá trị mới. */
  delta?: string;
  tone?: 'gain' | 'loss';
  note?: string;
}

const signed = (value: number): string => `${value > 0 ? '+' : ''}${round(value, 2)}`;

/** Máu và tốc chạy ghi theo số thật, hồi máu theo số máu mỗi giây, còn lại theo phần trăm. */
function formatDelta(stat: StatId, from: number, to: number, character: CharacterPreset): string {
  if (stat === 'maxHp') return signed(Math.round(character.maxHp * to) - Math.round(character.maxHp * from));
  if (stat === 'moveSpeed') return signed(round(character.moveSpeed * to, 2) - round(character.moveSpeed * from, 2));
  return stat === 'regen' ? formatStatChange(stat, to - from) : formatChange(to - from);
}

/** @returns một dòng cho mỗi chỉ số trong `stats`, so hai bộ dòng cộng nhân */
function statRows(
  stats: readonly StatId[], before: readonly ActiveModifier[], after: readonly ActiveModifier[],
  character: CharacterPreset, strings: Strings,
): ForecastRow[] {
  const now = totalStats(before);
  const next = totalStats(after);
  return [...new Set(stats)].map((stat) => {
    const from = formatStat(stat, now[stat], character);
    const to = formatStat(stat, next[stat], character);
    const isCapped = next[stat] === STAT_CAPS[stat] || next[stat] === STAT_FLOORS[stat];
    const tone = from === to ? undefined : isGain(stat, next[stat] - now[stat]) ? 'gain' : 'loss';
    return {
      label: strings.passiveStats[stat], from, to, tone,
      delta: from === to ? undefined : formatDelta(stat, now[stat], next[stat], character),
      note: isCapped ? strings.forecast.capped : undefined,
    };
  });
}

/** Bộ dòng cộng nhân sau khi nhận một thẻ. Kỹ năng không đổi chỉ số của người chơi. */
export function modifiersAfter(modifiers: readonly ActiveModifier[], choice: UpgradeChoice): readonly ActiveModifier[] {
  if (choice.kind === 'passive') {
    const { stat, perLevel } = PASSIVES[choice.id];
    return [...modifiers.filter(({ from }) => from !== choice.id), { stat, add: perLevel * choice.level, from: choice.id }];
  }
  if (choice.kind === 'pact') return [...modifiers, ...PACTS[choice.id].map((line) => ({ ...line, from: choice.id }))];
  return modifiers;
}

/** Sát thương và hồi chiêu nhân chỉ số của người chơi, như `Numbers` ở ô kỹ năng. */
function skillRows(choice: Extract<UpgradeChoice, { kind: 'skill' }>, modifiers: readonly ActiveModifier[], strings: Strings): ForecastRow[] {
  const values = totalStats(modifiers);
  const { levels: normal, ultimate } = SKILLS[choice.id];
  const levels: readonly Partial<Record<SkillStat, number>>[] = [...normal, ultimate.stats];
  const next = levels[choice.level - 1];
  const previous = levels[choice.level - 2];
  return (Object.keys(next) as SkillStat[])
    .filter((stat) => stat in strings.skillStats)
    .filter((stat) => !previous || previous[stat] !== next[stat])
    .map((stat) => {
      const scale = stat === 'damage' ? values.damage : stat === 'cooldown' ? values.cooldown : 1;
      const digits = stat === 'damage' ? 1 : 2;
      const to = round((next[stat] ?? 0) * scale, digits);
      const old = previous?.[stat];
      const from = old === undefined ? undefined : round(old * scale, digits);
      const change = from === undefined ? 0 : to - from;
      return {
        label: strings.skillStats[stat], from: from === undefined ? strings.forecast.none : String(from), to: String(to),
        delta: change === 0 ? undefined : signed(change),
        tone: change === 0 ? undefined : (stat === 'cooldown' ? change < 0 : change > 0) ? 'gain' : 'loss',
      };
    });
}

/**
 * Các dòng của một thẻ lên cấp hoặc thẻ rương.
 * @param modifiers chỉ số trước khi nhận thẻ
 * @param pacts số Thẻ Nghịch Thiên đang có, để ghi bậc Thiên Phạt
 */
export function choiceRows(
  choice: UpgradeChoice, modifiers: readonly ActiveModifier[], character: CharacterPreset, strings: Strings, pacts = 0,
): ForecastRow[] {
  if (choice.kind === 'skill') return skillRows(choice, modifiers, strings);
  const after = modifiersAfter(modifiers, choice);
  if (choice.kind === 'passive') return statRows([PASSIVES[choice.id].stat], modifiers, after, character, strings);
  const rows = statRows(PACTS[choice.id].map(({ stat }) => stat), modifiers, after, character, strings);
  const revive = PACT_REVIVE[choice.id];
  if (revive) rows.push({ label: strings.pactRevive, from: strings.forecast.none, to: strings.pactReviveValue.replace('{hp}', `${Math.round(revive * 100)}%`), tone: 'gain' });
  if (PACT_NO_HEAL.includes(choice.id)) rows.push({ label: strings.pactNoHeal, from: '—', to: strings.pactNoHealValue, tone: 'loss' });
  rows.push({ label: strings.tribulation, from: String(pacts), to: String(pacts + 1), tone: 'loss' });
  return rows;
}

/** Các dòng của một thẻ Cơ Duyên. Rỗng là thẻ chỉ đổi lối chơi, không hiện bảng. */
export function boonRows(id: BoonId, modifiers: readonly ActiveModifier[], character: CharacterPreset, strings: Strings): ForecastRow[] {
  const { effect } = BOONS[id];
  if (effect.kind === 'dashCost') {
    return [{ label: strings.forecast.dashCost, from: String(DASH.cost), to: String(effect.cost), delta: signed(effect.cost - DASH.cost), tone: 'gain' }];
  }
  if (effect.kind === 'lowHpGuard') {
    return [{
      label: strings.forecast.damageTaken.replace('{hp}', `${Math.round(effect.below * 100)}%`), from: '100%',
      to: `${Math.round((1 - effect.reduction) * 100)}%`, delta: formatChange(-effect.reduction), tone: 'gain', note: strings.forecast.active,
    }];
  }
  const added = boonModifiers(id);
  const rows = statRows(added.modifiers.map(({ stat }) => stat), modifiers, [...modifiers, ...added.modifiers], character, strings);
  return added.isConditional ? rows.map((row) => ({ ...row, note: row.note ?? strings.forecast.active })) : rows;
}
