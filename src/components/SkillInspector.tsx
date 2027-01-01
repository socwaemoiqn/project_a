/**
 * @file Khung chi tiết của bảng chọn bộ kỹ năng: hình lớn, hệ, hồi chiêu, mô tả, hiệu ứng và khắc chế của hệ, công thức tối thượng hoặc cách mở, và nút trang bị.
 * `LoadoutDialog` quyết định đang xem kỹ năng nào và nút làm gì; ở đây chỉ hiển thị. `Synergy` và `Highlighted` dùng chung với bảng Tab (`SkillDetail`). Số liệu lấy thẳng từ file dữ liệu.
 */
import type { Strings } from '../data/locale';
import { SKILLS, type SkillId, type SlottedSpecialId } from '../data/skills';
import { HIDDEN, SKILL_UNLOCKS, type CollectibleId } from '../data/unlocks';
import { ActionIcon } from './actionIcons';
import { ElementBadge, ElementCounters, ElementEffect, ElementReaction, ElementResist } from './ElementBadge';
import { describeMilestone } from './milestoneText';
import { SPECIAL_NUMBERS, describeSpecial, levelNote } from './specialInfo';
import { UpgradeIcon } from './upgradeIcons';

export const isSpecial = (id: CollectibleId): id is SlottedSpecialId => id in SPECIAL_NUMBERS;

export const nameOfSkill = (id: CollectibleId, strings: Strings): string => (isSpecial(id) ? strings[id] : strings.upgrades[id].name);

export const CollectibleIcon = ({ id }: { id: CollectibleId }) => (isSpecial(id) ? <ActionIcon id={id} /> : <UpgradeIcon id={id} />);

/** Việc mà nút ở cuối khung làm. `run` bỏ trống là nút chỉ báo trạng thái, không bấm được. */
export interface InspectorAction {
  label: string;
  run?: () => void;
}

interface SkillInspectorProps {
  id: CollectibleId;
  strings: Strings;
  isLocked: boolean;
  /** Dòng nhỏ dưới tên: chiêu đang ở ô nào. */
  note?: string;
  /** Các kỹ năng khác trong bộ cần cùng tu vi để lên tối thượng. */
  partners: readonly SkillId[];
  action: InspectorAction;
}

export function SkillInspector({ id, strings, isLocked, note, partners, action }: SkillInspectorProps) {
  const milestone = SKILL_UNLOCKS[id];
  const { damage, cooldown }: { damage?: number; cooldown?: number } = isSpecial(id) ? SPECIAL_NUMBERS[id] : SKILLS[id].levels[0];
  return (
    <aside className="skill-inspector" aria-live="polite">
      {/* `key` đổi theo kỹ năng nên nội dung hiện dần lại từ đầu. */}
      <div key={id} className="skill-inspector-body" data-action={isSpecial(id) ? id : undefined}>
        <header>
          <span className="skill-inspector-icon"><CollectibleIcon id={id} /></span>
          <div>
            <h2>{nameOfSkill(id, strings)}</h2>
            {note && <small>{note}</small>}
          </div>
        </header>
        <p className="skill-pills">
          <ElementBadge source={id} strings={strings} />
          {cooldown !== undefined && <span title={strings.skillStats.cooldown}>⏱ <b>{cooldown}s</b></span>}
          {damage !== undefined && <span>{strings.skillStats.damage} <b>{damage}</b></span>}
        </p>
        <p><Highlighted text={isSpecial(id) ? describeSpecial(id, strings) : strings.upgrades[id].text} /></p>
        {isSpecial(id) && levelNote(id, strings) && <p><Highlighted text={levelNote(id, strings)!} /></p>}
        <ElementEffect source={id} strings={strings} />
        <ElementReaction source={id} strings={strings} />
        <ElementResist source={id} strings={strings} />
        <ElementCounters source={id} strings={strings} />
        {!isSpecial(id) && <Synergy id={id} partners={partners} strings={strings} />}
        {isLocked && milestone && milestone !== HIDDEN && <p className="skill-lock">{describeMilestone(milestone, strings)}</p>}
      </div>
      <button type="button" className="skill-equip" aria-disabled={!action.run} onClick={action.run}>{action.label}</button>
    </aside>
  );
}

/** Tu vi nào đưa kỹ năng này lên dạng tối thượng. Sáng lên khi có kỹ năng khác trong bộ dùng chung tu vi đó. */
export function Synergy({ id, partners, strings }: { id: SkillId; partners: readonly SkillId[]; strings: Strings }) {
  const { passive } = SKILLS[id].ultimate;
  const { name, text } = strings.ultimates[id];
  return (
    <div className="skill-synergy" data-shared={partners.length > 0 || undefined}>
      <h3>{strings.ultimate}</h3>
      <p className="skill-formula">
        <span>+ <UpgradeIcon id={passive} /> {strings.upgrades[passive].name}</span> <i aria-hidden="true">➔</i> <strong>{name}</strong>
      </p>
      <p><Highlighted text={text} /></p>
      {partners.length > 0 && <small>{strings.sharedPassive} {partners.map((other) => strings.upgrades[other].name).join(', ')}</small>}
    </div>
  );
}

/** Tô sáng các con số trong câu, ví dụ `3`, `1.5` hoặc `30%`. */
export const Highlighted = ({ text }: { text: string }) => (
  <>{text.split(/(\d+(?:[.,]\d+)?%?)/).map((part, index) => (index % 2 === 1 ? <b key={index}>{part}</b> : part))}</>
);
