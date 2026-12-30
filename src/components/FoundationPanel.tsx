/**
 * @file Khung bên phải của trang Tu luyện khi đã đột phá Trúc Cơ: phẩm, kì và tầng đang ở, phần chỉ số bậc tu đã cộng, chín bậc kèm giá, và nút trả Linh Thạch.
 * Thay `CultivationPanel` trong `CharacterDialog`. Số liệu ở `FOUNDATION_TRAINING`, việc trừ tiền ở `RunFlow.trainFoundation`.
 */
import { CULTIVATION_PHASES } from '../data/cultivation';
import { FOUNDATION_TRAINING } from '../data/foundation';
import type { Strings } from '../data/locale';
import type { StatId } from '../data/stats';
import type { SaveData } from '../engine/core/SaveStore';
import { trainingCost } from '../engine/systems/Foundation';
import { formatNumber } from './formatNumber';
import { foundationLabel } from './FoundationStats';
import { StoneIcon } from './TitleAssets';

const stepName = (step: number, strings: Strings): string => strings.foundation.step
  .replace('{phase}', strings.cultivationPhases[CULTIVATION_PHASES[Math.floor(step / FOUNDATION_TRAINING.perPhase)]])
  .replace('{layer}', String((step % FOUNDATION_TRAINING.perPhase) + 1));

export function FoundationPanel({ strings, save, onTrain }: { strings: Strings; save: SaveData; onTrain: () => void }) {
  const { foundation: grade, foundationStep: step, stones } = save;
  if (!grade) return null;
  const { steps, bonus } = FOUNDATION_TRAINING;
  const isDone = step >= steps;
  const missing = isDone ? 0 : trainingCost(step) - stones;
  const label = isDone ? strings.foundation.stepsDone : missing > 0 ? strings.stonesMissing.replace('{count}', formatNumber(missing, strings)) : null;
  return (
    <aside className="stage-panel cultivation" aria-label={strings.foundation.stepsTitle}>
      <div className="stage-info">
        <h2 key={step} aria-live="polite">{foundationLabel(grade, strings)}<small>{step > 0 ? stepName(step - 1, strings) : strings.foundation.stepsNone}</small></h2>
        <section>
          <h3>{step > 0 ? strings.foundation.stepsBonus : strings.foundation.stepsNext}</h3>
          <dl className="tribulation-info">
            {(Object.entries(bonus) as [StatId, number][]).map(([stat, add]) => (
              <div key={stat}><dt>{strings.passiveStats[stat]}</dt><dd>+{Math.round(add * Math.max(1, step) * 1000) / 10}%</dd></div>
            ))}
          </dl>
        </section>
        <section>
          <h3>{strings.foundation.stepsTitle}</h3>
          <ul className="realm-steps">
            {Array.from({ length: steps }, (_, row) => (
              <li key={row} data-reached={row < step || undefined} data-next={row === step || undefined}>
                <u aria-hidden="true" />
                <span>{stepName(row, strings)}</span>
                <b />
                <i>{row < step ? '✓' : <>{formatNumber(trainingCost(row), strings)} <StoneIcon /></>}</i>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="stones-total"><span><StoneIcon /></span>{strings.stonesTotal}: <b>{formatNumber(stones, strings)}</b> {strings.stones}</p>
      <button type="button" className="stage-enter" aria-disabled={label !== null} onClick={label === null ? onTrain : undefined}>
        {label ?? <>{strings.cultivate} · {formatNumber(trainingCost(step), strings)} <StoneIcon /></>}
      </button>
    </aside>
  );
}
