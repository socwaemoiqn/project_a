/**
 * @file Cách viết phẩm Trúc Cơ cho người chơi: tên đầy đủ kèm danh hiệu, và danh sách chỉ số của một phẩm.
 * `SeclusionDialog`, `BreakthroughDone` và `CharacterDialog` dùng chung; số liệu ở src/data/foundation.ts.
 */
import { FOUNDATION, FOUNDATION_BASE_SPEED, type FoundationBonus, type FoundationGrade } from '../data/foundation';
import type { Strings } from '../data/locale';

export const STAT_ROWS = ['damage', 'maxHp', 'spirit', 'critChance', 'finalAmp', 'dodge', 'finalReduce', 'moveSpeed', 'cooldown', 'recovery', 'rerolls'] as const satisfies readonly (keyof FoundationBonus)[];

export function formatBonus(grade: FoundationGrade, stat: keyof FoundationBonus): string {
  const value = FOUNDATION[grade].bonus[stat];
  if (value === 0) return '—';
  const sign = value > 0 ? '+' : '−';
  return stat === 'rerolls' ? `${sign}${value}` : `${sign}${Math.round(Math.abs(value) * 100)}%`;
}

export const gradeName = (grade: FoundationGrade, strings: Strings): string => strings.foundation.name.replace('{grade}', strings.duel.grades[grade]);

/** Tên phẩm kèm danh hiệu nếu phẩm đó có. */
export function foundationLabel(grade: FoundationGrade, strings: Strings): string {
  const title = strings.foundation.titles[grade];
  return title ? `${gradeName(grade, strings)} · ${title}` : gradeName(grade, strings);
}

export function FoundationStats({ grade, strings }: { grade: FoundationGrade; strings: Strings }) {
  return (
    <dl className="tribulation-info">
      <div><dt>{strings.foundation.baseSpeed}</dt><dd>{FOUNDATION_BASE_SPEED.from.toLocaleString(strings.numberLocale)} → {FOUNDATION_BASE_SPEED.to.toLocaleString(strings.numberLocale)}</dd></div>
      {STAT_ROWS.filter((stat) => FOUNDATION[grade].bonus[stat] !== 0).map((stat) => (
        <div key={stat}><dt>{strings.foundation.stats[stat]}</dt><dd>{formatBonus(grade, stat)}</dd></div>
      ))}
    </dl>
  );
}
