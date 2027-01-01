/**
 * @file Mục tiêu tu luyện gần nhất trên bảng tổng kết: còn bao nhiêu Linh Thạch để lên bậc kế và tới mốc đổi cách chơi kế.
 * `SummaryRewards` dùng. Giá suy từ `CULTIVATION_STEPS`; kiểu `.next-goal` trong global.css.
 */
import { CULTIVATION } from '../data/cultivation';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import { CULTIVATION_STEPS, LAST_STEP, perkStep } from '../engine/systems/Cultivation';

export function NextGoal({ strings, step, stones }: { strings: Strings; step: number; stones: number }) {
  if (step >= LAST_STEP) return null;
  const text = strings.goals;
  const nameOf = (at: number): string => strings.realmStep
    .replace('{layer}', String(CULTIVATION_STEPS[at].layer)).replace('{phase}', strings.cultivationPhases[CULTIVATION_STEPS[at].phase]);
  /** Số Linh Thạch còn thiếu để đi từ bậc đang đứng tới bậc `target`. */
  const missing = (target: number): number =>
    CULTIVATION_STEPS.slice(step + 1, target + 1).reduce((sum, row) => sum + row.cost, 0) - stones;
  const perk = CULTIVATION.perks.find(({ id }) => perkStep(id) > step);
  const lines = [{ target: step + 1, short: text.step, ready: text.stepReady, readyTouch: text.stepReadyTouch, perk: '' }];
  if (perk) lines.push({ target: perkStep(perk.id), short: text.perk, ready: text.perkReady, readyTouch: '', perk: strings.perks.names[perk.id] });
  return (
    <div className="next-goal">
      <h3>{text.title}</h3>
      {lines.map((line) => {
        const count = missing(line.target);
        const fill = (value: string): string => value.replace('{count}', formatNumber(count, strings)).replace('{name}', nameOf(line.target)).replace('{perk}', line.perk);
        return (
          <p key={line.short} data-ready={count <= 0 || undefined}>
            {count > 0 ? fill(line.short) : line.readyTouch ? (
              // Máy cảm ứng không có phím C, CSS chọn câu hợp với máy.
              <><span className="by-keys">{fill(line.ready)}</span><span className="by-touch">{fill(line.readyTouch)}</span></>
            ) : fill(line.ready)}
          </p>
        );
      })}
    </div>
  );
}
