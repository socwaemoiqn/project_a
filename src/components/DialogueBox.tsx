/**
 * @file Khung thoại: chân dung, tên người nói, câu đang nói, nút sang câu và nút bỏ qua cả đoạn.
 * `VillageHUD` mở theo `dialogue:change`. Lời thoại ở `DIALOGUES` trong src/data/story.ts, nghe xong thì gửi `cmd:dialogue-end`.
 */
import { useCallback, useEffect, useState } from 'react';
import type { Lang, Strings } from '../data/locale';
import { DIALOGUES, SPEAKERS, type DialogueId } from '../data/story';
import type { EventBus } from '../engine/core/EventBus';
import { JadeCorners } from './TitleAssets';

interface DialogueBoxProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  id: DialogueId;
}

const NEXT_KEYS = ['Space', 'Enter', 'KeyF'];

export function DialogueBox({ bus, strings, lang, id }: DialogueBoxProps) {
  const { lines } = DIALOGUES[id];
  const [index, setIndex] = useState(0);
  const end = useCallback(() => bus.emit('cmd:dialogue-end', {}), [bus]);
  const next = useCallback(() => {
    if (index === lines.length - 1) end();
    else setIndex(index + 1);
  }, [index, lines, end]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const isNext = NEXT_KEYS.includes(event.code);
      if (!isNext && event.code !== 'Escape') return;
      // Nút đang focus tự nhận Space và Enter.
      if (isNext && event.code !== 'KeyF' && event.target instanceof Element && event.target.closest('button')) return;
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

  const { who, [lang]: text } = lines[index];
  const { name, portrait } = SPEAKERS[who];
  return (
    <div className="dialogue-layer" onClick={next}>
      <section className="dialogue jade-panel" data-side={who === 'wang_lin' ? 'right' : 'left'} aria-label={name[lang]}>
        <img key={who} src={portrait} alt="" draggable={false} />
        <div className="dialogue-text">
          <h2>{name[lang]}</h2>
          <p key={index} aria-live="polite">{text}</p>
          <div className="dialogue-actions" onClick={(event) => event.stopPropagation()}>
            {lines.length > 1 && <button type="button" onClick={end}>{strings.dialogueSkip} <kbd>Esc</kbd></button>}
            <button type="button" onClick={next}>{index === lines.length - 1 ? strings.dialogueEnd : strings.dialogueNext} <kbd>F</kbd></button>
          </div>
        </div>
        <JadeCorners />
      </section>
    </div>
  );
}
