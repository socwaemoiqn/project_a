/**
 * @file Lời nói giữa trận, hiện như phụ đề phía trên thanh kỹ năng và không dừng trận: câu của Vương Lâm lúc vừa vào ải, và lời boss lúc nổi giận, tung tuyệt kỹ, hoặc khi trận ngã ngũ.
 * Nghe `boss:change` và `boss:farewell`. Lời ở `stageOpenings` và `bosses[…].lines` trong locale.ts; boss hay ải nào không có lời thì không hiện gì. Kiểu dáng: `.battle-line` trong global.css.
 */
import { useEffect, useState } from 'react';
import type { BossId } from '../data/enemies';
import type { BossLineId, Lang, Strings } from '../data/locale';
import type { StageId } from '../data/stages';
import { SPEAKERS } from '../data/story';
import type { EventBus } from '../engine/core/EventBus';

interface BattleLinesProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  stage: StageId;
}

/** `boss` null là câu của Vương Lâm lúc vào ải. */
interface Line {
  boss: BossId | null;
  id: BossLineId | 'opening';
}

/** Mỗi câu hiện ít nhất `least` giây, câu dài thêm theo số ký tự đọc được mỗi giây. */
const READING = { least: 2.6, speed: 17 };

export function BattleLines({ bus, strings, lang, stage }: BattleLinesProps) {
  /** Câu đầu hàng là câu đang hiện. */
  const [queue, setQueue] = useState<readonly Line[]>([{ boss: null, id: 'opening' }]);

  useEffect(() => {
    /** Số giai đoạn boss đã nói, để mỗi lần nổi giận chỉ nói một lần. */
    let spoken = 0;
    const subscriptions = [
      bus.on('boss:change', (boss) => {
        if (!boss) {
          spoken = 0;
          setQueue((lines) => lines.filter((line) => line.boss === null));
          return;
        }
        if (boss.phase <= spoken) return;
        spoken = boss.phase;
        const lines: Line[] = [{ boss: boss.id, id: 'enraged' }];
        if (boss.isUltimate) lines.push({ boss: boss.id, id: 'ultimate' });
        setQueue(lines);
      }),
      // Câu cuối chen ngang, vì bảng tổng kết sắp hiện.
      bus.on('boss:farewell', ({ id, isDefeated }) => setQueue([{ boss: id, id: isDefeated ? 'defeated' : 'victorious' }])),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  const line = queue.at(0);
  const text = line && (line.id === 'opening' ? strings.stageOpenings[stage] : line.boss && strings.bosses[line.boss].lines?.[line.id]);
  useEffect(() => {
    if (!line) return;
    const seconds = text ? Math.max(READING.least, text.length / READING.speed) : 0;
    const timer = window.setTimeout(() => setQueue((lines) => (lines[0] === line ? lines.slice(1) : lines)), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [line, text]);

  if (!line || !text) return null;
  return (
    <p key={`${line.boss}-${line.id}`} className="battle-line" data-boss={line.boss !== null || undefined} role="status">
      <b>{line.boss ? strings.bosses[line.boss].name : SPEAKERS.wang_lin.name[lang]}</b>{text}
    </p>
  );
}
