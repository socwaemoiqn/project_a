/**
 * @file Hộp thoại đổi hoặc xoá ô lưu, có hỏi lại trước khi xoá.
 * Mỗi ô còn xuất ra file được và nhập lại từ file (hỏi lại trước khi ghi đè).
 * Khi đã đăng nhập, ô nào có save khách cùng số thì có nút đưa nó lên tài khoản.
 * Mở từ `MenuScreens`. Gửi `cmd:slot`, `cmd:slot-delete`, `cmd:slot-export`, `cmd:slot-import`, `cmd:slot-upload`; việc đọc ghi và mã hoá do engine lo.
 */
import { useEffect, useRef, useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { Dialog } from './Dialog';

interface SaveSlotsDialogProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  save: EngineEvents['save:change'];
  /** Tên đăng nhập đang sở hữu các ô, null là khách, bỏ trống khi bản build không có tài khoản. */
  owner?: string | null;
  onClose: () => void;
}

/** Tải file xuống máy. */
function download(name: string, data: Uint8Array<ArrayBuffer>): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }));
  link.download = name;
  link.click();
  // Vài trình duyệt chỉ bắt đầu tải sau khi click xong, nên thu lại địa chỉ trễ một nhịp.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const countWins = ({ records }: SaveData): number =>
  Object.values(records).flatMap((presets) => Object.values(presets)).reduce((sum, { wins }) => sum + wins, 0);

/** Đổi hoặc xoá ô lưu. Ô trống được tạo khi bắt đầu ván đầu tiên trong ô đó. */
export function SaveSlotsDialog({ bus, strings, lang, save, owner, onClose }: SaveSlotsDialogProps) {
  /** Ô đang chờ xác nhận xoá. */
  const [confirming, setConfirming] = useState<number | null>(null);
  /** File đã chọn, chờ xác nhận ghi đè. */
  const [incoming, setIncoming] = useState<{ slot: number; data: ArrayBuffer } | null>(null);
  const [status, setStatus] = useState('');
  /** Ô đang chờ xác nhận ghi save khách đè lên. */
  const [replacing, setReplacing] = useState<number | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const target = useRef(0);

  useEffect(() => {
    const subscriptions = [
      bus.on('slot:file', ({ name, data }) => {
        download(name, data);
        setStatus(strings.slotExported.replace('{name}', name));
      }),
      bus.on('slot:imported', ({ slot, isDone }) => setStatus(isDone ? strings.slotImported.replace('{slot}', String(slot + 1)) : strings.slotImportFailed)),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, strings]);

  const pick = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    const slot = target.current;
    const data = await file.arrayBuffer();
    if (save.slots[slot]) setIncoming({ slot, data });
    else bus.emit('cmd:slot-import', { slot, data });
  };
  const upload = (slot: number): void => {
    bus.emit('cmd:slot-upload', { slot });
    setReplacing(null);
    setStatus(strings.slotUploaded.replace('{slot}', String(slot + 1)));
  };
  return (
    <Dialog title={strings.slots} closeLabel={strings.close} onClose={onClose}>
      {!save.isPersistent && <p role="alert">{strings.notPersistent}</p>}
      {owner !== undefined && <p className="slot-note">{owner === null ? strings.slotsGuest : strings.slotsAccount.replace('{name}', owner)}</p>}
      <p className="slot-note">{strings.slotFileNote}</p>
      <input
        ref={picker} type="file" accept=".tysave" hidden
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          // Để chọn lại đúng file đó vẫn nhận được.
          event.target.value = '';
        }}
      />
      <ul className="slot-list">
        {save.slots.map((data, slot) => {
          const isActive = slot === save.slot;
          const guest = save.guestSlots?.[slot];
          return (
            <li key={slot} data-active={isActive}>
              <div>
                <strong>{strings.slot} {slot + 1}</strong>
                <small>
                  {data
                    ? `${strings.wins}: ${countWins(data)} · ${strings.lastPlayed} ${new Date(data.playedAt).toLocaleDateString(lang)}`
                    : strings.slotEmpty}
                </small>
                {guest && <small>{strings.slotGuestSave.replace('{date}', new Date(guest.playedAt).toLocaleDateString(lang))}</small>}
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
                    {owner ? strings.slotConfirmAccount : strings.slotConfirm}
                  </button>
                  <button type="button" autoFocus onClick={() => setConfirming(null)}>{strings.cancel}</button>
                </div>
              ) : incoming?.slot === slot ? (
                <div className="slot-actions">
                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      bus.emit('cmd:slot-import', incoming);
                      setIncoming(null);
                    }}
                  >
                    {strings.slotOverwrite.replace('{slot}', String(slot + 1))}
                  </button>
                  <button type="button" autoFocus onClick={() => setIncoming(null)}>{strings.cancel}</button>
                </div>
              ) : replacing === slot ? (
                <div className="slot-actions">
                  <button type="button" className="danger" onClick={() => upload(slot)}>{strings.slotUploadOverwrite.replace('{slot}', String(slot + 1))}</button>
                  <button type="button" autoFocus onClick={() => setReplacing(null)}>{strings.cancel}</button>
                </div>
              ) : (
                <div className="slot-actions">
                  <button type="button" disabled={isActive} onClick={() => bus.emit('cmd:slot', { slot })}>
                    {isActive ? strings.slotActive : strings.slotUse}
                  </button>
                  {data && <button type="button" onClick={() => bus.emit('cmd:slot-export', { slot })}>{strings.slotExport}</button>}
                  <button type="button" onClick={() => { target.current = slot; setStatus(''); picker.current?.click(); }}>{strings.slotImport}</button>
                  {data && <button type="button" onClick={() => setConfirming(slot)}>{strings.slotDelete}</button>}
                  {guest && <button type="button" onClick={() => (data ? setReplacing(slot) : upload(slot))}>{strings.slotUpload}</button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="slot-note" role="status">{status}</p>
    </Dialog>
  );
}
