/**
 * @file Phim mở đầu: năm cảnh tranh trôi chậm, phụ đề và giọng đọc, rồi trời tối lại và sáng dần khi đã vào thôn.
 * `App` mở lúc bấm Cốt truyện lần đầu hoặc xem lại từ menu. Lời dẫn và nhịp ở src/data/prologue.ts, tiếng do engine phát theo `cmd:prologue`.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Lang, Strings } from '../data/locale';
import { PROLOGUE, PROLOGUE_TIMING } from '../data/prologue';
import type { EventBus } from '../engine/core/EventBus';

interface PrologueProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  /** Xem lại từ menu: hết phim thì về menu, không vào thôn. */
  isReplay: boolean;
  /** Đã đứng trong thôn. */
  hasArrived: boolean;
  onEnd: () => void;
}

const NEXT_KEYS = ['Space', 'Enter', 'ArrowRight'];

export function Prologue({ bus, strings, lang, isReplay, hasArrived, onEnd }: PrologueProps) {
  const [scene, setScene] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const isDawn = isDark && hasArrived;

  const next = useCallback(() => {
    if (scene === PROLOGUE.length - 1) setIsDark(true);
    else setScene(scene + 1);
  }, [scene]);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // Không thì trình duyệt focus nút bỏ qua, và phím Space sẽ bỏ cả phim thay vì sang cảnh.
    element?.focus();
    return () => element?.close();
  }, []);

  useEffect(() => {
    if (!isReplay) bus.emit('cmd:village-preload', {});
    return () => bus.emit('cmd:prologue', { scene: null });
  }, [bus, isReplay]);

  // Giọng đọc và đồng hồ của cảnh. Đổi tab thì trình duyệt dừng tiếng, nên đồng hồ cũng phải dừng theo.
  useEffect(() => {
    if (isDark) return;
    const { lead, tail } = PROLOGUE_TIMING;
    let left = (lead + PROLOGUE[scene].voice.seconds + tail) * 1000;
    let startedAt = 0;
    let timer = 0;
    const run = (): void => {
      startedAt = performance.now();
      timer = window.setTimeout(next, left);
    };
    const toggle = (): void => {
      if (!document.hidden) return run();
      window.clearTimeout(timer);
      left -= performance.now() - startedAt;
    };
    const voice = window.setTimeout(() => bus.emit('cmd:prologue', { scene }), lead * 1000);
    run();
    document.addEventListener('visibilitychange', toggle);
    return () => {
      window.clearTimeout(voice);
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', toggle);
    };
  }, [bus, scene, isDark, next]);

  // Tối hẳn rồi mới rời phim, để không thấy sân đổi phía sau.
  useEffect(() => {
    if (!isDark) return;
    bus.emit('cmd:prologue', { scene: null });
    const timer = window.setTimeout(() => {
      if (isReplay) onEnd();
      else bus.emit('cmd:village', {});
    }, PROLOGUE_TIMING.dusk * 1000);
    return () => window.clearTimeout(timer);
  }, [bus, isDark, isReplay, onEnd]);

  useEffect(() => {
    if (!isDawn) return;
    const timer = window.setTimeout(onEnd, PROLOGUE_TIMING.dawn * 1000);
    return () => window.clearTimeout(timer);
  }, [isDawn, onEnd]);

  // Trời sáng dần thì người chơi đi lại được luôn, nên lớp này không chặn chuột và phím.
  if (isDawn) return <div className="prologue-dawn" style={{ animationDuration: `${PROLOGUE_TIMING.dawn}s` }} aria-hidden="true" />;

  const { [lang]: lines, voice } = PROLOGUE[scene];
  const seconds = PROLOGUE_TIMING.lead + voice.seconds + PROLOGUE_TIMING.tail;
  return (
    <dialog
      ref={dialog}
      className="prologue"
      tabIndex={-1}
      data-dark={isDark || undefined}
      aria-label={strings.prologue}
      style={{ '--dusk': `${PROLOGUE_TIMING.dusk}s`, '--scene': `${seconds}s` } as CSSProperties}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (isDark || event.repeat || !NEXT_KEYS.includes(event.code) || (event.target as Element).closest('button')) return;
        event.preventDefault();
        next();
      }}
      onCancel={(event) => {
        event.preventDefault();
        setIsDark(true);
      }}
      // Trình duyệt tự đóng khi bấm Esc nhiều lần, nên mở lại.
      onClose={() => {
        if (dialog.current && !dialog.current.open) dialog.current.showModal();
      }}
      onClick={() => {
        if (!isDark) next();
      }}
    >
      {PROLOGUE.map(({ image, zoom, focusX, focusY }, i) => (
        <img
          key={image}
          src={image}
          alt=""
          draggable={false}
          data-state={i === scene ? 'current' : i === scene - 1 ? 'previous' : 'idle'}
          data-zoom={zoom}
          style={{ transformOrigin: `${focusX * 100}% ${focusY * 100}%` }}
        />
      ))}
      <div key={scene} className="prologue-lines" aria-live="polite">
        {lines.map((line) => <p key={line}>{line}</p>)}
      </div>
      <p className="prologue-hint">{strings.prologueNext}</p>
      <button
        type="button"
        className="prologue-skip"
        onClick={(event) => {
          event.stopPropagation();
          setIsDark(true);
        }}
      >
        {strings.prologueSkip}
      </button>
    </dialog>
  );
}
