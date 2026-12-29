/**
 * @file Phần chữ của cảnh boss xuất hiện: hai dải tối trên dưới, tên, danh hiệu và lời nhắc bỏ qua.
 * Nghe `boss:intro`, gửi `cmd:intro-skip` khi người chơi bấm phím, chuột hoặc nút tay cầm. Camera và thời gian do `BossIntro` trong src/engine/sandbox/ lo.
 */
import { useEffect, useState } from 'react';
import type { BossId } from '../data/enemies';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';

interface BossIntroProps {
  bus: EventBus;
  strings: Strings;
}

/** Người chơi đang bấm liên tục khi boss ra, nên mọi phím trong chừng này mili giây đầu không được tính là bỏ qua. */
const SKIP_DELAY = 500;
/** Hai phím này vẫn mở bảng tạm dừng và bảng chỉ số. */
const RESERVED_KEYS = ['Escape', 'Tab'];

export function BossIntro({ bus, strings }: BossIntroProps) {
  const [id, setId] = useState<BossId | null>(null);
  useEffect(() => bus.on('boss:intro', (event) => setId(event?.id ?? null), { replay: true }), [bus]);

  useEffect(() => {
    if (!id) return;
    const abort = new AbortController();
    const { signal } = abort;
    const openedAt = performance.now();
    const skip = (): void => {
      if (performance.now() - openedAt >= SKIP_DELAY) bus.emit('cmd:intro-skip', {});
    };
    window.addEventListener('keydown', ({ code, repeat }) => {
      if (!repeat && !RESERVED_KEYS.includes(code)) skip();
    }, { signal });
    window.addEventListener('pointerdown', skip, { signal });
    // Tay cầm cũng vậy, trừ hai nút tạm dừng và bảng chỉ số.
    const offPad = bus.on('gamepad:press', ({ action }) => {
      if (action !== 'pause' && action !== 'stats') skip();
    });
    return () => {
      abort.abort();
      offPad();
    };
  }, [bus, id]);

  if (!id) return null;
  const { name, title, quote } = strings.bosses[id];
  return (
    <div className="boss-intro" role="status">
      <div className="boss-intro-name">
        <small>{title}</small>
        <h2>{name}</h2>
        {quote && <p>{quote}</p>}
      </div>
      <p className="boss-intro-skip">{strings.skipIntro}</p>
    </div>
  );
}
