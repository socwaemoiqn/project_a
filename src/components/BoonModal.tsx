/**
 * @file Bảng chọn thẻ Cơ Duyên: ba lần mỗi trận, chọn 1 trong 3 bằng chuột hoặc phím số, đổi thẻ bằng C.
 * Thẻ có đổi chỉ số thì trỏ hoặc focus vào sẽ hiện `CardForecast`.
 * `BoonSystem` bốc thẻ và gửi qua `boon:change`. Game đứng yên cho tới khi bảng gửi `cmd:boon`. Khung là `.jade-panel`, hình thẻ ở các class `.draft-*`, dùng chung với `LevelUpModal`.
 */
import { useEffect, useRef, useState } from 'react';
import { CHARACTER_PRESETS, type PresetId } from '../data/characterConfig';
import { BOON_PAIRS, boonPointsOf, BOONS, type BoonId } from '../data/boons';
import type { Strings } from '../data/locale';
import type { BoonOffer, EventBus } from '../engine/core/EventBus';
import { ArtIcon } from './ArtIcon';
import { formatPressure } from './BoonBadge';
import { boonRows } from './forecastRows';
import { useCardForecast } from './CardForecast';
import { ActionGlyph, DraftCrest, highlight, REROLL_PATH } from './DraftParts';
import { JadeCorners } from './TitleAssets';

/** Bỏ qua mọi lựa chọn trong khoảng này sau khi thẻ hiện ra, như bảng lên cấp. */
const INPUT_DELAY = 400;
const CHOICE_KEYS: Readonly<Record<string, number>> = {
  Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2,
};

export const BoonIcon = ({ id }: { id: BoonId }) => <ArtIcon name={id} />;

export function BoonModal({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [offer, setOffer] = useState<BoonOffer | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);

  useEffect(() => bus.on('boon:change', setOffer, { replay: true }), [bus]);
  const [preset, setPreset] = useState<PresetId | null>(null);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  const { title, stat, now, next } = strings.forecast;
  const forecast = useCardForecast({ title, stat, from: now, to: next });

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

  if (!offer || !preset) return null;
  const afterDelay = (action: () => void) => (): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) action();
  };
  return (
    <div className="draft-backdrop">
      {forecast.popup}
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
              <button key={id} type="button" className="draft-card" data-tier={tier} onClick={afterDelay(() => bus.emit('cmd:boon', { index }))} {...forecast.bind(boonRows(id, offer.stats.modifiers, CHARACTER_PRESETS[preset], strings))}>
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
