/**
 * @file Khung bên phải của trang Tu luyện: lời của Tư Đồ Nam, cảnh giới, phần chỉ số đang được cộng, ba mốc đổi cách chơi (`PerkList`), ba kì của tầng đang xem kèm giá, và nút trả Linh Thạch.
 * Vừa nâng bậc (`raise`) thì hạt ngọc bay lên viên châu (`StoneFlight`), số phần trăm chạy và Tư Đồ Nam khen một câu; nhịp ở src/data/breakthrough.ts.
 * Nằm trong `CharacterDialog`, cạnh đường leo núi `RealmRoute`. Luật và giá do `Cultivation.ts` tính rồi gửi qua `cultivation:change`; việc trừ tiền ở `RunFlow.cultivate`.
 */
import { GUARD } from '../data/characterConfig';
import { useLayoutEffect, useRef } from 'react';
import { BREAKTHROUGH } from '../data/breakthrough';
import { CULTIVATION, type CultivationPhase } from '../data/cultivation';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import type { EngineEvents } from '../engine/core/EventBus';
import { PerkList } from './PerkList';
import { StoneFlight } from './StoneFlight';
import { StoneIcon } from './TitleAssets';
import { formatChange } from './UpgradeCardBody';
import { isMotionReduced, type Raise } from './useBreakthrough';

interface CultivationPanelProps {
  strings: Strings;
  state: EngineEvents['cultivation:change'];
  /** Tầng đang xem, đếm từ 1. Quá tầng cuối là cảnh giới kế tiếp. */
  shown: number;
  /** Lần nâng vừa xong, null khi không có gì để phát. */
  raise: Raise | null;
  onRaise: () => void;
  /** Đã nhặt Thiên Nghịch Châu thì Tư Đồ Nam mới là người nói ở đầu trang. */
  hasPearl: boolean;
  /** Chuyển sang xem cảnh giới Trúc Cơ. */
  onNextRealm: () => void;
}

/** Phần trăm chạy từ số đang hiện tới số mới khi vừa nâng bậc, còn lại thì đổi ngay. Ghi thẳng vào DOM, không qua state. Trình đọc màn hình chỉ thấy số cuối. */
function CountedChange({ value, isCounting }: { value: number; isCounting: boolean }) {
  const text = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useLayoutEffect(() => {
    const show = (current: number): void => {
      shown.current = current;
      if (text.current) text.current.textContent = formatChange(current);
    };
    const from = shown.current;
    if (from === value || !isCounting || isMotionReduced()) {
      show(value);
      return;
    }
    show(from);
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const ratio = Math.min(1, (performance.now() - startedAt) / 1000 / BREAKTHROUGH.count);
      show(from + (value - from) * ratio);
      if (ratio === 1) window.clearInterval(timer);
    }, 16);
    return () => window.clearInterval(timer);
    // `isCounting` chỉ được đọc lúc số đổi: hiệu ứng tắt giữa chừng thì số vẫn chạy nốt.
  }, [value]);
  return <><span ref={text} aria-hidden="true" /><span className="visually-hidden">{formatChange(value)}</span></>;
}

export function CultivationPanel({ strings, state, shown, raise, onRaise, hasPearl, onNextRealm }: CultivationPanelProps) {
  const pearl = useRef<HTMLSpanElement>(null);
  const purse = useRef<HTMLSpanElement>(null);
  const { step, layer, phase, bonus, spirit, next, stones, steps } = state;
  const nameOf = (at: number, kind: CultivationPhase): string =>
    strings.realmStep.replace('{layer}', String(at)).replace('{phase}', strings.cultivationPhases[kind]);

  if (shown > CULTIVATION.layers) {
    return (
      <aside className="stage-panel cultivation" aria-label={strings.nextRealm}>
        <div key="next" className="stage-info">
          <figure className="stage-hero" data-kind="boss">
            <svg className="realm-bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 5 14h6l-1 8 9-13h-6z" /></svg>
          </figure>
          <h2>{strings.nextRealm}</h2>
          <p className="stage-lore">{strings.nextRealmLine}</p>
          <section>
            <h3>{strings.nextRealmNeeds}</h3>
            <ul className="realm-steps">
              {strings.nextRealmList.map((need, index) => <li key={need} data-reached={(index === 0 && !next) || undefined}><u aria-hidden="true" /><span>{need}</span></li>)}
            </ul>
          </section>
        </div>
        <button type="button" className="stage-enter" onClick={onNextRealm}>{strings.foundation.view}</button>
      </aside>
    );
  }

  const { pearlPraise } = strings;
  /** Mọi câu ông có thể nói, chồng lên nhau trong khung để đổi câu không làm khung đổi chiều cao. */
  const lines = hasPearl ? [strings.pearlLine, ...pearlPraise, strings.pearlPraiseComplete] : [strings.selfLine];
  // Đi vòng theo số bậc, nên hai lần nâng liền nhau không bao giờ trùng câu.
  const line = !raise || !hasPearl ? 0 : raise.level === 3 ? lines.length - 1 : 1 + (raise.step % pearlPraise.length);
  const missing = next ? next.cost - stones : 0;
  const isHere = next?.layer === shown;
  const label = !next ? strings.cultivationDone
    : shown < next.layer ? strings.layerDone
      : !isHere ? strings.layerLocked.replace('{layer}', String(shown - 1))
        : missing > 0 ? strings.stonesMissing.replace('{count}', formatNumber(missing, strings)) : null;
  return (
    <aside className="stage-panel cultivation" aria-label={strings.cultivation}>
      <div className="stage-info">
        <figure className="stage-hero">
          <span ref={pearl} className="pearl" aria-hidden="true">{raise && <i key={raise.step} style={{ animationDelay: `${BREAKTHROUGH.motes.seconds}s` }} />}</span>
          <figcaption><b>{hasPearl ? strings.pearlName : strings.selfName}</b><p className="pearl-lines">{lines.map((words, index) => <span key={index} data-active={index === line || undefined}>{words}</span>)}</p></figcaption>
        </figure>
        {/* `key` đổi theo bậc nên tên cảnh giới nảy lên mỗi lần nâng. */}
        <h2 key={step} aria-live="polite">{strings.realm}<small>{nameOf(layer, phase)}</small></h2>
        <div>
          <dl className="stage-facts"><div><dt>{strings.cultivationBonus}</dt><dd data-tone="gain"><CountedChange value={bonus} isCounting={raise !== null} /></dd></div><div><dt>{strings.maxSpirit}</dt><dd data-tone="gain">{GUARD.max + spirit}</dd></div></dl>
          <div className="realm-bar" aria-hidden="true"><u style={{ transform: `scaleX(${bonus / steps[steps.length - 1].bonus})` }} /></div>
        </div>
        <section>
          <h3>{strings.perks.title}</h3>
          <PerkList strings={strings} layer={layer} />
        </section>
        <section>
          <h3>{strings.realmLayer.replace('{layer}', String(shown))}{shown % CULTIVATION.milestoneEvery === 0 && ` · ${strings.layerMilestone}`}</h3>
          <ul className="realm-steps">
            {steps.filter((row) => row.layer === shown).map((row) => (
              <li key={row.step} data-reached={row.step <= step || undefined} data-next={row.step === step + 1 || undefined}>
                <u data-fresh={row.step === raise?.step || undefined} aria-hidden="true" />
                <span>{strings.cultivationPhases[row.phase]}</span>
                <b>{row.gain > 0 && formatChange(row.gain)}</b>
                <i>{row.step <= step ? '✓' : <>{formatNumber(row.cost, strings)} <StoneIcon /></>}</i>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="stones-total"><span ref={purse}><StoneIcon /></span>{strings.stonesTotal}: <b>{formatNumber(stones, strings)}</b> {strings.stones}</p>
      <button type="button" className="stage-enter" aria-disabled={label !== null} onClick={label === null ? onRaise : undefined}>
        {label ?? <>{strings.cultivate} · {next && formatNumber(next.cost, strings)} <StoneIcon /><span className="stage-sheen" aria-hidden="true" /></>}
      </button>
      <StoneFlight raise={raise} from={purse} to={pearl} />
    </aside>
  );
}
