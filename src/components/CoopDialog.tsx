/**
 * @file Hộp thoại chơi chung 2 người: tạo phòng cho ải đang xem, vào phòng bằng mã, chờ bạn chơi và báo lỗi nối máy.
 * Mở từ `StageDialog`. Gửi `cmd:coop-*`, nghe `coop:change`; việc nối máy do `CoopFlow` của engine lo. Đóng hộp thoại khi chưa vào trận là rời phòng.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { COOP } from '../data/coop';
import type { Strings } from '../data/locale';
import type { StageId } from '../data/stages';
import type { CoopState, EventBus } from '../engine/core/EventBus';
import { Dialog } from './Dialog';

interface CoopDialogProps {
  bus: EventBus;
  strings: Strings;
  /** Ải sẽ chơi nếu tạo phòng. */
  stage: StageId;
  /** Ô lưu đã mở ải này. Chưa mở thì chỉ vào phòng của người khác được. */
  isOpen: boolean;
  onClose: () => void;
}

export function CoopDialog({ bus, strings, stage, isOpen, onClose }: CoopDialogProps) {
  const text = strings.coop;
  const [coop, setCoop] = useState<CoopState | null>(null);
  const [code, setCode] = useState('');
  const [isCopied, setCopied] = useState(false);
  useEffect(() => bus.on('coop:change', setCoop, { replay: true }), [bus]);

  const close = (): void => {
    // Đã bấm Bắt đầu thì sân đang tải: rời lúc này sẽ thành vào ải một mình.
    if (coop?.status === 'playing') return;
    bus.emit('cmd:coop-leave', {});
    onClose();
  };
  const join = (event: FormEvent): void => {
    event.preventDefault();
    if (code.length === COOP.codeLength) bus.emit('cmd:coop-join', { code });
  };
  const copy = (): void => {
    void navigator.clipboard?.writeText(coop?.code ?? '').then(() => setCopied(true), () => {});
  };

  const status = coop?.status ?? 'idle';
  const isHost = coop?.role === 'host';
  const roomStage = coop?.stage ?? stage;
  let action;
  if (status === 'idle') action = <button type="button" className="primary" disabled={!isOpen} onClick={() => bus.emit('cmd:coop-host', { stage })}>{text.create}</button>;
  else if (status === 'ready' && isHost) action = <button type="button" className="primary" autoFocus onClick={() => bus.emit('cmd:coop-start', {})}>{text.start}</button>;

  return (
    <Dialog title={text.title} closeLabel={strings.close} onClose={close} action={action}>
      <p className="coop-note">{text.note}</p>
      {coop?.error && <p className="coop-error" role="alert">{text.errors[coop.error]}</p>}
      {status === 'idle' ? (
        <>
          <div className="setting-group coop-group">
            <h2>{text.hostTitle}</h2>
            <p>{isOpen ? text.hostHint.replace('{stage}', strings.stages[stage]) : text.locked.replace('{stage}', strings.stages[stage])}</p>
          </div>
          <form className="setting-group coop-group coop-join" onSubmit={join}>
            <h2>{text.joinTitle}</h2>
            <div>
              <input
                value={code} maxLength={COOP.codeLength} aria-label={text.code} placeholder={text.code} spellCheck={false} autoComplete="off" autoFocus
                onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              />
              <button type="submit" disabled={code.length !== COOP.codeLength}>{text.join}</button>
            </div>
          </form>
        </>
      ) : (
        <div className="coop-room">
          {isHost && (
            <>
              <span>{text.code}</span>
              <strong className="coop-code">{coop?.code}</strong>
              <button type="button" onClick={copy}>{isCopied ? text.copied : text.copy}</button>
            </>
          )}
          {coop?.stage && <p>{strings.stages[roomStage]}</p>}
          <p className="coop-status" role="status">
            {status === 'ready' ? (isHost ? text.joined : text.waitingHost) : status === 'waiting' ? text.waitingGuest : text.connecting}
          </p>
        </div>
      )}
    </Dialog>
  );
}
