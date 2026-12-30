/**
 * @file Khung bên phải của trang Tu luyện khi đã đột phá Trúc Cơ: phẩm, kì và tầng đang ở, phần chỉ số bậc tu đã cộng, chín bậc kèm giá, và nút trả Linh Thạch.
 * Thay `CultivationPanel` trong `CharacterDialog`. Số liệu ở `FOUNDATION_TRAINING`, việc trừ tiền ở `RunFlow.trainFoundation`.
 */
import { useEffect, useRef } from 'react';
import { CULTIVATION_PHASES } from '../data/cultivation';
import { FOUNDATION_TRAINING } from '../data/foundation';
import type { Strings } from '../data/locale';
import type { StatId } from '../data/stats';
import type { SaveData } from '../engine/core/SaveStore';
import { trainingCost } from '../engine/systems/Foundation';
import { formatNumber } from './formatNumber';
import { gradeName } from './FoundationStats';
import { StoneIcon } from './TitleAssets';

const stepName = (step: number, strings: Strings): string => strings.foundation.step
  .replace('{phase}', strings.cultivationPhases[CULTIVATION_PHASES[Math.floor(step / FOUNDATION_TRAINING.perPhase)]])
  .replace('{layer}', String((step % FOUNDATION_TRAINING.perPhase) + 1));

export function FoundationPanel({ strings, save, onTrain }: { strings: Strings; save: SaveData; onTrain: () => void }) {
  const { foundation: grade, foundationStep: step, stones } = save;
  const list = useRef<HTMLUListElement>(null);
  const opened = useRef(false);
  // Đưa bậc kế vào giữa danh sách, lúc mở bảng thì nhảy thẳng, sau mỗi lần tu thì cuộn êm.
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector<HTMLElement>('[data-next]') ?? box?.querySelector<HTMLElement>('li:last-child');
    if (!box || !row) return;
    box.scrollTo({ top: row.offsetTop - (box.clientHeight - row.offsetHeight) / 2, behavior: opened.current ? 'smooth' : 'instant' });
    opened.current = true;
  }, [step]);
  if (!grade) return null;
  const { steps, bonus } = FOUNDATION_TRAINING;
  const stats = Object.entries(bonus) as [StatId, number][];
  const percent = (value: number): string => `+${Math.round(value * 1000) / 10}%`;
  const title = strings.foundation.titles[grade] || gradeName(grade, strings);
  const isDone = step >= steps;
  const missing = isDone ? 0 : trainingCost(step) - stones;
  const label = isDone ? strings.foundation.stepsDone : missing > 0 ? strings.stonesMissing.replace('{count}', formatNumber(missing, strings)) : null;
  return (
    <aside className="stage-panel cultivation dao-panel" aria-label={strings.foundation.stepsTitle}>
      <div className="stage-info">
        <h2 key={step} aria-live="polite">
          <span>{strings.foundation.eyebrow.replace('{grade}', strings.duel.grades[grade])}</span>
          {title}
          <small>{step > 0 ? stepName(step - 1, strings) : strings.foundation.stepsNone}</small>
        </h2>
        <section>
          <h3>{step > 0 ? strings.foundation.stepsBonus : strings.foundation.stepsNext}</h3>
          <dl className="foundation-stats">
            {stats.map(([stat, add]) => (
              <div key={stat} title={strings.statLines[stat]}><dt>{strings.passiveStats[stat]}</dt><dd>{percent(add * Math.max(1, step))}</dd></div>
            ))}
          </dl>
        </section>
        <section className="foundation-ladder">
          <h3>{strings.foundation.stepsTitle}</h3>
          <ul ref={list} className="realm-steps">
            {Array.from({ length: steps }, (_, row) => (
              <li key={row} data-reached={row < step || undefined} data-next={row === step || undefined}>
                <u aria-hidden="true" />
                <span>{stepName(row, strings)}</span>
                <i>{row < step ? '✓' : <>{formatNumber(trainingCost(row), strings)} <StoneIcon /></>}</i>
                {row === step && <p>{stats.map(([stat, add]) => <b key={stat}>{percent(add)} {strings.passiveStats[stat]}</b>)}</p>}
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
