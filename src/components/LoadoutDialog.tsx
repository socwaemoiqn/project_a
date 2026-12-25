/**
 * @file Bảng chọn bộ kỹ năng trước màn: hai chiêu cho phím E và R, và bộ kỹ năng thường mà thẻ lên cấp sẽ bốc trong đó.
 * Mở từ `MenuScreens`. Gửi `cmd:loadout` và `cmd:skills`; `RunFlow` giữ lựa chọn và lưu khi vào ván. Kỹ năng còn khoá thì hiện
 * cách mở, lấy từ unlocks.ts. Danh sách và số ô tự theo dữ liệu trong skills.ts.
 */
import { useState } from 'react';
import type { Strings } from '../data/locale';
import { SKILL_BAG_SIZE, SKILL_IDS, SKILLS, SLOTTED_SPECIAL_IDS, SPECIAL_SLOT_LEVELS, type SkillId, type SlottedSpecialId } from '../data/skills';
import { SKILL_UNLOCKS, type CollectibleId } from '../data/unlocks';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { ActionIcon } from './actionIcons';
import { Dialog } from './Dialog';
import { describeMilestone } from './milestoneText';
import { SPECIAL_NUMBERS, describeSpecial } from './specialInfo';
import { UpgradeIcon } from './upgradeIcons';

interface LoadoutDialogProps {
  bus: EventBus;
  strings: Strings;
  kit: EngineEvents['loadout:change'];
  /** Ô được chọn sẵn lúc mở. */
  initialSlot: 0 | 1;
  onClose: () => void;
}

/** Phím in trên hai ô chiêu tự chọn. */
export const SLOT_LABELS = ['E', 'R'] as const;

export function LoadoutDialog({ bus, strings, kit, initialSlot, onClose }: LoadoutDialogProps) {
  return (
    <Dialog title={strings.loadout} closeLabel={strings.close} onClose={onClose} isWide>
      <div className="loadout-columns">
        <SpecialPicker bus={bus} strings={strings} kit={kit} initialSlot={initialSlot} />
        <SkillPicker bus={bus} strings={strings} kit={kit} />
      </div>
    </Dialog>
  );
}

/** Dòng nói cách mở, chỉ hiện khi kỹ năng còn khoá. */
function LockNote({ id, strings }: { id: CollectibleId; strings: Strings }) {
  const milestone = SKILL_UNLOCKS[id];
  return milestone && <p className="loadout-lock">{describeMilestone(milestone, strings)}</p>;
}

function SpecialPicker({ bus, strings, kit: { loadout, unlocked }, initialSlot }: Omit<LoadoutDialogProps, 'onClose'>) {
  const [slot, setSlot] = useState(initialSlot);

  const equip = (id: SlottedSpecialId): void => {
    const other = loadout[1 - slot];
    // Chiêu đang ở ô kia thì hai ô đổi chỗ, nên không bao giờ trùng nhau.
    const kept = other === id ? loadout[slot] : other;
    bus.emit('cmd:loadout', { loadout: slot === 0 ? [id, kept] : [kept, id] });
  };

  return (
    <section>
      <h2>{strings.statsSpecials}</h2>
      <div className="loadout-slots" role="group" aria-label={strings.loadoutSlots}>
        {loadout.map((id, index) => (
          <button key={index} type="button" aria-pressed={slot === index} onClick={() => setSlot(index === 0 ? 0 : 1)}>
            <kbd>{SLOT_LABELS[index]}</kbd>
            <span data-action={id}><ActionIcon id={id} /></span>
            <span>{strings[id]}<small>{strings.unlocksAt} {SPECIAL_SLOT_LEVELS[index]}</small></span>
          </button>
        ))}
      </div>
      <ul className="loadout-list" aria-label={strings.loadoutHint.replace('{key}', SLOT_LABELS[slot])}>
        {SLOTTED_SPECIAL_IDS.map((id) => {
          const equipped = loadout.indexOf(id);
          const isLocked = !unlocked.includes(id);
          return (
            <li key={id}>
              <button
                type="button"
                data-action={id}
                data-equipped={equipped >= 0 || undefined}
                aria-pressed={equipped === slot}
                aria-disabled={isLocked}
                onClick={() => { if (!isLocked) equip(id); }}
              >
                <ActionIcon id={id} />
                <strong>{strings[id]}{equipped >= 0 && <kbd>{SLOT_LABELS[equipped]}</kbd>}</strong>
                <small>{strings.skillStats.cooldown} {SPECIAL_NUMBERS[id].cooldown}</small>
                <p>{describeSpecial(id, strings)}</p>
                {isLocked && <LockNote id={id} strings={strings} />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SkillPicker({ bus, strings, kit: { skills, unlocked } }: Pick<LoadoutDialogProps, 'bus' | 'strings' | 'kit'>) {
  const isFull = skills.length >= SKILL_BAG_SIZE;
  // Engine luôn xếp kỹ năng khởi đầu của nhân vật ở ô đầu tiên.
  const [starting] = skills;

  const toggle = (id: SkillId): void => {
    bus.emit('cmd:skills', { skills: skills.includes(id) ? skills.filter((other) => other !== id) : [...skills, id] });
  };

  return (
    <section>
      <h2>{strings.skillSlots}<span>{skills.length}/{SKILL_BAG_SIZE}</span></h2>
      <div className="loadout-slots bag-slots" role="group" aria-label={strings.skillSlots}>
        {Array.from({ length: SKILL_BAG_SIZE }, (_, index) => {
          const id = skills[index];
          if (!id) return <span key={index} />;
          return (
            <button key={index} type="button" aria-disabled={id === starting} onClick={() => { if (id !== starting) toggle(id); }}>
              <UpgradeIcon id={id} />
              <span>{strings.upgrades[id].name}{id === starting && <small>{strings.startingSkill}</small>}</span>
            </button>
          );
        })}
      </div>
      <p className="bag-note" aria-live="polite">{isFull ? strings.bagFull : strings.bagHint}</p>
      <ul className="loadout-list bag-list" aria-label={strings.skillSlots}>
        {SKILL_IDS.map((id) => {
          const isChosen = skills.includes(id);
          const isLocked = !unlocked.includes(id);
          const isBlocked = isLocked || id === starting || (isFull && !isChosen);
          const { passive } = SKILLS[id].ultimate;
          return (
            <li key={id}>
              <button
                type="button"
                data-skill={id}
                data-equipped={isChosen || undefined}
                aria-pressed={isChosen}
                aria-disabled={isBlocked}
                onClick={() => { if (!isBlocked) toggle(id); }}
              >
                <UpgradeIcon id={id} />
                <strong>{strings.upgrades[id].name}</strong>
                {id === starting && <small>{strings.startingSkill}</small>}
                <p>{strings.upgrades[id].text}</p>
                <p>{strings.ultimate}: {strings.ultimates[id].name} ({strings.upgrades[passive].name})</p>
                {isLocked && <LockNote id={id} strings={strings} />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
