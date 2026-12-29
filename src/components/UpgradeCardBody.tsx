/**
 * @file Phần ruột của một thẻ nâng cấp: hình, tên, cấp, hệ, mô tả và các chỉ số thay đổi.
 * Dùng chung cho `LevelUpModal` và `ChestModal`; `StatsDialog` dùng lại cách ghi chỉ số. Khung thẻ là `.levelup-card` trong global.css, bảng lên cấp thêm `.draft-card`.
 */
import type { Strings, SkillStat } from '../data/locale';
import { HP_REGEN } from '../data/characterConfig';
import { SKILLS } from '../data/skills';
import type { StatId } from '../data/stats';
import { PACT_NO_HEAL, PACT_REVIVE, PACTS, PASSIVES, type PactId, type UpgradeChoice } from '../data/upgrades';
import { DraftCrest, highlight } from './DraftParts';
import { ElementBadge, ElementEffect } from './ElementBadge';
import { UpgradeIcon } from './upgradeIcons';

/** Một chỉ số trên thẻ. `from` chỉ có khi đang nâng cấp thứ đã có. */
export interface StatLine {
  label: string;
  from?: string;
  to: string;
  /** Chỉ có ở Thẻ Nghịch Thiên, để tô phần được và phần mất khác màu. */
  tone?: 'gain' | 'loss';
}

export const isUltimateChoice = (choice: UpgradeChoice): boolean =>
  choice.kind === 'skill' && choice.level > SKILLS[choice.id].levels.length;

/** @param isDraft thẻ trong bảng lên cấp: biểu tượng có huy hiệu trận đồ, con số trong mô tả được tô nổi */
export function UpgradeCardBody({ choice, strings, isDraft = false }: { choice: UpgradeChoice; strings: Strings; isDraft?: boolean }) {
  const isUltimate = isUltimateChoice(choice);
  const { name, text } = isUltimate && choice.kind === 'skill' ? strings.ultimates[choice.id] : strings.upgrades[choice.id];
  return (
    <>
      {isDraft ? <DraftCrest><UpgradeIcon id={choice.id} isUltimate={isUltimate} /></DraftCrest> : <UpgradeIcon id={choice.id} isUltimate={isUltimate} />}
      <strong>{name}</strong>
      <em>{choice.kind === 'pact' ? strings.pact : isUltimate ? strings.ultimate : choice.level === 1 ? strings.newUpgrade : `${strings.level} ${choice.level - 1} → ${choice.level}`}</em>
      {choice.kind === 'skill' && <ElementBadge source={choice.id} strings={strings} />}
      <span className={isDraft ? 'draft-text' : undefined}>{isDraft ? highlight(text) : text}</span>
      {choice.kind === 'skill' && <ElementEffect source={choice.id} strings={strings} render={isDraft ? highlight : undefined} />}
      <ul>
        {describe(choice, strings).map(({ label, from, to, tone }) => (
          <li key={label} data-tone={tone}>{label} <b>{from !== undefined && <i>{from} → </i>}{to}</b></li>
        ))}
      </ul>
    </>
  );
}

/** 0.15 thành `+15%`, -0.2 thành `-20%`, 0.005 thành `+0.5%`. */
export const formatChange = (ratio: number): string => {
  const percent = Math.round(ratio * 1000) / 10;
  return `${percent > 0 ? '+' : ''}${percent}%`;
};

/** Thay đổi của một chỉ số. Hồi máu ghi theo số máu mỗi giây, các chỉ số khác ghi phần trăm. */
export const formatStatChange = (stat: StatId, change: number): string =>
  stat === 'regen' ? `${change > 0 ? '+' : ''}${formatRegen(change)}` : formatChange(change);

/** @param ratio hệ số nhân với `HP_REGEN` */
export const formatRegen = (ratio: number): string => `${Math.round(HP_REGEN * ratio * 100) / 100}/s`;

/** Thay đổi này là có lợi. Thời gian hồi thì càng ngắn càng tốt. */
export const isGain = (stat: StatId, change: number): boolean => (stat === 'cooldown' ? change < 0 : change > 0);

/** Phần được và phần mất của một Thẻ Nghịch Thiên. */
export function pactLines(id: PactId, strings: Strings): StatLine[] {
  const lines: StatLine[] = PACTS[id].map(({ stat, add, multiply = 1 }) => {
    const change = add ?? multiply - 1;
    return { label: strings.passiveStats[stat], to: formatStatChange(stat, change), tone: isGain(stat, change) ? 'gain' : 'loss' };
  });
  const revive = PACT_REVIVE[id];
  if (revive) lines.push({ label: strings.pactRevive, to: strings.pactReviveValue.replace('{hp}', `${Math.round(revive * 100)}%`), tone: 'gain' });
  if (PACT_NO_HEAL.includes(id)) lines.push({ label: strings.pactNoHeal, to: strings.pactNoHealValue, tone: 'loss' });
  return lines;
}

/** Các dòng chỉ số thay đổi, đọc thẳng từ dữ liệu nên luôn khớp với game. */
function describe(choice: UpgradeChoice, strings: Strings): StatLine[] {
  if (choice.kind === 'pact') return [...pactLines(choice.id, strings), { label: strings.tribulation, to: '+1', tone: 'loss' }];
  if (choice.kind === 'passive') {
    // Các cấp cộng dồn, nên ghi tổng ở cấp cũ và cấp mới.
    const { stat, perLevel } = PASSIVES[choice.id];
    const total = (level: number): string => formatStatChange(stat, perLevel * level);
    const { level } = choice;
    return [{ label: strings.passiveStats[choice.id], from: level > 1 ? total(level - 1) : undefined, to: total(level) }];
  }
  const { levels: normal, ultimate } = SKILLS[choice.id];
  const levels: readonly Partial<Record<SkillStat, number>>[] = [...normal, ultimate.stats];
  const next = levels[choice.level - 1];
  const previous = levels[choice.level - 2];
  return (Object.keys(next) as SkillStat[])
    // Chỉ số không có nhãn, như góc xoè, thì không cần cho người chơi biết.
    .filter((stat) => stat in strings.skillStats)
    .filter((stat) => !previous || previous[stat] !== next[stat])
    .map((stat) => ({ label: strings.skillStats[stat], from: previous?.[stat]?.toString(), to: String(next[stat]) }));
}
