/**
 * @file Bảng nhỏ của sự kiện giữa trận, dưới thanh tiến trình màn: tên, luật, đồng hồ đếm ngược và thanh tiến độ; xong hoặc lỡ thì báo một nhịp rồi tự ẩn.
 * Nghe `encounter:change` và `encounter:tick` do `EncounterSystem` và `SandboxEngine` phát. Không nhận chuột.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

/** Dòng báo kết quả ở lại chừng này, mili giây. */
const RESULT_TIME = 2600;

type Shown = NonNullable<EngineEvents['encounter:change']>;

export function EncounterBanner({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const time = useRef<HTMLElement>(null);
  const timeBar = useRef<HTMLDivElement>(null);
  const progressBar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const subscriptions = [
      // Phòng thử ra sự kiện trước khi HUD kịp mount, nên phải lấy lại giá trị hiện tại.
      bus.on('encounter:change', setShown, { replay: true }),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('encounter:tick', ({ timeRatio, seconds, progress }) => {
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
        {shown.state === 'active' && <b ref={time} />}
      </p>
      {shown.state === 'active' ? (
        <>
          <p className="encounter-rule">{text.rule}</p>
          <div className="encounter-progress" aria-hidden="true"><div ref={progressBar} /></div>
          <div className="encounter-time" aria-hidden="true"><div ref={timeBar} /></div>
        </>
      ) : (
        <p className="encounter-rule">{result}{shown.stones ? ` +${shown.stones} ${strings.stones}` : ''}</p>
      )}
    </div>
  );
}
