/**
 * @file Nhãn trong trận chơi chung: đang chơi 2 người, đang chờ máy bạn chơi, đang chọn thẻ (kèm giây còn lại), hoặc trận đã dừng (bạn chơi rời, hai máy lệch) kèm nút về thôn.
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
  return (
    <div className="coop-badge" data-ended={isEnded || undefined} role="status">
      <span>{isEnded ? strings.coop.errors[coop.error ?? 'lost'] : coop.isWaiting ? strings.coop.waiting : coop.chooseSeconds > 0 ? `${strings.coop.choosing} · ${coop.chooseSeconds}s` : strings.coop.playing}</span>
      {isEnded && <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:village', {})}>{strings.toVillage}</button>}
    </div>
  );
}
