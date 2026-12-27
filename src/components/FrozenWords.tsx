/**
 * @file Chữ "Đóng băng!" bật lên trên đầu quái vừa bị hệ Thủy đóng băng, rồi mờ đi.
 * Nghe `enemy:iced` do `SandboxEngine` phát; `CombatSystem` đã giới hạn nhịp nên chỉ có vài chữ cùng lúc.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

/** Nhiều nhất chừng này chữ. Chữ cũ nhất bị thay. */
const MAX_WORDS = 3;

type Word = EngineEvents['enemy:iced'] & { turn: number };

export function FrozenWords({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [words, setWords] = useState<readonly Word[]>([]);
  const turn = useRef(0);

  useEffect(() => {
    const subscriptions = [
      bus.on('enemy:iced', (at) => {
        const word = { ...at, turn: ++turn.current };
        setWords((shown) => [...shown.slice(1 - MAX_WORDS), word]);
      }),
      bus.on('horde:change', ({ wave }) => { if (wave === 0) setWords([]); }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  return (
    <div className="combat-overlay" aria-hidden="true">
      {words.map(({ x, y, turn: key }) => (
        <p key={key} className="frozen-word" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>{strings.frozen}</p>
      ))}
    </div>
  );
}
