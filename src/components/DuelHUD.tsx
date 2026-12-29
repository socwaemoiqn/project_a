/**
 * @file HUD và bảng kết quả của trận Tâm ma: số lần trúng đòn kèm phẩm đang giữ được, và bảng tổng kết có nút thử lại.
 * `App` hiện `DuelHUD` thay cho `StageBar` khi `flow:change` báo `isDuel`, `MenuScreens` hiện `DuelResult`. Số liệu từ `duel:change`, mốc phẩm ở src/data/tamMa.ts.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import type { ChallengeId } from '../data/challenges';
import { ChallengeNotice } from './ChallengeNotice';
import { tamMaGrade, type TamMaGrade } from '../data/tamMa';
import type { EventBus } from '../engine/core/EventBus';
import { JadeCorners } from './TitleAssets';

/** Bảng vừa hiện thì chờ chừng này mili giây mới nhận bấm, để cú đánh đang bấm dở không bỏ qua bảng. */
const INPUT_DELAY = 500;

function useHits(bus: EventBus): number {
  const [hits, setHits] = useState(0);
  useEffect(() => bus.on('duel:change', (event) => setHits(event?.hits ?? 0), { replay: true }), [bus]);
  return hits;
}

export function DuelHUD({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const hits = useHits(bus);
  return (
    <section className="duel-bar" aria-label={strings.duel.title}>
      <p>{strings.duel.hits} <b>{hits}</b></p>
      <p>{strings.duel.holding} <b>{strings.duel.grades[tamMaGrade(hits)]}</b></p>
    </section>
  );
}

interface DuelResultProps {
  /** Thử thách vừa đạt nhờ trận này. */
  challenges: readonly ChallengeId[];
  bus: EventBus;
  strings: Strings;
  isVictory: boolean;
  isStory: boolean;
  /** Phẩm cao nhất đang lưu sau trận này. Null là trận không ghi thành tích. */
  best: TamMaGrade | null;
}

export function DuelResult({ bus, strings, isVictory, isStory, best, challenges }: DuelResultProps) {
  const hits = useHits(bus);
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = performance.now();
    dialog.current?.focus();
  }, []);
  const afterDelay = (action: () => void) => (): void => {
    if (performance.now() - openedAt.current >= INPUT_DELAY) action();
  };
  return (
    <div className="summary-backdrop" data-victory={isVictory}>
      <div ref={dialog} className="summary jade-panel" role="dialog" aria-modal="true" aria-labelledby="summary-title" tabIndex={-1}>
        <div className="summary-body">
          <h1 id="summary-title">{isVictory ? strings.duel.won : strings.duel.lost}</h1>
          <p>{isVictory ? strings.duel.wonText : strings.duel.lostText}</p>
          <dl>
            <div><dt>{strings.duel.hits}</dt><dd>{hits}</dd></div>
            {isVictory && <div><dt>{strings.duel.grade}</dt><dd>{strings.duel.grades[tamMaGrade(hits)]}</dd></div>}
            {best && <div><dt>{strings.duel.best}</dt><dd>{strings.duel.grades[best]}</dd></div>}
          </dl>
          <ChallengeNotice strings={strings} challenges={challenges} />
          <p>{best || (!isVictory && isStory) ? strings.duel.noteRecorded : strings.duel.note}</p>
          <div className="summary-actions">
            <button type="button" className="primary" onClick={afterDelay(() => bus.emit('cmd:restart', {}))}>{strings.duel.retry}</button>
            {isStory && <button type="button" onClick={afterDelay(() => bus.emit('cmd:village', {}))}>{strings.toVillage}</button>}
            <button type="button" onClick={afterDelay(() => bus.emit('cmd:menu', {}))}>{strings.toMenu}</button>
          </div>
        </div>
        <JadeCorners />
      </div>
    </div>
  );
}
