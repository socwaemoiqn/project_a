/**
 * @file Đường leo núi của trang Tu luyện: mỗi tầng Ngưng Khí một hình thoi có ba kì, trên đỉnh là Trúc Cơ còn khoá, nhân vật đứng ở tầng hiện tại.
 * `CharacterDialog` đặt nó ngay trên tranh nền, chỗ đứng ở `CHARACTER_SCREEN.route`. Vừa lên bậc (`raise`) thì phát vòng sáng và chữ nổi;
 * sang tầng mới thì đoạn đường sáng dần, nhân vật nhảy sang rồi mới tới vòng sáng và cột sáng; bậc cuối thì đỉnh núi sáng lên. Nhịp ở src/data/breakthrough.ts, dáng ở các class `realm-` trong global.css.
 */
import type { CSSProperties } from 'react';
import { BREAKTHROUGH } from '../data/breakthrough';
import type { SpriteSheetPreset } from '../data/characterConfig';
import { CHARACTER_SCREEN } from '../data/characterScreen';
import { CULTIVATION, CULTIVATION_PHASES } from '../data/cultivation';
import type { Strings } from '../data/locale';
import type { EngineEvents } from '../engine/core/EventBus';
import { IdleSprite } from './IdleSprite';
import { LockIcon } from './TitleAssets';
import { formatChange } from './UpgradeCardBody';
import { useLifetime, type Raise } from './useBreakthrough';

interface RealmRouteProps {
  strings: Strings;
  state: EngineEvents['cultivation:change'];
  /** Tầng đang xem, đếm từ 1. Quá tầng cuối là cảnh giới kế tiếp. */
  shown: number;
  /** Lần nâng vừa xong, null khi không có gì để phát. */
  raise: Raise | null;
  sheet: SpriteSheetPreset | undefined;
  onShow: (layer: number) => void;
}

const { route: ROUTE } = CHARACTER_SCREEN;

const startAt = (index: number): string => `M${ROUTE[index][0]} ${ROUTE[index][1]}`;
/** Đoạn cong từ chỗ đứng trước tới chỗ này. */
const curveTo = (index: number): string => {
  const [x, y] = ROUTE[index];
  const [fromX, fromY] = ROUTE[index - 1];
  const middle = (fromY + y) / 2;
  return `C${fromX} ${middle} ${x} ${middle} ${x} ${y}`;
};
const pathThrough = (count: number): string => ROUTE.slice(0, count).map((_, index) => (index === 0 ? startAt(0) : curveTo(index))).join('');

/** Đoạn đường vào tầng này hé ra đúng chiều đi, có đoạn sang phải, có đoạn sang trái: phần cắt ở hai mép lúc bắt đầu và lúc xong. */
const wipeInto = (layer: number): CSSProperties => {
  const [from] = ROUTE[layer - 2];
  const [to] = ROUTE[layer - 1];
  const insets = to >= from
    ? { '--right': `${100 - from}%`, '--right-end': `${100 - to}%` }
    : { '--left': `${from}%`, '--left-end': `${to}%` };
  return { ...insets, animationDuration: `${BREAKTHROUGH.path}s` } as CSSProperties;
};

const placeOf = (layer: number): CSSProperties => ({ '--x': ROUTE[layer - 1][0], '--y': ROUTE[layer - 1][1] } as CSSProperties);

/** Chữ nổi trên đầu nhân vật khi lên kì. Tên cảnh giới ở khung bên phải đã có `aria-live`, nên ở đây chỉ để nhìn. */
function RaiseText({ children }: { children: string }) {
  if (!useLifetime(BREAKTHROUGH.float)) return null;
  return <b>✦ {children}</b>;
}

export function RealmRoute({ strings, state: { step, layer: current, phase, next, steps }, shown, raise, sheet, onShow }: RealmRouteProps) {
  const isNewLayer = raise?.level === 2 && current > 1;
  const phases = CULTIVATION_PHASES.length;
  return (
    <div className="realm-route">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={pathThrough(ROUTE.length)} />
        <path className="realm-done" d={pathThrough(isNewLayer ? current - 1 : current)} />
      </svg>
      {isNewLayer && (
        <svg className="realm-fresh" viewBox="0 0 100 100" preserveAspectRatio="none" style={wipeInto(current)} aria-hidden="true">
          <path className="realm-glow" d={startAt(current - 2) + curveTo(current - 1)} />
          <path className="realm-done" d={startAt(current - 2) + curveTo(current - 1)} />
        </svg>
      )}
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
                {isEnd && raise?.level === 3 && <s aria-hidden="true" />}
                <i aria-hidden="true" />
                <em>{isEnd ? <LockIcon label={strings.locked} /> : layer}</em>
                {isEnd ? <b className="realm-end">{strings.nextRealm}</b> : (
                  <span className="realm-phases" aria-hidden="true">
                    {CULTIVATION_PHASES.map((kind, offset) => <u key={kind} data-reached={index * phases + offset <= step || undefined} data-fresh={index * phases + offset === raise?.step || undefined} />)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {sheet && <div className="realm-walker" data-hop={isNewLayer || undefined} style={placeOf(current)} aria-hidden="true"><IdleSprite sheet={sheet} /></div>}
      {raise && (
        <div
          key={raise.step} className="realm-raise" data-level={raise.level} data-layer-up={isNewLayer || undefined} aria-hidden="true"
          style={{ ...placeOf(current), '--arrive': `${isNewLayer ? BREAKTHROUGH.arrive : 0}s`, '--float': `${BREAKTHROUGH.float}s` } as CSSProperties}
        >
          <i /><i /><u />
          {raise.level === 1 && (
            <RaiseText>{`${strings.realmStep.replace('{layer}', String(current)).replace('{phase}', strings.cultivationPhases[phase])} (${formatChange(steps[step].gain)})`}</RaiseText>
          )}
        </div>
      )}
    </div>
  );
}
