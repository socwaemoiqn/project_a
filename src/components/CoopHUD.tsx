/**
 * @file Nhãn trong trận chơi chung: đang chơi 2 người, đang chờ máy bạn chơi, đang chọn thẻ (kèm giây còn lại), máu của bạn chơi,
 * lời nhắc khi có người gục, bạn chơi đã rời, hoặc trận đã dừng (hai máy lệch) kèm nút về thôn.
 * `App` gắn khi đang trong trận; nghe `coop:change`, ván thường thì không hiện gì.
 */
import { useEffect, useState } from 'react';
import type { Strings } from '../data/locale';
import type { CoopState, EventBus } from '../engine/core/EventBus';
import { keepGameFocus } from './GameHUD';

export function CoopHUD({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [coop, setCoop] = useState<CoopState | null>(null);
  useEffect(() => bus.on('coop:change', setCoop, { replay: true }), [bus]);
  if (coop?.status !== 'playing' && coop?.status !== 'ended') return null;
  const isEnded = coop.status === 'ended';
  const { coop: text } = strings;
  const label = isEnded ? text.errors[coop.error ?? 'lost']
    : coop.error === 'lost' ? text.alone
    : coop.isWaiting ? text.waiting
    : coop.chooseSeconds > 0 ? `${text.choosing} · ${coop.chooseSeconds}s`
    : coop.down === 'self' ? text.downSelf
    : coop.down === 'partner' ? text.downPartner
    : text.playing;
  return (
    <div className="coop-badge" data-ended={isEnded || undefined} data-choosing={coop.chooseSeconds > 0 || undefined} role="status">
      <span>{label}</span>
      {!isEnded && coop.partnerHp !== null && (
        <span className="coop-hp" role="meter" aria-label={text.partnerHp} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(coop.partnerHp * 100)}>
          <i style={{ transform: `scaleX(${coop.partnerHp})` }} />
        </span>
      )}
      {isEnded && <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:village', {})}>{strings.toVillage}</button>}
    </div>
  );
}
