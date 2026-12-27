/**
 * @file Bảng chọn thẻ Cơ Duyên: ba lần mỗi trận, chọn 1 trong 3 bằng chuột hoặc phím số, đổi thẻ bằng C.
 * `BoonSystem` bốc thẻ và gửi qua `boon:change`. Game đứng yên cho tới khi bảng gửi `cmd:boon`. Khung thẻ dùng lại `.levelup-card`.
 */
import { useEffect, useRef, useState } from 'react';
import { BOON_POINTS, BOONS, type BoonId } from '../data/boons';
import type { Strings } from '../data/locale';
import type { BoonOffer, EventBus } from '../engine/core/EventBus';
import { formatPressure } from './BoonBadge';

/** Bỏ qua mọi lựa chọn trong khoảng này sau khi thẻ hiện ra, như bảng lên cấp. */
const INPUT_DELAY = 400;
const CHOICE_KEYS: Readonly<Record<string, number>> = {
  Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2,
};

const PATHS: Readonly<Record<BoonId, string>> = {
  khinh_than: 'M3 17c5 0 6-3 9-6m-9 1h5m-3-5h8m1 11c4-1 6-5 7-12-7 1-11 4-11 9z',
  thua_thang: 'M13 2L5 13h6l-1 9 9-12h-7z',
  co_thu: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zm0 5v8m-4-4h8',
  duong_khi: 'M12 21C6 19 4 14 5 8c5 0 8 3 7 13zm0 0c6-2 8-7 7-13-5 0-8 3-7 13zm0-13V3',
  phan_chan: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12l2 2M4 20l2-2M18 6l2-2',
};

export function BoonIcon({ id }: { id: BoonId }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[id]} />
    </svg>
  );
}

export function BoonModal({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [offer, setOffer] = useState<BoonOffer | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);

  useEffect(() => bus.on('boon:change', setOffer, { replay: true }), [bus]);

  useEffect(() => {
    if (!offer) return;
    openedAt.current = performance.now();
    // Focus vào khung chứ không vào thẻ, để phím Space đang bấm dở không chọn nhầm.
    dialog.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || performance.now() - openedAt.current < INPUT_DELAY) return;
      const index = CHOICE_KEYS[event.code];
      if (index !== undefined) bus.emit('cmd:boon', { index });
      else if (event.code === 'KeyC') bus.emit('cmd:boon-reroll', {});
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bus, offer]);

  if (!offer) return null;
  const afterDelay = (action: () => void) => (): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) action();
  };
  return (
    <div className="levelup-backdrop">
      <div ref={dialog} className="levelup" role="dialog" aria-modal="true" aria-labelledby="boon-title" tabIndex={-1}>
        <h1 id="boon-title">{strings.boon}</h1>
        <p className="levelup-hint">{strings.boonHint} · {offer.step}/{offer.total}</p>
        <div key={offer.turn} className="levelup-cards">
          {offer.choices.map((id, index) => {
            const { tier } = BOONS[id];
            return (
              <button key={id} type="button" className="levelup-card" data-kind="boon" onClick={afterDelay(() => bus.emit('cmd:boon', { index }))}>
                <kbd>{index + 1}</kbd>
                <BoonIcon id={id} />
                <strong>{strings.boons[id].name}</strong>
                <em>{strings.boonTiers[tier]}</em>
                <span>{strings.boons[id].text}</span>
                <small>{formatPressure(BOON_POINTS[tier], strings)}</small>
              </button>
            );
          })}
        </div>
        {offer.taken.length > 0 && (
          <div className="levelup-owned">
            <span id="boon-owned">{strings.owned}</span>
            <ul aria-labelledby="boon-owned">
              {offer.taken.map((id) => (
                <li key={id} data-kind="boon" title={strings.boons[id].name}>
                  <BoonIcon id={id} />
                  <span className="visually-hidden">{strings.boons[id].name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="levelup-actions">
          <button type="button" disabled={!offer.canReroll} onClick={afterDelay(() => bus.emit('cmd:boon-reroll', {}))}>
            {strings.reroll} {offer.rerolls}
          </button>
        </div>
      </div>
    </div>
  );
}
