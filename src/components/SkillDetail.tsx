/**
 * @file Ô kỹ năng và khung chi tiết của bảng Tab: mô tả, số liệu thật, bảng từng cấp, hệ và điều kiện lên tối thượng.
 * `BattleLoadout` (trang Trận này) và `SkillCodex` (trang Tất cả kỹ năng) dùng chung. Dáng ở `.stats-tile`, `.stats-levels` trong global.css và `.skill-inspector` của bảng chọn kỹ năng.
 */
import type { ReactNode } from 'react';
import { CHARACTER_PRESETS, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { qTitle } from '../data/skinSkills';
import { SKILLS, type SkillId, type SpecialSkillId } from '../data/skills';
import type { EngineEvents } from '../engine/core/EventBus';
import { ActionIcon, qIcon } from './actionIcons';
import { ElementBadge, ElementCounters, ElementEffect, ElementReaction, ElementResist } from './ElementBadge';
import { Numbers, round } from './SkillInfo';
import { Highlighted, Synergy } from './SkillInspector';
import { SPECIAL_NUMBERS, describeSpecial, levelNote } from './specialInfo';
import { UpgradeIcon } from './upgradeIcons';

type Values = EngineEvents['progress:change']['stats']['values'];

interface TileProps {
  /** Mã của ô, để biết ô nào đang được xem. */
  pick: string;
  selected: string;
  onSelect: (pick: string) => void;
  icon: ReactNode;
  name: string;
  tag?: ReactNode;
  kind?: 'ultimate' | 'pact' | 'boon';
  isDim?: boolean;
}

/** Một ô bấm được: hình, tên và dòng nhỏ. Focus bằng bàn phím cũng mở chi tiết. */
export function Tile({ pick, selected, onSelect, icon, name, tag, kind, isDim }: TileProps) {
  return (
    <button
      type="button" className="stats-tile" data-pick={pick} data-kind={kind} data-locked={isDim || undefined}
      aria-pressed={pick === selected} onClick={() => onSelect(pick)} onFocus={() => onSelect(pick)}
    >
      {icon}
      <strong>{name}</strong>
      {tag && <small>{tag}</small>}
    </button>
  );
}

/** Khung bên phải: hình lớn, tên, dòng phụ rồi nội dung. */
export function Detail({ icon, name, note, children }: { icon: ReactNode; name: string; note?: ReactNode; children: ReactNode }) {
  return (
    <aside className="skill-inspector stats-detail" aria-live="polite">
      <div key={name} className="skill-inspector-body">
        <header>
          <span className="skill-inspector-icon">{icon}</span>
          <div>
            <h2>{name}</h2>
            {note && <small>{note}</small>}
          </div>
        </header>
        {children}
      </div>
    </aside>
  );
}

interface SpecialDetailProps {
  id: SpecialSkillId;
  preset: PresetId;
  values: Values;
  strings: Strings;
  /** Ngũ hành đã đủ thì chiêu Q đổi tên. */
  isFive?: boolean;
  note?: string;
}

export function SpecialDetail({ id, preset, values, strings, isFive = false, note }: SpecialDetailProps) {
  const isQ = id === 'slam';
  const name = strings[isQ ? qTitle(preset, isFive) : id];
  const { damage, cooldown }: { damage?: number; cooldown: number } = isQ ? CHARACTER_PRESETS[preset].weapon.slam : SPECIAL_NUMBERS[id];
  const level = levelNote(id, strings);
  return (
    <Detail icon={<ActionIcon id={isQ ? qIcon(preset, isFive) : id} />} name={name} note={note}>
      <p className="skill-pills">
        <ElementBadge source={id} strings={strings} />
        <span><Numbers damage={damage} cooldown={cooldown} values={values} strings={strings} /></span>
      </p>
      <p><Highlighted text={describeSpecial(id, strings, preset)} /></p>
      {level && <p><Highlighted text={level} /></p>}
      <ElementEffect source={id} strings={strings} />
      <ElementReaction source={id} strings={strings} />
      <ElementResist source={id} strings={strings} />
      <ElementCounters source={id} strings={strings} />
    </Detail>
  );
}

interface SkillDetailProps {
  id: SkillId;
  /** Cấp đang có trong ván, 0 là chưa học. */
  level: number;
  /** Kỹ năng khác trong bộ cần cùng tu vi để lên tối thượng. */
  partners: readonly SkillId[];
  /** Đã có đủ cấp tu vi đi kèm để lên tối thượng. */
  isPartnerReady: boolean;
  values: Values;
  strings: Strings;
  note?: string;
}

export function SkillDetail({ id, level, partners, isPartnerReady, values, strings, note }: SkillDetailProps) {
  const { levels, ultimate } = SKILLS[id];
  const isUltimate = level > levels.length;
  const { name, text } = (isUltimate ? strings.ultimates : strings.upgrades)[id];
  const state = isUltimate ? strings.ultimate : level > 0 ? `${strings.level} ${level}/${levels.length}` : note;
  return (
    <Detail icon={<UpgradeIcon id={id} isUltimate={isUltimate} />} name={name} note={state}>
      <p className="skill-pills"><ElementBadge source={id} strings={strings} /></p>
      <p><Highlighted text={text} /></p>
      <LevelTable id={id} level={level} values={values} strings={strings} />
      {!isUltimate && <Synergy id={id} partners={partners} strings={strings} />}
      {!isUltimate && isPartnerReady && <p className="stats-ready">{strings.upgrades[ultimate.passive].name}: {strings.partnerOwned}</p>}
      <ElementEffect source={id} strings={strings} />
      <ElementReaction source={id} strings={strings} />
      <ElementResist source={id} strings={strings} />
      <ElementCounters source={id} strings={strings} />
    </Detail>
  );
}

const COLUMNS = ['damage', 'cooldown', 'count', 'radius', 'pierce', 'chain', 'echoes', 'rings', 'burn', 'width', 'collapse'] as const;

/** Số liệu từng cấp và dạng tối thượng. Sát thương và hồi chiêu đã nhân chỉ số đang có; dòng đang ở và cấp kế được đánh dấu. */
function LevelTable({ id, level, values, strings }: { id: SkillId; level: number; values: Values; strings: Strings }) {
  const { levels, ultimate } = SKILLS[id];
  const rows = [...levels, ultimate.stats] as readonly object[] as readonly Partial<Record<(typeof COLUMNS)[number], number>>[];
  const columns = COLUMNS.filter((column) => rows.some((row) => row[column] !== undefined));
  const show = (column: (typeof COLUMNS)[number], value: number | undefined): string => {
    if (value === undefined) return '–';
    const factor = column === 'damage' || column === 'burn' ? values.damage : column === 'cooldown' ? values.cooldown : 1;
    return String(round(value * factor, column === 'cooldown' || column === 'radius' || column === 'width' || column === 'collapse' ? 2 : 1));
  };
  return (
    <table className="stats-levels">
      <thead>
        <tr><th>{strings.skillColumns.level}</th>{columns.map((column) => <th key={column}>{strings.skillColumns[column]}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr
            key={index} data-ultimate={index === levels.length || undefined}
            data-now={index + 1 === level || undefined} data-next={(level > 0 && index === level) || undefined}
            title={level > 0 && index === level ? strings.statsNext : undefined}
          >
            <th>{index === levels.length ? '★' : index + 1}</th>
            {columns.map((column) => <td key={column}>{show(column, row[column])}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
