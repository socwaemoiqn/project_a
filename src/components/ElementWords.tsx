/**
 * @file Chữ "Đóng băng!", "Độc bạo!", "Vỡ băng!" bật lên trên đầu quái, rồi mờ đi.
 * Chữ "Né hoàn hảo!" trên đầu nhân vật cũng hiện ở đây, từ `dodge:perfect`.
 * Nghe `enemy:word` do `SandboxEngine` phát; `CombatSystem` đã giới hạn nhịp nên chỉ có vài chữ cùng lúc.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

/** Nhiều nhất chừng này chữ. Chữ cũ nhất bị thay. */
const MAX_WORDS = 3;

type Word = { word: EngineEvents['enemy:word']['word'] | 'perfectDodge'; x: number; y: number; turn: number };

export function ElementWords({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [words, setWords] = useState<readonly Word[]>([]);
  const turn = useRef(0);

  useEffect(() => {
    const subscriptions = [
      bus.on('enemy:word', (at) => {
        const word = { ...at, turn: ++turn.current };
        setWords((shown) => [...shown.slice(1 - MAX_WORDS), word]);
      }),
      bus.on('dodge:perfect', (at) => {
        const turned = ++turn.current;
        setWords((shown) => [...shown.slice(1 - MAX_WORDS), { ...at, word: 'perfectDodge', turn: turned }]);
      }),
      bus.on('horde:change', ({ wave }) => { if (wave === 0) setWords([]); }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  return (
    <div className="combat-overlay" aria-hidden="true">
      {words.map(({ word, x, y, turn: key }) => (
        <p key={key} className="element-word" data-word={word} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>{word === 'perfectDodge' ? strings.perfectDodge : strings.elementWords[word]}</p>
      ))}
    </div>
  );
}
