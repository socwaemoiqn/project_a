/**
 * @file Tên chiêu hiện lúc thi triển: trên đầu nhân vật (Tâm ma mượn chiêu thì trên đầu nó, màu tím), riêng Bát Hoang Lục Hợp hiện chữ lớn giữa màn hình.
 * Nghe `skill:title` do `PlayerActions` và `SandboxEngine` phát. Tên chiêu nằm trong src/data/locale.ts.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

interface SkillTitlesProps {
  bus: EventBus;
  strings: Strings;
}

type Title = EngineEvents['skill:title'] & { turn: number };

function textOf({ title }: Title, strings: Strings): string {
  switch (title) {
    case 'slam':
      return strings.slam;
    case 'sword':
      return strings.sword;
    case 'palm':
      return strings.dragon;
    case 'freeze':
      return strings.freeze;
    case 'rain':
      return strings.rain;
    case 'bagua':
      return strings.baguaVerses[0];
    case 'baguaBlast':
      return strings.baguaVerses[1];
    default:
      return strings[title];
  }
}

/** Tên chiêu lúc thi triển: chiêu thường hiện trên đầu nhân vật, Bát Hoang Lục Hợp hiện chữ lớn giữa màn hình. */
export function SkillTitles({ bus, strings }: SkillTitlesProps) {
  const [title, setTitle] = useState<Title | null>(null);
  const [foe, setFoe] = useState<Title | null>(null);
  const turn = useRef(0);

  useEffect(() => {
    const subscriptions = [
      // Giữ riêng hai tên, để người chơi và Tâm ma tung cùng lúc không đè mất tên của nhau.
      bus.on('skill:title', (event) => (event.isFoe ? setFoe : setTitle)({ ...event, turn: ++turn.current })),
      // Chiêu bị ngắt khi còn đang vận thì cất tên đi.
      bus.on('state:change', ({ state, previous }) => {
        if (state === 'HIT' && previous === 'CAST_SKILL') setTitle(null);
      }),
      bus.on('flow:change', () => {
        setTitle(null);
        setFoe(null);
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  if (!title && !foe) return null;
  const isExtreme = title?.title === 'extreme';
  const isVerse = isExtreme || title?.title === 'bagua' || title?.title === 'baguaBlast';
  return (
    <div className="combat-overlay" aria-hidden="true">
      {/* `key` đổi theo lượt nên animation chạy lại từ đầu, kể cả khi tung lại cùng một chiêu. */}
      {title && (
        <p
          key={title.turn}
          className={isVerse ? `skill-title skill-verse${isExtreme ? ' skill-extreme' : ''}` : 'skill-title'}
          style={isVerse ? undefined : { left: `${title.x * 100}%`, top: `${title.y * 100}%` }}
        >
          {textOf(title, strings)}
        </p>
      )}
      {foe && (
        <p key={foe.turn} className="skill-title skill-foe" style={{ left: `${foe.x * 100}%`, top: `${foe.y * 100}%` }}>
          {textOf(foe, strings)}
        </p>
      )}
    </div>
  );
}
