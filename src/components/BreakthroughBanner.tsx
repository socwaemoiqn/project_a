/**
 * @file Biển ngang báo đột phá, hiện giữa phần tranh của trang Tu luyện khi sang tầng mới hoặc tới bậc cuối cùng. Tự tắt, bấm hoặc nhấn phím thì tắt sớm.
 * `CharacterDialog` đặt trong `.stage-body`. Biển không nhận chuột nên không chặn nút nào. Dáng ở các class `breakthrough` trong global.css, thời gian ở src/data/breakthrough.ts.
 */
import { useEffect, useState, type CSSProperties } from 'react';
import { BREAKTHROUGH } from '../data/breakthrough';
import { CHARACTER_SCREEN } from '../data/characterScreen';
import type { Strings } from '../data/locale';
import type { EngineEvents } from '../engine/core/EventBus';
import { JadeCorners } from './TitleAssets';
import { formatChange } from './UpgradeCardBody';
import { isMotionReduced, useLifetime, type Raise } from './useBreakthrough';

type Step = EngineEvents['cultivation:change']['steps'][number];

/** Tầng nằm cao hơn mức này của tranh (phần trăm, tính từ trên xuống) thì biển hiện ở phần dưới. */
const LOW_ABOVE = 60;

interface PlateProps {
  strings: Strings;
  step: Step;
  level: 2 | 3;
}

function Plate({ strings, step: { layer, phase, gain }, level }: PlateProps) {
  // Sang tầng mới thì đợi nhân vật tới nơi. Tắt chuyển động thì không có gì để đợi.
  const [delay] = useState(() => (level === 2 && !isMotionReduced() ? BREAKTHROUGH.arrive : 0));
  const seconds = BREAKTHROUGH.banner[level];
  const isAlive = useLifetime(delay + seconds);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    const options = { capture: true, signal: abort.signal };
    // Chỉ nghe chứ không chặn, nên cú bấm vẫn tới đúng nút. Phím còn giữ từ lần nâng này thì không tính.
    window.addEventListener('pointerdown', () => setIsDismissed(true), options);
    window.addEventListener('keydown', (event) => { if (!event.repeat) setIsDismissed(true); }, options);
    return () => abort.abort();
  }, []);

  if (!isAlive || isDismissed) return null;
  // Nhân vật đứng cao thì biển lùi xuống dưới, để không che chỗ vừa đột phá.
  const isLow = CHARACTER_SCREEN.route[layer - 1][1] < LOW_ABOVE;
  return (
    <div className="breakthrough-plate jade-panel" data-complete={level === 3 || undefined} data-low={isLow || undefined} style={{ '--time': `${seconds}s`, '--delay': `${delay}s` } as CSSProperties}>
      <span className="breakthrough-bagua" aria-hidden="true" />
      <b><i aria-hidden="true">✦</i> {level === 3 ? strings.breakthroughComplete : strings.breakthroughTitle} <i aria-hidden="true">✦</i></b>
      <strong>{strings.realm} · {strings.realmStep.replace('{layer}', String(layer)).replace('{phase}', strings.cultivationPhases[phase])}</strong>
      <span data-tone="gain">{formatChange(gain)} {strings.cultivationBonus}</span>
      <span className="breakthrough-sheen" aria-hidden="true" />
      <JadeCorners />
    </div>
  );
}

/** Vùng `status` luôn có sẵn, để trình đọc màn hình đọc được chữ mới thêm vào. */
export function BreakthroughBanner({ strings, raise, steps }: { strings: Strings; raise: Raise | null; steps: readonly Step[] }) {
  return (
    <div className="breakthrough" role="status">
      {raise && raise.level !== 1 && <Plate key={raise.step} strings={strings} step={steps[raise.step]} level={raise.level} />}
    </div>
  );
}
