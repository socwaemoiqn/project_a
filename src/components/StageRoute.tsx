/**
 * @file Đường đi qua các ải của một chương trong bảng Chọn Ải. Chỗ đứng của từng ải tự chia theo số ải, nên thêm ải không phải khai báo gì.
 * Ải đã thắng có hàng sao đánh giá. Đoạn đã qua sáng vàng, ải nên đánh tiếp có huy hiệu "Tiếp theo" khi đang xem ải khác. `StageDialog` dùng nó, kiểu dáng ở các class `stage-route`, `stage-node` trong global.css.
 */
import type { CSSProperties } from 'react';
import type { Strings } from '../data/locale';
import type { StageId } from '../data/stages';
import type { SaveData } from '../engine/core/SaveStore';
import { formatTime } from './formatTime';
import { fastestWin, type StageState } from './stageInfo';
import { StageStars, starsOf } from './StageStars';
import { LockIcon } from './TitleAssets';

interface StageRouteProps {
  strings: Strings;
  save: SaveData | null;
  stages: readonly StageId[];
  shown: StageId | null;
  /** Ải nên đánh tiếp. */
  suggested: StageId | null;
  stateOf: (stage: StageId) => StageState;
  onShow: (stage: StageId) => void;
}

interface Point {
  x: number;
  y: number;
}

/** Đường đi lượn lên xuống và dốc dần lên, tính theo phần trăm của khung. Càng nhiều ải thì càng trải rộng ra hai mép. */
const ROUTE = { top: 26, bottom: 76, wave: 13, edge: 8, spread: 7, crowded: 5 } as const;

function pointAt(index: number, count: number): Point {
  if (count === 1) return { x: 50, y: 48 };
  const edge = ROUTE.edge + ROUTE.spread * Math.max(0, ROUTE.crowded - count);
  const along = index / (count - 1);
  // Hai ải thì chỉ có một đoạn dốc, lượn thêm sẽ kéo chúng về ngang nhau.
  const wave = count === 2 ? 0 : index % 2 === 0 ? ROUTE.wave : -ROUTE.wave;
  const low = ROUTE.bottom - ROUTE.wave;
  const high = ROUTE.top + ROUTE.wave;
  return { x: edge + along * (100 - edge * 2), y: low + (high - low) * along + wave };
}

const pathThrough = (points: readonly Point[]): string => points.map(({ x, y }, index) => {
  if (index === 0) return `M${x} ${y}`;
  const from = points[index - 1];
  const middle = (from.x + x) / 2;
  return `C${middle} ${from.y} ${middle} ${y} ${x} ${y}`;
}).join('');

export function StageRoute({ strings, save, stages, shown, suggested, stateOf, onShow }: StageRouteProps) {
  const points = stages.map((_, index) => pointAt(index, stages.length));
  const reached = stages.reduce((last, id, index) => (stateOf(id) === 'locked' ? last : index + 1), 0);
  return (
    <div className="stage-route">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={pathThrough(points)} />
      </svg>
      <svg className="stage-route-done" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={pathThrough(points.slice(0, reached))} />
      </svg>
      <ul>
        {stages.map((id, index) => {
          const state = stateOf(id);
          const best = fastestWin(id, save);
          return (
            <li key={id} style={{ left: `${points[index].x}%`, top: `${points[index].y}%`, '--i': index } as CSSProperties}>
              <button type="button" className="stage-node" data-stage={id} data-state={state} aria-pressed={shown === id} onClick={() => onShow(id)}>
                <i aria-hidden="true" />
                <em>{state === 'locked' ? <LockIcon label={strings.locked} /> : state === 'practice' ? '✦' : index + 1}</em>
                {state === 'new' && id === suggested && id !== shown && <span className="stage-next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3h2v2L10 16l2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2z" /></svg>{strings.nextUp}</span>}
                {state === 'won' && <span className="stage-tick" aria-hidden="true">✓</span>}
                <span className="stage-label">
                  <b>{strings.stages[id]}</b>
                  <small>{strings.stageStates[state]}{state === 'won' && best !== null && ` · ${formatTime(best)}`}</small>
                  {state === 'won' && <StageStars count={starsOf(id, save)} strings={strings} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
