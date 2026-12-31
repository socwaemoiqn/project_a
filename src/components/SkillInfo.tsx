/**
 * @file Khung mô tả một chiêu, kỹ năng thường hoặc ô thẻ chờ: tên, phím, số liệu thật và tác dụng.
 * `BattleBar` hiện khi rê chuột vào ô, `GameTips` hiện khi ô chiêu vừa mở. `StatsDialog` dùng chung phần số liệu (`Numbers`).
 */
import type { ReactNode } from 'react';
import { CHARACTER_PRESETS, DASH, GUARD, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import type { ElementSource } from '../data/elements';
import { SKILLS, type SkillId, type SpecialSkillId } from '../data/skills';
import { STAT_BASE, type StatId } from '../data/stats';
import type { EngineEvents } from '../engine/core/EventBus';
import { ElementBadge, ElementEffect } from './ElementBadge';
import { qTitle } from '../data/skinSkills';
import { SPECIAL_NUMBERS, describeSpecial, levelNote } from './specialInfo';
import { isGain } from './UpgradeCardBody';

type Progress = EngineEvents['progress:change'];
type Values = Progress['stats']['values'];

export type BarAction = SpecialSkillId | 'dash';

/** Khung chung: dòng tên, dòng số liệu và lời mô tả. Có `source` thì hiện thêm hệ của nó và hiệu ứng hệ để lại. */
export function InfoBody({ name, note, numbers, text, source, strings }: { name: string; note?: string; numbers?: ReactNode; text: string; source?: ElementSource; strings?: Strings }) {
  return (
    <>
      <p className="skill-info-name"><strong>{name}</strong>{note && <span>{note}</span>}</p>
      {numbers && <p className="skill-info-numbers">{numbers}</p>}
      {source && strings && <ElementBadge source={source} strings={strings} />}
      <p>{text}</p>
      {source && strings && <ElementEffect source={source} strings={strings} />}
    </>
  );
}

interface ActionInfoProps {
  action: BarAction;
  preset: PresetId;
  values: Values;
  strings: Strings;
  /** Dòng nhỏ cạnh tên: các phím, hoặc cấp sẽ mở. */
  note: string;
  /** Linh lực tối đa và giá một cú lướt đang có, để ghi giá theo phần trăm. */
  guardMax?: number;
  dashCost?: number;
}

/** Giá theo phần trăm của linh lực tối đa đang có. */
const share = (cost: number, max: number): string => String(Math.round((cost / max) * 100));

/** Giá đỡ đòn, cho cầu linh lực. */
export const describeGuard = (strings: Strings, max: number): string =>
  strings.guardCosts.replace('{hold}', share(GUARD.holdCost, max)).replace('{hit}', share(GUARD.hitCost, max));

export function ActionInfo({ action, preset, values, strings, note, guardMax = GUARD.max, dashCost = DASH.cost }: ActionInfoProps) {
  const name = strings[action === 'slam' ? qTitle(preset, false) : action];
  if (action === 'dash') {
    const cost = strings.dashCosts.replace('{cost}', share(dashCost, guardMax)).replace('{stretch}', share(DASH.stretchCost, guardMax));
    return <InfoBody name={name} note={note} text={`${strings.dashText} ${cost}`} />;
  }
  const numbers = action === 'slam' ? CHARACTER_PRESETS[preset].weapon.slam : SPECIAL_NUMBERS[action];
  return (
    <InfoBody
      name={name}
      source={action}
      strings={strings}
      note={note}
      numbers={<Numbers damage={numbers.damage} cooldown={numbers.cooldown} values={values} strings={strings} />}
      text={[describeSpecial(action, strings, preset), levelNote(action, strings)].filter(Boolean).join(' ')}
    />
  );
}

export function SkillInfo({ id, progress, strings }: { id: SkillId; progress: Progress; strings: Strings }) {
  const { levels, ultimate } = SKILLS[id];
  const level = progress.skills[id];
  const isUltimate = level > levels.length;
  const now: { damage: number; cooldown?: number } | undefined = isUltimate ? ultimate.stats : levels[level - 1];
  const { name, text } = (isUltimate ? strings.ultimates : strings.upgrades)[id];
  return (
    <InfoBody
      name={name}
      source={id}
      strings={strings}
      note={isUltimate ? strings.ultimate : `${strings.level} ${level}/${levels.length}`}
      numbers={now && <Numbers damage={now.damage} cooldown={now.cooldown} values={progress.stats.values} strings={strings} />}
      text={isUltimate ? text : `${text} ${strings.ultimateWith} ${strings.upgrades[ultimate.passive].name}.`}
    />
  );
}

/**
 * Sát thương và thời gian hồi thật, đã nhân chỉ số của người chơi. Kiếm bay quanh người đánh liên tục nên không có hồi; Định
 * Thân Thuật và Hoán Vũ không có lượng sát thương cố định.
 */
export function Numbers({ damage, cooldown, values, strings }: { damage?: number; cooldown?: number; values: Values; strings: Strings }) {
  return (
    <>
      {damage !== undefined && (
        <>{strings.skillStats.damage} <span data-tone={toneOf('damage', values.damage)}><b>{round(damage * values.damage, 1)}</b></span></>
      )}
      {damage !== undefined && cooldown !== undefined && ' · '}
      {cooldown !== undefined && (
        <>{strings.skillStats.cooldown} <span data-tone={toneOf('cooldown', values.cooldown)}><b>{round(cooldown * values.cooldown, 2)}</b></span></>
      )}
    </>
  );
}

/** Tốt hơn gốc thì xanh, tệ hơn thì đỏ, bằng gốc thì giữ màu thường. So có dung sai vì hệ số là số thực. */
export function toneOf(stat: StatId, value: number): 'gain' | 'loss' | undefined {
  const change = value - STAT_BASE[stat];
  if (Math.abs(change) < 0.001) return undefined;
  return isGain(stat, change) ? 'gain' : 'loss';
}

export function round(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}
