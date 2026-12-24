/**
 * @file Phần ruột của một thẻ nâng cấp: hình, tên, cấp, mô tả và các chỉ số thay đổi.
 * Dùng chung cho `LevelUpModal` và `ChestModal`. Khung thẻ là `.levelup-card` trong global.css.
 */
import type { Strings, SkillStat } from '../data/locale';
import { SKILLS } from '../data/skills';
import { PACTS, PASSIVES, type UpgradeChoice } from '../data/upgrades';
import { UpgradeIcon } from './upgradeIcons';

/** Một chỉ số trên thẻ. `from` chỉ có khi đang nâng cấp thứ đã có. */
interface StatLine {
  label: string;
  from?: string;
  to: string;
  /** Chỉ có ở Thẻ Nghịch Thiên, để tô phần được và phần mất khác màu. */
  tone?: 'gain' | 'loss';
}

export const isUltimateChoice = (choice: UpgradeChoice): boolean =>
  choice.kind === 'skill' && choice.level > SKILLS[choice.id].levels.length;

export function UpgradeCardBody({ choice, strings }: { choice: UpgradeChoice; strings: Strings }) {
  const isUltimate = isUltimateChoice(choice);
  const { name, text } = isUltimate && choice.kind === 'skill' ? strings.ultimates[choice.id] : strings.upgrades[choice.id];
  return (
    <>
      <UpgradeIcon id={choice.id} />
      <strong>{name}</strong>
      <em>{choice.kind === 'pact' ? strings.pact : isUltimate ? strings.ultimate : choice.level === 1 ? strings.newUpgrade : `${strings.level} ${choice.level - 1} → ${choice.level}`}</em>
      <span>{text}</span>
      <ul>
        {describe(choice, strings).map(({ label, from, to, tone }) => (
          <li key={label} data-tone={tone}>{label} <b>{from !== undefined && <i>{from} → </i>}{to}</b></li>
        ))}
      </ul>
    </>
  );
}

/** Các dòng chỉ số thay đổi, đọc thẳng từ dữ liệu nên luôn khớp với game. */
function describe(choice: UpgradeChoice, strings: Strings): StatLine[] {
  if (choice.kind === 'pact') {
    const lines = PACTS[choice.id].map(({ stat, multiply }): StatLine => {
      const percent = Math.round((multiply - 1) * 100);
      // Thời gian hồi thì càng ngắn càng tốt.
      const isGain = stat === 'cooldown' ? percent < 0 : percent > 0;
      return { label: strings.passiveStats[stat], to: `${percent > 0 ? '+' : ''}${percent}%`, tone: isGain ? 'gain' : 'loss' };
    });
    return [...lines, { label: strings.tribulation, to: '+1', tone: 'loss' }];
  }
  if (choice.kind === 'passive') {
    // Các cấp cộng dồn, nên ghi tổng ở cấp cũ và cấp mới.
    const total = (level: number): string => {
      const percent = Math.round(PASSIVES[choice.id].perLevel * level * 100);
      return `${percent > 0 ? '+' : ''}${percent}%`;
    };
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
