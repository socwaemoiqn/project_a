/**
 * @file Hộp thoại đổi hoặc xoá ô lưu, có hỏi lại trước khi xoá.
 * Mở từ `MenuScreens`. Gửi `cmd:slot` và `cmd:slot-delete`; việc đọc ghi do `SaveStore` của engine lo.
 */
import { useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { Dialog } from './Dialog';

interface SaveSlotsDialogProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  save: EngineEvents['save:change'];
  onClose: () => void;
}

const countWins = ({ records }: SaveData): number =>
  Object.values(records).flatMap((presets) => Object.values(presets)).reduce((sum, { wins }) => sum + wins, 0);

/** Đổi hoặc xoá ô lưu. Ô trống được tạo khi bắt đầu ván đầu tiên trong ô đó. */
export function SaveSlotsDialog({ bus, strings, lang, save, onClose }: SaveSlotsDialogProps) {
  /** Ô đang chờ xác nhận xoá. */
  const [confirming, setConfirming] = useState<number | null>(null);
  return (
    <Dialog title={strings.slots} closeLabel={strings.close} onClose={onClose}>
      {!save.isPersistent && <p role="alert">{strings.notPersistent}</p>}
      <ul className="slot-list">
        {save.slots.map((data, slot) => {
          const isActive = slot === save.slot;
          return (
            <li key={slot} data-active={isActive}>
              <div>
                <strong>{strings.slot} {slot + 1}</strong>
                <small>
                  {data
                    ? `${strings.wins}: ${countWins(data)} · ${strings.lastPlayed} ${new Date(data.playedAt).toLocaleDateString(lang)}`
                    : strings.slotEmpty}
                </small>
              </div>
              {confirming === slot ? (
                <div className="slot-actions">
                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      bus.emit('cmd:slot-delete', { slot });
                      setConfirming(null);
                    }}
                  >
                    {strings.slotConfirm}
                  </button>
                  <button type="button" autoFocus onClick={() => setConfirming(null)}>{strings.cancel}</button>
                </div>
              ) : (
                <div className="slot-actions">
                  <button type="button" disabled={isActive} onClick={() => bus.emit('cmd:slot', { slot })}>
                    {isActive ? strings.slotActive : strings.slotUse}
                  </button>
                  {data && <button type="button" onClick={() => setConfirming(slot)}>{strings.slotDelete}</button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
