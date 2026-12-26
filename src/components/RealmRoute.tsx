/**
 * @file Đường leo núi của trang Tu luyện: mỗi tầng Ngưng Khí một hình thoi có ba kì, trên đỉnh là Trúc Cơ còn khoá, nhân vật đứng ở tầng hiện tại.
 * `CharacterDialog` đặt nó ngay trên tranh nền, chỗ đứng ở `CHARACTER_SCREEN.route`. Vừa lên bậc thì phát vòng sáng, sang tầng mới thêm cột sáng. Dáng ở các class `realm-` trong global.css.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { SpriteSheetPreset } from '../data/characterConfig';
import { CHARACTER_SCREEN } from '../data/characterScreen';
import { CULTIVATION, CULTIVATION_PHASES } from '../data/cultivation';
import type { Strings } from '../data/locale';
import type { EngineEvents } from '../engine/core/EventBus';
import { IdleSprite } from './IdleSprite';
import { LockIcon } from './TitleAssets';

interface RealmRouteProps {
  strings: Strings;
  state: EngineEvents['cultivation:change'];
  /** Tầng đang xem, đếm từ 1. Quá tầng cuối là cảnh giới kế tiếp. */
  shown: number;
  sheet: SpriteSheetPreset | undefined;
  onShow: (layer: number) => void;
}

const { route: ROUTE } = CHARACTER_SCREEN;

const pathThrough = (count: number): string => ROUTE.slice(0, count).map(([x, y], index) => {
  if (index === 0) return `M${x} ${y}`;
  const [fromX, fromY] = ROUTE[index - 1];
  const middle = (fromY + y) / 2;
  return `C${fromX} ${middle} ${x} ${middle} ${x} ${y}`;
}).join('');

const placeOf = (layer: number): CSSProperties => ({ '--x': ROUTE[layer - 1][0], '--y': ROUTE[layer - 1][1] } as CSSProperties);

export function RealmRoute({ strings, state: { step, layer: current, next }, shown, sheet, onShow }: RealmRouteProps) {
  /** Bậc vừa lên trong lúc bảng đang mở, để phát hiệu ứng đúng một lần. */
  const [raised, setRaised] = useState<number | null>(null);
  const before = useRef(step);
  useEffect(() => {
    if (step === before.current + 1) setRaised(step);
    before.current = step;
  }, [step]);

  const phases = CULTIVATION_PHASES.length;
  return (
    <div className="realm-route">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={pathThrough(ROUTE.length)} />
        <path className="realm-done" d={pathThrough(current)} />
      </svg>
      <ol>
        {ROUTE.map((_, index) => {
          const layer = index + 1;
          const isEnd = layer > CULTIVATION.layers;
          const state = layer < current || (!next && !isEnd) ? 'won' : layer === current ? 'new' : 'locked';
          return (
            <li key={layer} style={{ ...placeOf(layer), '--i': index } as CSSProperties} data-end={isEnd || undefined} data-milestone={(!isEnd && layer % CULTIVATION.milestoneEvery === 0) || undefined}>
              <button
                type="button" className="stage-node" data-layer={layer} data-state={state} data-next={state === 'new' || undefined}
                aria-pressed={shown === layer} aria-label={isEnd ? strings.nextRealm : strings.realmLayer.replace('{layer}', String(layer))} onClick={() => onShow(layer)}
              >
                <i aria-hidden="true" />
                <em>{isEnd ? <LockIcon label={strings.locked} /> : layer}</em>
                {isEnd ? <b className="realm-end">{strings.nextRealm}</b> : (
                  <span className="realm-phases" aria-hidden="true">
                    {CULTIVATION_PHASES.map((phase, offset) => <u key={phase} data-reached={index * phases + offset <= step || undefined} />)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {sheet && <div className="realm-walker" style={placeOf(current)} aria-hidden="true"><IdleSprite sheet={sheet} /></div>}
      {raised !== null && (
        <div key={raised} className="realm-raise" data-layer-up={raised % phases === 0 || undefined} style={placeOf(Math.floor(raised / phases) + 1)} aria-hidden="true"><i /><i /><u /></div>
      )}
    </div>
  );
}
