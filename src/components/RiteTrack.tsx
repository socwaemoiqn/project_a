/**
 * @file Thanh tiến trình tu luyện ở trang Độ kiếp của đài bế quan: mỗi tầng một đoạn, mỗi đoạn ba nấc theo kì, đánh dấu bậc đang đứng, cuối thanh là tia sét ở Tầng 9 · Hậu kì.
 * `SeclusionDialog` dùng. Số tầng và kì ở src/data/cultivation.ts, mốc độ kiếp `TRIBULATION_STEP` ở src/data/tamMa.ts, dáng ở `.rite-track` trong global.css.
 */
import { CULTIVATION, CULTIVATION_PHASES } from '../data/cultivation';
import type { Strings } from '../data/locale';
import { TRIBULATION_STEP } from '../data/tamMa';
import { CULTIVATION_STEPS } from '../engine/systems/Cultivation';

const LAYERS = Array.from({ length: CULTIVATION.layers }, (_, index) => index + 1);

export function RiteTrack({ strings, step }: { strings: Strings; step: number }) {
  const { layer, phase } = CULTIVATION_STEPS[step];
  const current = strings.realmStep.replace('{layer}', String(layer)).replace('{phase}', strings.cultivationPhases[phase]);
  const left = TRIBULATION_STEP - step;
  return (
    <div className="rite-track" role="progressbar" aria-label={strings.cultivation} aria-valuemin={0} aria-valuemax={TRIBULATION_STEP} aria-valuenow={step} aria-valuetext={current}>
      <p aria-hidden="true">
        <b>{current}</b>
        <span>{left > 0 ? strings.rite.need.replace('{left}', String(left)) : strings.rite.ready}</span>
        <b>{strings.rite.requiredValue}</b>
      </p>
      <div className="rite-bar" aria-hidden="true">
        {LAYERS.map((at) => (
          <span key={at} data-here={at === layer || undefined}>
            {CULTIVATION_PHASES.map((kind, index) => {
              const own = (at - 1) * CULTIVATION_PHASES.length + index;
              return <i key={kind} data-done={own <= step || undefined} data-now={own === step || undefined} />;
            })}
            <small>{at}</small>
          </span>
        ))}
        <svg viewBox="0 0 24 24" data-ready={left <= 0 || undefined}><path d="M13 2 5 14h6l-1 8 9-13h-6z" /></svg>
      </div>
    </div>
  );
}
