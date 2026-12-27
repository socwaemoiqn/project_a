/**
 * @file Bảng chọn thẻ Cơ Duyên: ba lần mỗi trận, chọn 1 trong 3 bằng chuột hoặc phím số, đổi thẻ bằng C.
 * `BoonSystem` bốc thẻ và gửi qua `boon:change`. Game đứng yên cho tới khi bảng gửi `cmd:boon`. Khung là `.jade-panel`, hình thẻ ở các class `.draft-*`, dùng chung với `LevelUpModal`.
 */
import { useEffect, useRef, useState } from 'react';
import { BOON_PAIRS, boonPointsOf, BOONS, type BoonId } from '../data/boons';
import type { Strings } from '../data/locale';
import type { BoonOffer, EventBus } from '../engine/core/EventBus';
import { formatPressure } from './BoonBadge';
import { ActionGlyph, DraftCrest, highlight, REROLL_PATH } from './DraftParts';
import { JadeCorners } from './TitleAssets';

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
  loi_bo: 'M11 2L5 12h5l-2 10 9-13h-5l2-7zM2 8h3m-4 5h4m14 5h4',
  kiem_khi: 'M6 3c9 2 13 9 12 18-3-8-8-13-15-14zM2 15l6-2m-4 7l6-3',
  hoi_phong: 'M20 12a8 8 0 11-3-6m3-3v5h-5M8 12c2-3 6-3 8 0-2 3-6 3-8 0z',
  du_chan: 'M12 3v9m-3-3l3 3 3-3M7 15c3 2 7 2 10 0M4 18c5 4 11 4 16 0',
  tan_hon: 'M12 3c5 0 7 4 7 9v9l-3-2-2 2-2-2-2 2-2-2-3 2v-9c0-5 2-9 7-9zM9 11h.1m5.8 0h.1',
  linh_bao: 'M12 8l4 4-4 4-4-4zM12 1v4m0 14v4M1 12h4m14 0h4M5 5l3 3m8 8l3 3M5 19l3-3m8-8l3-3',
  lien_hoan_bao: 'M8 9l2 3-4 1 4 3-1 5 4-3 3 4 1-5 5-1-4-3 2-4-5 1-2-5-2 5zM3 3l2 2m15-3l-2 3',
  huyet_chu: 'M12 2c4 6 7 9 7 13a7 7 0 01-14 0c0-4 3-7 7-13zm-3 13c0 2 1 3 3 3',
  phap_thien: 'M12 2a3 3 0 100 6 3 3 0 000-6zM5 22l2-7-4-3 4-3h10l4 3-4 3 2 7M9 15h6m-3 0v4',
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
    <div className="draft-backdrop">
      <div ref={dialog} className="draft-panel jade-panel" role="dialog" aria-modal="true" aria-labelledby="boon-title" aria-describedby="boon-intro" tabIndex={-1}>
        <JadeCorners />
        <h1 id="boon-title">{strings.boon}</h1>
        <p id="boon-intro" className="draft-intro">{strings.boonIntro}</p>
        <p className="draft-hint">{strings.boonHint} · {offer.step}/{offer.total}</p>
        <div key={offer.turn} className="draft-cards">
          {offer.choices.map((id, index) => {
            const { tier } = BOONS[id];
            // Điểm cộng thêm thật sự khi lấy thẻ này, gồm cả cặp mạnh và trần điểm.
            const gain = boonPointsOf([...offer.taken, id]) - boonPointsOf(offer.taken);
            const partners = BOON_PAIRS.flatMap(([a, b]) => (a === id && offer.taken.includes(b) ? [b] : b === id && offer.taken.includes(a) ? [a] : []));
            return (
              <button key={id} type="button" className="draft-card" data-tier={tier} onClick={afterDelay(() => bus.emit('cmd:boon', { index }))}>
                <em className="draft-tier">{strings.boonTiers[tier]}</em>
                <DraftCrest><BoonIcon id={id} /></DraftCrest>
                <strong>{strings.boons[id].name}</strong>
                <span className="draft-text">{highlight(strings.boons[id].text)}</span>
                {partners.map((partner) => <b key={partner}>{strings.boonPair.replace('{name}', strings.boons[partner].name)}</b>)}
                <span className="draft-price"><small>{strings.boonCost}</small><span>{highlight(formatPressure(gain, strings, false))}</span></span>
                <kbd>{index + 1}</kbd>
              </button>
            );
          })}
        </div>
        <div className="draft-footer">
          {offer.taken.length > 0 && (
            <div className="draft-owned">
              <span id="boon-owned">{strings.owned}</span>
              <ul aria-labelledby="boon-owned">
                {offer.taken.map((id) => (
                  <li key={id} data-tier={BOONS[id].tier} title={strings.boons[id].text}>
                    <BoonIcon id={id} />{strings.boons[id].name}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" className="draft-action" disabled={!offer.canReroll} onClick={afterDelay(() => bus.emit('cmd:boon-reroll', {}))}>
            <ActionGlyph d={REROLL_PATH} />
            {strings.reroll} {offer.rerolls}
          </button>
        </div>
      </div>
    </div>
  );
}
