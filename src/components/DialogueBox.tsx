/**
 * @file Khung thoại: chân dung, tên và vai trò người nói, câu đang nói chạy ra dần, nút sang câu và nút bỏ qua cả đoạn.
 * Bấm chuột bất cứ đâu, F, Space hoặc Enter: chữ đang chạy thì hiện hết câu, hiện hết rồi thì sang câu.
 * `VillageHUD` mở theo `dialogue:change`. Lời thoại ở `DIALOGUES` trong src/data/story.ts, nghe xong thì gửi `cmd:dialogue-end`.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import { DIALOGUES, DIALOGUE_SPEED, SPEAKERS, type DialogueId } from '../data/story';
import { WHITE_HAIR } from '../data/whiteHair';
import type { EventBus } from '../engine/core/EventBus';
import { keepGameFocus } from './GameHUD';
import { JadeCorners } from './TitleAssets';

interface DialogueBoxProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  id: DialogueId;
  /** Bạch phát: lời của Vương Lâm dùng chân dung tóc bạc. */
  isWhiteHair: boolean;
}

const NEXT_KEYS = ['Space', 'Enter', 'KeyF'];

export function DialogueBox({ bus, strings, lang, id, isWhiteHair }: DialogueBoxProps) {
  const { lines } = DIALOGUES[id];
  const [index, setIndex] = useState(0);
  /** Câu gần nhất đã hiện hết chữ. */
  const [typedIndex, setTypedIndex] = useState(-1);
  const isTyped = typedIndex === index;
  const { who, [lang]: text } = lines[index];
  const { name, role, portrait: usual } = SPEAKERS[who];
  const portrait = isWhiteHair && who === 'wang_lin' ? WHITE_HAIR.portrait : usual;
  const shownRef = useRef<HTMLSpanElement>(null);
  const restRef = useRef<HTMLSpanElement>(null);

  const end = useCallback(() => bus.emit('cmd:dialogue-end', {}), [bus]);
  const next = useCallback(() => {
    if (!isTyped) setTypedIndex(index);
    else if (index === lines.length - 1) end();
    else setIndex(index + 1);
  }, [index, isTyped, lines, end]);

  // Cả câu luôn nằm sẵn trong khung, phần chưa tới lượt thì trong suốt, nên chữ không nhảy dòng. Ghi thẳng vào DOM, không qua state.
  useLayoutEffect(() => {
    const show = (count: number): void => {
      if (shownRef.current) shownRef.current.textContent = text.slice(0, count);
      if (restRef.current) restRef.current.textContent = text.slice(count);
    };
    if (isTyped) {
      show(text.length);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTypedIndex(index);
      return;
    }
    show(0);
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const count = Math.floor(((performance.now() - startedAt) / 1000) * DIALOGUE_SPEED);
      if (count < text.length) show(count);
      else setTypedIndex(index);
    }, 16);
    return () => window.clearInterval(timer);
  }, [text, index, isTyped]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const isNext = NEXT_KEYS.includes(event.code);
      if (!isNext && event.code !== 'Escape') return;
      // Nút đang focus tự nhận Space và Enter. Giữ phím thì vẫn chặn ở dưới, để không tự sang câu.
      if (isNext && !event.repeat && event.code !== 'KeyF' && event.target instanceof Element && event.target.closest('button')) return;
      // Nghe trước mọi nơi khác, để Esc không mở bảng tạm dừng và F không mở lại cuộc nói chuyện.
      event.stopImmediatePropagation();
      event.preventDefault();
      if (event.repeat) return;
      if (isNext) next();
      else end();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [next, end]);

  return (
    <div className="dialogue-layer" onClick={next}>
      <section className="dialogue jade-panel" data-side={who === 'wang_lin' ? 'right' : 'left'} aria-label={name[lang]}>
        <img key={who} src={portrait} alt="" draggable={false} />
        <div className="dialogue-text">
          <h2>{name[lang]}{role && <small>{role[lang]}</small>}</h2>
          <p aria-hidden="true"><span ref={shownRef} /><span ref={restRef} className="dialogue-rest" /></p>
          {/* Trọn câu cho trình đọc màn hình, vì chữ đang chạy sẽ bị đọc lắt nhắt. */}
          <div className="visually-hidden" aria-live="polite">{text}</div>
          <div className="dialogue-actions">
            {lines.length > 1 && (
              <button type="button" onMouseDown={keepGameFocus} onClick={(event) => { event.stopPropagation(); end(); }}>
                {strings.dialogueSkip} <kbd>Esc</kbd>
              </button>
            )}
            {/* Không có onClick riêng: cú bấm nổi lên `dialogue-layer` như bấm chỗ khác. */}
            <button type="button" className="dialogue-next" data-ready={isTyped || undefined} onMouseDown={keepGameFocus}>
              {index === lines.length - 1 ? strings.dialogueEnd : strings.dialogueNext} <kbd>F</kbd><i aria-hidden="true" />
            </button>
          </div>
        </div>
        <JadeCorners />
      </section>
    </div>
  );
}
