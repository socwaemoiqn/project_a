/**
 * @file Hộp thoại chọn hai chiêu mang vào ván cho phím E và R. Bấm chiêu đang nằm ở ô kia thì hai ô đổi chỗ.
 * Mở từ `MenuScreens`. Gửi `cmd:loadout`; `RunFlow` giữ lựa chọn và lưu khi vào ván. Danh sách chiêu ở skills.ts.
 */
import { useState } from 'react';
import type { Strings } from '../data/locale';
import { SLOTTED_SPECIAL_IDS, SPECIAL_SLOT_LEVELS, type SlottedSpecialId, type SpecialLoadout } from '../data/skills';
import type { EventBus } from '../engine/core/EventBus';
import { ActionIcon } from './actionIcons';
import { Dialog } from './Dialog';
import { SPECIAL_NUMBERS, describeSpecial } from './specialInfo';

interface LoadoutDialogProps {
  bus: EventBus;
  strings: Strings;
  loadout: SpecialLoadout;
  /** Ô được chọn sẵn lúc mở. */
  initialSlot: 0 | 1;
  onClose: () => void;
}

/** Phím in trên hai ô chiêu tự chọn. */
export const SLOT_LABELS = ['E', 'R'] as const;

export function LoadoutDialog({ bus, strings, loadout, initialSlot, onClose }: LoadoutDialogProps) {
  const [slot, setSlot] = useState(initialSlot);

  const equip = (id: SlottedSpecialId): void => {
    const other = loadout[1 - slot];
    // Chiêu đang ở ô kia thì hai ô đổi chỗ, nên không bao giờ trùng nhau.
    const kept = other === id ? loadout[slot] : other;
    bus.emit('cmd:loadout', { loadout: slot === 0 ? [id, kept] : [kept, id] });
  };

  return (
    <Dialog title={strings.loadout} closeLabel={strings.close} onClose={onClose}>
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
          return (
            <li key={id}>
              <button type="button" data-action={id} data-equipped={equipped >= 0 || undefined} aria-pressed={equipped === slot} onClick={() => equip(id)}>
                <ActionIcon id={id} />
                <strong>{strings[id]}{equipped >= 0 && <kbd>{SLOT_LABELS[equipped]}</kbd>}</strong>
                <small>{strings.skillStats.cooldown} {SPECIAL_NUMBERS[id].cooldown}</small>
                <p>{describeSpecial(id, strings)}</p>
              </button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
