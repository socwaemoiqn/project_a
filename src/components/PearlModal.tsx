/**
 * @file Bảng Thiên Nghịch Châu lúc người chơi vừa ngã xuống: cái được, cái giá và hai lựa chọn.
 * `RunFlow` báo qua `pearl:change`; game đứng yên cho tới khi bảng gửi `cmd:pearl`. Khung là `.jade-panel`, kiểu `.pearl-*` trong global.css.
 * Người chơi thường đang bấm phím liên tục lúc chết, nên nút chỉ nhận sau `INPUT_DELAY`, không nút nào được focus sẵn (Space là chiêu Q),
 * và không có phím tắt để từ chối. Bằng bàn phím: mũi tên hoặc Tab để chọn nút, rồi Enter.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { PEARL } from '../data/pearl';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { PearlOrb } from './PearlOrb';
import { JadeCorners } from './TitleAssets';

const INPUT_DELAY = 900;

export function PearlModal({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [isOffered, setOffered] = useState(false);
  const [isReady, setReady] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => bus.on('pearl:change', ({ state }) => setOffered(state === 'offered'), { replay: true }), [bus]);

  useEffect(() => {
    setReady(false);
    if (!isOffered) return;
    // Focus vào khung chứ không vào nút, để phím Space đang bấm dồn không chọn nhầm.
    panel.current?.focus();
    const timer = window.setTimeout(() => setReady(true), INPUT_DELAY);
    return () => window.clearTimeout(timer);
  }, [isOffered]);

  if (!isOffered) return null;
  const text = strings.pearl;
  const percent = (ratio: number): number => Math.round(ratio * 100);
  const gains = [
    text.gainRewind.replace('{seconds}', String(PEARL.rewind)),
    text.gainHp.replace('{hp}', String(percent(PEARL.hpRatio))),
    text.gainGuard.replace('{seconds}', String(PEARL.guard)),
  ];
  const prices = [
    text.priceStones.replace('{percent}', String(percent(1 - PEARL.price.stones))),
    text.priceDrops.replace('{percent}', String(percent(1 - PEARL.price.drops))),
    text.priceRecords,
  ];
  const answer = (isUsed: boolean): void => {
    if (isReady) bus.emit('cmd:pearl', { isUsed });
  };
  const moveFocus = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) return;
    event.preventDefault();
    // Phím mũi tên đang giữ để chạy lúc chết thì không tính.
    if (!isReady || event.repeat) return;
    const buttons = [...event.currentTarget.querySelectorAll('button')];
    buttons[(buttons.indexOf(document.activeElement as HTMLButtonElement) + 1) % buttons.length]?.focus();
  };
  return (
    <div className="pearl-backdrop">
      <div ref={panel} className="pearl-card jade-panel" role="alertdialog" aria-modal="true" aria-labelledby="pearl-title" aria-describedby="pearl-lead" tabIndex={-1} onKeyDown={moveFocus}>
        <JadeCorners />
        <PearlOrb />
        <h1 id="pearl-title">{text.name}</h1>
        <p id="pearl-lead" className="pearl-lead">{text.lead}</p>
        <div className="pearl-terms">
          <section>
            <h2>{text.gainTitle}</h2>
            <ul>{gains.map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
          <section className="pearl-price">
            <h2>{text.priceTitle}</h2>
            <ul>{prices.map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
        </div>
        <p className="pearl-note">{text.keeps}</p>
        <div className="pearl-actions">
          <button type="button" className="primary" aria-disabled={!isReady} onClick={() => answer(true)}>{text.use}</button>
          <button type="button" aria-disabled={!isReady} onClick={() => answer(false)}>{text.decline}</button>
        </div>
      </div>
    </div>
  );
}
