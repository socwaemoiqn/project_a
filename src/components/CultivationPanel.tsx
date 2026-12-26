/**
 * @file Khung bên phải của trang Tu luyện: lời của Tư Đồ Nam, cảnh giới, phần chỉ số đang được cộng, ba kì của tầng đang xem kèm giá, và nút trả Linh Thạch.
 * Nằm trong `CharacterDialog`, cạnh đường leo núi `RealmRoute`. Luật và giá do `Cultivation.ts` tính rồi gửi qua `cultivation:change`; việc trừ tiền ở `RunFlow.cultivate`.
 */
import { CULTIVATION, type CultivationPhase } from '../data/cultivation';
import type { Strings } from '../data/locale';
import type { EngineEvents } from '../engine/core/EventBus';
import { StoneIcon } from './TitleAssets';
import { formatChange } from './UpgradeCardBody';

interface CultivationPanelProps {
  strings: Strings;
  state: EngineEvents['cultivation:change'];
  /** Tầng đang xem, đếm từ 1. Quá tầng cuối là cảnh giới kế tiếp. */
  shown: number;
  onRaise: () => void;
}

export function CultivationPanel({ strings, state, shown, onRaise }: CultivationPanelProps) {
  const { step, layer, phase, bonus, next, stones, steps } = state;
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
        <button type="button" className="stage-enter" aria-disabled="true">{strings.comingSoon}</button>
      </aside>
    );
  }

  const missing = next ? next.cost - stones : 0;
  const isHere = next?.layer === shown;
  const label = !next ? strings.cultivationDone
    : shown < next.layer ? strings.layerDone
      : !isHere ? strings.layerLocked.replace('{layer}', String(shown - 1))
        : missing > 0 ? strings.stonesMissing.replace('{count}', String(missing)) : null;
  return (
    <aside className="stage-panel cultivation" aria-label={strings.cultivation}>
      <div className="stage-info">
        <figure className="stage-hero">
          <span className="pearl" aria-hidden="true" />
          <figcaption><b>{strings.pearlName}</b><p>{strings.pearlLine}</p></figcaption>
        </figure>
        {/* `key` đổi theo bậc nên tên cảnh giới nảy lên mỗi lần nâng. */}
        <h2 key={step} aria-live="polite">{strings.realm}<small>{nameOf(layer, phase)}</small></h2>
        <div>
          <dl className="stage-facts"><div><dt>{strings.cultivationBonus}</dt><dd data-tone="gain">{formatChange(bonus)}</dd></div></dl>
          <div className="realm-bar" aria-hidden="true"><u style={{ transform: `scaleX(${bonus / steps[steps.length - 1].bonus})` }} /></div>
        </div>
        <section>
          <h3>{strings.realmLayer.replace('{layer}', String(shown))}{shown % CULTIVATION.milestoneEvery === 0 && ` · ${strings.layerMilestone}`}</h3>
          <ul className="realm-steps">
            {steps.filter((row) => row.layer === shown).map((row) => (
              <li key={row.step} data-reached={row.step <= step || undefined} data-next={row.step === step + 1 || undefined}>
                <u aria-hidden="true" />
                <span>{strings.cultivationPhases[row.phase]}</span>
                <b>{row.gain > 0 && formatChange(row.gain)}</b>
                <i>{row.step <= step ? '✓' : <>{row.cost} <StoneIcon /></>}</i>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="stones-total"><StoneIcon />{strings.stonesTotal}: <b>{stones}</b> {strings.stones}</p>
      <button type="button" className="stage-enter" aria-disabled={label !== null} onClick={label === null ? onRaise : undefined}>
        {label ?? <>{strings.cultivate} · {next?.cost} <StoneIcon /><span className="stage-sheen" aria-hidden="true" /></>}
      </button>
    </aside>
  );
}
