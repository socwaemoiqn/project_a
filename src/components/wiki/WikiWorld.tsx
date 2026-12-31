/**
 * @file Ba mục cuối của Cẩm Nang: Ngũ hành (vòng khắc chế bấm được), Ải và yêu ma, Tu luyện và Bí quyết.
 * Hệ, khắc chế, quái, phần thưởng và giá tu luyện lấy từ src/data/; hình quái là hình trong trận do engine gửi ra (`portraits:change`).
 */
import { ANOMALY_IDS } from '../../data/anomalies';
import { useState } from 'react';
import { REACTIONS } from '../../data/afflictions';
import { CHALLENGE_IDS } from '../../data/challenges';
import { CULTIVATION } from '../../data/cultivation';
import { STONES } from '../../data/economy';
import { COUNTERS, type DamageElement } from '../../data/elements';
import { FIVE_FIST_REACH, FIVE_FORMATION } from '../../data/fiveElements';
import type { Strings } from '../../data/locale';
import { STAGE_IDS, STAGES, type StageId } from '../../data/stages';
import type { EnemyPortraits } from '../../engine/entities/enemyPortraits';
import { CULTIVATION_STEPS } from '../../engine/systems/Cultivation';
import { ElementCounters, ElementEffect, ElementSign, FoeElements } from '../ElementBadge';
import { describeReward } from '../challengeText';
import { formatNumber } from '../formatNumber';
import { describeMilestone } from '../milestoneText';
import { nameOfSkill } from '../SkillInspector';
import { listFoes, listRewards, MAX_DIFFICULTY, type Foe } from '../stageInfo';
import { WikiFoundation } from './WikiFoundation';
import { Reveal, Section, Spoiler } from './WikiParts';

/** Một chiêu hoặc kỹ năng đại diện cho hệ, để dùng lại các dòng mô tả hiệu ứng. */
const SAMPLE = { metal: 'ngu_kiem', wood: 'thanh_lien', water: 'iceSpikes', fire: 'fireSnake', earth: 'dia_liet' } as const;
type Phase = keyof typeof SAMPLE;
/** Thứ tự tương sinh quanh vòng tròn, nên mũi tên khắc vẽ thành ngôi sao năm cánh. */
const WHEEL: readonly Phase[] = ['metal', 'water', 'wood', 'fire', 'earth'];

const spot = (index: number): { x: number; y: number } => {
  const angle = (index / WHEEL.length) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + Math.cos(angle) * 38, y: 50 + Math.sin(angle) * 38 };
};

export function WikiElements({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  const [element, setElement] = useState<Phase>('metal');
  const beaten = COUNTERS[element] as DamageElement;
  const beater = WHEEL.find((other) => COUNTERS[other] === element) as DamageElement;
  return (
    <Section id="elements" index={4} strings={strings}>
      <Reveal>
        <div className="wiki-elements">
          <div className="wiki-wheel">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="38" />
              {WHEEL.map((from, index) => {
                const start = spot(index);
                const end = spot(WHEEL.indexOf(COUNTERS[from] as Phase));
                // Chừa hai đầu để mũi tên không chui dưới nút.
                const at = (t: number) => ({ x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t });
                const tail = at(0.15);
                const head = at(0.83);
                const angle = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
                return (
                  <g key={from} data-element={from} data-on={from === element || undefined}>
                    <line x1={tail.x} y1={tail.y} x2={head.x} y2={head.y} />
                    <path d="M0 0L-4 -2.4L-4 2.4Z" transform={`translate(${head.x} ${head.y}) rotate(${angle})`} />
                  </g>
                );
              })}
            </svg>
            {WHEEL.map((id, index) => (
              <button key={id} type="button" data-element={id} aria-pressed={id === element} style={{ left: `${spot(index).x}%`, top: `${spot(index).y}%` }} onClick={() => setElement(id)}>
                {strings.elements[id]}
              </button>
            ))}
          </div>
          <article key={element} className="wiki-detail" data-element={element}>
            <h4><ElementSign element={element} strings={strings} /> {strings.elements[element]}</h4>
            <p>{wiki.beats}: <b data-element={beaten}>{strings.elements[beaten]}</b> · {wiki.beatenBy}: <b data-element={beater}>{strings.elements[beater]}</b></p>
            <ElementCounters source={SAMPLE[element]} strings={strings} />
            <ElementEffect source={SAMPLE[element]} strings={strings} />
            <small>{wiki.wheelHint}</small>
          </article>
        </div>
      </Reveal>
      <div className="wiki-two">
        <Reveal>
          <h3>{wiki.reactionsTitle}</h3>
          <ul className="wiki-list">
            <li>{strings.reactions.toxicBlast.replace('{stacks}', String(REACTIONS.toxicBlast.stacks)).replace('{seconds}', String(REACTIONS.toxicBlast.seconds))}</li>
            <li>{strings.reactions.shatter.replace('{stacks}', String(REACTIONS.shatter.stacks)).replace('{ratio}', String(Math.round(REACTIONS.shatter.ratio * 100)))}</li>
          </ul>
          <h3>{strings.nguHanh}</h3>
          <p>{wiki.fiveText.replace('{seconds}', FIVE_FORMATION.intervals.slice(0, 5).join(', ')).replace('{last}', String(FIVE_FORMATION.intervals[5])).replace('{reach}', String(Math.round((FIVE_FIST_REACH - 1) * 100)))}</p>
        </Reveal>
        <Reveal delay={120}>
          <h3>{wiki.outsideWheel}</h3>
          <p>{wiki.outsideText}</p>
        </Reveal>
      </div>
    </Section>
  );
}

function FoeCard({ foe, strings, portraits }: { foe: Foe; strings: Strings; portraits: EnemyPortraits | null }) {
  const image = portraits?.[foe.key as keyof EnemyPortraits] ?? portraits?.[foe.portrait];
  return (
    <article className="wiki-foe" data-kind={foe.kind}>
      {image && <img src={image} alt="" />}
      <div>
        <small>{strings.foeKinds[foe.kind]}</small>
        <h4>{foe.name}</h4>
        <p>{foe.text}</p>
        <FoeElements elements={foe.elements} strings={strings} />
      </div>
    </article>
  );
}

const REAL_STAGES: readonly StageId[] = STAGE_IDS.filter((id) => !STAGES[id].isPractice);

export function WikiFoes({ strings, portraits }: { strings: Strings; portraits: EnemyPortraits | null }) {
  const { wiki } = strings;
  return (
    <Section id="foes" index={5} strings={strings}>
      <p>{strings.tiers.wiki}</p>
      <p>{strings.anomalyWiki}</p>
      <ul className="wiki-list">
        {ANOMALY_IDS.map((id) => <li key={id}><b>{strings.anomalies[id].name}:</b> {strings.anomalies[id].rule}</li>)}
      </ul>
      {REAL_STAGES.map((stage) => {
        const { difficulty, durationMinutes, maxLevel, boss } = STAGES[stage];
        const foes = listFoes(stage, strings);
        // `listFoes` xếp con cuối ải ở cuối: boss, hoặc tinh anh cuối của trận ngắn.
        const chief = foes[foes.length - 1];
        return (
          <Reveal key={stage}>
            <div className="wiki-stage">
              <header>
                <h3>{strings.stages[stage]}</h3>
                <span className="wiki-stars" role="img" aria-label={`${strings.difficulty} ${difficulty}/${MAX_DIFFICULTY}`}>
                  {'★'.repeat(difficulty)}<i>{'★'.repeat(MAX_DIFFICULTY - difficulty)}</i>
                </span>
                <span>{(boss ? wiki.minutes : wiki.minutesFinale).replace('{minutes}', String(durationMinutes))} · {wiki.maxLevel} {maxLevel}</span>
              </header>
              <div className="wiki-foes">
                {foes.slice(0, -1).map((foe) => <FoeCard key={foe.key} foe={foe} strings={strings} portraits={portraits} />)}
              </div>
              <h4>{boss ? wiki.bossHeading : wiki.finaleHeading}</h4>
              <Spoiler strings={strings}>
                <FoeCard foe={chief} strings={strings} portraits={portraits} />
              </Spoiler>
              <h4>{strings.rewards}</h4>
              <ul className="wiki-list">
                {listRewards(stage).map(({ milestone, skills, stages }) => (
                  <li key={milestone}>
                    <b>{describeMilestone(milestone, strings)}:</b>{' '}
                    {[...skills.map((id) => nameOfSkill(id, strings)), ...stages.map((id) => strings.stages[id])].join(', ')}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        );
      })}
    </Section>
  );
}

const percent = (ratio: number): string => `${Math.round(ratio * 1000) / 10}%`;

export function WikiGrowth({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  const layers = Array.from({ length: CULTIVATION.layers }, (_, index) => {
    const steps = CULTIVATION_STEPS.filter((step) => step.layer === index + 1);
    return { layer: index + 1, cost: steps.reduce((sum, step) => sum + step.cost, 0), bonus: steps.at(-1)?.bonus ?? 0 };
  });
  const most = Math.max(...layers.map(({ bonus }) => bonus));
  return (
    <Section id="growth" index={6} strings={strings}>
      <h3>{strings.challenges.tab}</h3>
      <p>{strings.challenges.rules}</p>
      <ul className="wiki-list">
        {CHALLENGE_IDS.map((id) => <li key={id}><b>{strings.challenges.names[id]}:</b> {strings.challenges.goals[id]} <i>{describeReward(id, strings)}</i></li>)}
      </ul>
      <h3>{wiki.stonesTitle}</h3>
      <div className="wiki-grid wiki-stones">
        {(['minion', 'elite', 'champion', 'boss'] as const).map((rank, index) => (
          <Reveal key={rank} delay={index * 80}>
            <article className="wiki-card"><b>{Math.round(STONES.perKill[rank] * STONES.gain * 10) / 10}</b><h4>{wiki.stoneSources[rank]}</h4></article>
          </Reveal>
        ))}
      </div>
      <p>{wiki.victoryBonus.replace('{percent}', percent(STONES.victory - 1))}</p>
      <h3>{wiki.realmTitle}</h3>
      <Reveal>
        <div className="wiki-table">
          <table className="wiki-realm">
            <thead><tr><th>{wiki.layerColumn}</th><th>{wiki.costColumn}</th><th>{wiki.bonusColumn}</th></tr></thead>
            <tbody>
              {layers.map(({ layer, cost, bonus }, index) => (
                <tr key={layer}>
                  <th>{layer}</th>
                  <td>{formatNumber(cost, strings)}</td>
                  <td><span className="wiki-bar" style={{ transform: `scaleX(${bonus / most})`, transitionDelay: `${index * 70}ms` }} />+{percent(bonus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>
      <WikiFoundation strings={strings} />
    </Section>
  );
}

export function WikiTips({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  const tips = (['dash', 'block', 'guard', 'champion', 'crush', 'tribulation', 'stats'] as const).map((id) => strings.tips[id]);
  return (
    <Section id="tips" index={7} strings={strings}>
      <h3>{wiki.tipsTitle}</h3>
      <ul className="wiki-list">{tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      <h3>{wiki.faqTitle}</h3>
      {wiki.faq.map(({ question, answer }) => (
        <details key={question} className="wiki-faq"><summary>{question}</summary><p>{answer}</p></details>
      ))}
    </Section>
  );
}

