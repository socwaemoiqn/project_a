/**
 * @file Trình chiếu dùng chung cho mọi đoạn phim: các cảnh tranh trôi chậm, phụ đề và giọng đọc, rồi tối lại và sáng dần khi đã vào thôn hoặc vào trận.
 * `App` mở phim mở đầu lúc bấm Cốt truyện lần đầu, phim giới thiệu ải khi engine phát `film:change`, và mọi phim khi xem lại. Lời dẫn và nhịp ở src/data/films.ts, tiếng do engine phát theo `cmd:film`.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { FILMS, FILM_TIMING, HUB_FILMS, filmImage, type FilmId } from '../data/films';
import type { Lang, Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';

interface FilmPlayerProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  id: FilmId;
  /** Xem lại từ menu: hết phim thì về menu, không vào thôn hay vào trận. */
  isReplay: boolean;
  /** Đã đứng ở nơi nghỉ, đã vào trận, hoặc đang nghe thoại trước trận. */
  hasArrived: boolean;
  onEnd: () => void;
}

const NEXT_KEYS = ['Space', 'Enter', 'ArrowRight'];

export function FilmPlayer({ bus, strings, lang, id, isReplay, hasArrived, onEnd }: FilmPlayerProps) {
  const { scenes } = FILMS[id];
  const isPrologue = id === 'prologue';
  const dawn = isPrologue || HUB_FILMS.includes(id) ? FILM_TIMING.dawn.village : FILM_TIMING.dawn.stage;
  const [scene, setScene] = useState(0);
  const [isDark, setIsDark] = useState(false);
  /** Đã tối hẳn. Phim trong thôn có sẵn nơi tới, nên phải chờ cờ này thì mới được sáng lại. */
  const [isDusked, setIsDusked] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const isDawn = isDusked && hasArrived;

  const next = useCallback(() => {
    if (scene === scenes.length - 1) setIsDark(true);
    else setScene(scene + 1);
  }, [scene, scenes]);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // Không thì trình duyệt focus nút bỏ qua, và phím Space sẽ bỏ cả phim thay vì sang cảnh.
    element?.focus();
    return () => element?.close();
  }, []);

  useEffect(() => {
    if (isPrologue && !isReplay) bus.emit('cmd:village-preload', {});
    return () => bus.emit('cmd:film', null);
  }, [bus, isPrologue, isReplay]);

  // Giọng đọc và đồng hồ của cảnh. Đổi tab thì trình duyệt dừng tiếng, nên đồng hồ cũng phải dừng theo.
  useEffect(() => {
    if (isDark) return;
    const { lead, tail } = FILM_TIMING;
    let left = (lead + scenes[scene].voice.seconds + tail) * 1000;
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
    const voice = window.setTimeout(() => bus.emit('cmd:film', { id, scene }), lead * 1000);
    run();
    document.addEventListener('visibilitychange', toggle);
    return () => {
      window.clearTimeout(voice);
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', toggle);
    };
  }, [bus, id, scenes, scene, isDark, next]);

  // Tối hẳn rồi mới rời phim, để không thấy sân đổi phía sau.
  useEffect(() => {
    if (!isDark) return;
    bus.emit('cmd:film', null);
    const timer = window.setTimeout(() => {
      setIsDusked(true);
      if (isReplay) onEnd();
      else if (isPrologue) bus.emit('cmd:village', {});
      else bus.emit('cmd:film-end', {});
    }, FILM_TIMING.dusk * 1000);
    return () => window.clearTimeout(timer);
  }, [bus, isDark, isPrologue, isReplay, onEnd]);

  useEffect(() => {
    if (!isDawn) return;
    const timer = window.setTimeout(onEnd, dawn * 1000);
    return () => window.clearTimeout(timer);
  }, [isDawn, dawn, onEnd]);

  // Trời sáng dần thì người chơi đi lại được luôn, nên lớp này không chặn chuột và phím.
  if (isDawn) return <div className="prologue-dawn" style={{ animationDuration: `${dawn}s` }} aria-hidden="true" />;

  const { [lang]: lines, voice, lift } = scenes[scene];
  const seconds = FILM_TIMING.lead + voice.seconds + FILM_TIMING.tail;
  return (
    <dialog
      ref={dialog}
      className="prologue"
      tabIndex={-1}
      data-dark={isDark || undefined}
      aria-label={strings.films[id]}
      style={{ '--dusk': `${FILM_TIMING.dusk}s`, '--scene': `${seconds}s` } as CSSProperties}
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
      {scenes.map((shot, i) => (
        <img
          key={i} // Nhiều cảnh có thể dùng chung một tranh.
          src={filmImage(shot)}
          alt=""
          draggable={false}
          data-state={i === scene ? 'current' : i === scene - 1 ? 'previous' : 'idle'}
          data-zoom={shot.zoom}
          style={{
            transformOrigin: `${shot.focusX * 100}% ${shot.focusY * 100}%`,
            '--lift-from': `${-100 * (shot.lift?.from ?? 0)}%`,
            '--lift-to': `${-100 * (shot.lift?.to ?? 0)}%`,
          } as CSSProperties}
          // Thiếu ảnh thì để nền đen, phụ đề và giọng đọc vẫn chạy.
          onError={(event) => { event.currentTarget.hidden = true; }}
        />
      ))}
      <div key={scene} className="prologue-lines" data-lifted={lift ? true : undefined} aria-live="polite">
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
