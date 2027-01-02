/**
 * @file Bảng nhỏ của sự kiện giữa trận và nhiệm vụ nhỏ, dưới thanh tiến trình màn: tên, số đếm, luật (số lấy từ encounters.ts), đồng hồ đếm ngược và thanh tiến độ; xong hoặc lỡ thì báo một nhịp rồi tự ẩn.
 * Nghe `encounter:change` và `encounter:tick` do `EncounterSystem` và `SandboxEngine` phát. Không nhận chuột.
 */
import { useEffect, useRef, useState } from 'react';
import { ENCOUNTERS, type Encounter } from '../data/encounters';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

/** Dòng báo kết quả ở lại chừng này, mili giây. */
const RESULT_TIME = 2600;

type Shown = NonNullable<EngineEvents['encounter:change']>;

/** Thay `{kills}`, `{seconds}`, `{hold}`, `{hp}`, `{damage}` trong câu luật bằng số thật. */
export function fill(rule: string, encounter: Encounter, goal?: number): string {
  const values: Record<string, number> = { seconds: encounter.seconds };
  if ('hold' in encounter) values.hold = encounter.hold;
  if (encounter.kind === 'slay') values.kills = goal ?? encounter.kills;
  if (encounter.kind === 'offer') {
    values.hp = Math.round(encounter.hpCost * 100);
    values.damage = Math.round(encounter.damageGain * 100);
  }
  return rule.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));
}

export function EncounterBanner({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const time = useRef<HTMLElement>(null);
  const timeBar = useRef<HTMLDivElement>(null);
  const progressBar = useRef<HTMLDivElement>(null);
  const tallyText = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const subscriptions = [
      // Phòng thử ra sự kiện trước khi HUD kịp mount, nên phải lấy lại giá trị hiện tại.
      bus.on('encounter:change', setShown, { replay: true }),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('encounter:tick', ({ timeRatio, seconds, progress, tally }) => {
        if (tallyText.current) tallyText.current.textContent = tally;
        if (time.current) time.current.textContent = `${seconds}s`;
        if (timeBar.current) timeBar.current.style.transform = `scaleX(${timeRatio.toFixed(3)})`;
        if (progressBar.current) progressBar.current.style.transform = `scaleX(${progress.toFixed(3)})`;
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  useEffect(() => {
    if (!shown || shown.state === 'active') return;
    const timer = window.setTimeout(() => setShown(null), RESULT_TIME);
    return () => window.clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;
  const text = strings.encounters[shown.id];
  const result = shown.state === 'done' ? text.done : text.failed;
  return (
    <div className="encounter" data-state={shown.state} data-kind={shown.id} role="status">
      <p className="encounter-name">
        {text.name}
        {shown.state === 'active' && <span ref={tallyText} />}
        {shown.state === 'active' && <b ref={time} />}
      </p>
      {shown.state === 'active' ? (
        <>
          <p className="encounter-rule">{fill(text.rule, ENCOUNTERS[shown.id], shown.goal)}</p>
          <div className="encounter-progress" aria-hidden="true"><div ref={progressBar} /></div>
          <div className="encounter-time" aria-hidden="true"><div ref={timeBar} /></div>
        </>
      ) : (
        <p className="encounter-rule">{result}{shown.stones ? ` +${formatNumber(shown.stones, strings)} ${strings.stones}` : ''}</p>
      )}
    </div>
  );
}
