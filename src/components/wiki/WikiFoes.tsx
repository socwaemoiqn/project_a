/**
 * @file Mục Ải và yêu ma của Cẩm Nang: chọn bậc độ khó, rồi từng ải với thông số (lực chiến đề xuất, kháng, tinh anh ra lúc nào, đồ rơi) và từng quái, tinh anh, boss kèm máu, sát thương, khắc chế.
 * Số liệu lấy từ src/data/ và foeStats.ts nên tự đúng theo game; hình quái là hình trong trận do engine gửi ra (`portraits:change`). Dáng ở wiki.css.
 */
import { useState } from 'react';
import { ALCHEMY, YAO_CORE } from '../../data/alchemy';
import { ANOMALY_IDS } from '../../data/anomalies';
import { BODY_REWARDS } from '../../data/bodyTree';
import { FINALE_BOOST } from '../../data/champions';
import { SUPPRESSION } from '../../data/economy';
import type { DamageElement } from '../../data/elements';
import { isHerbStage } from '../../data/herbs';
import type { Strings } from '../../data/locale';
import { MANUALS } from '../../data/manuals';
import { STAGE_IDS, STAGES, SURVIVAL, type StageId } from '../../data/stages';
import { championsOf, maxLevelOf, minutesOf, STAGE_TIERS, TIERS, type StageTier } from '../../data/tiers';
import { WANTED } from '../../data/wanted';
import type { EnemyPortraits } from '../../engine/entities/enemyPortraits';
import { ElementSign, FoeElements } from '../ElementBadge';
import { formatNumber } from '../formatNumber';
import { describeMilestone } from '../milestoneText';
import { nameOfSkill } from '../SkillInspector';
import { advisedPower, listFoes, listRewards, MAX_DIFFICULTY, type Foe } from '../stageInfo';
import { Tabs } from '../Tabs';
import { foeNumbers, type FoeNumbers } from './foeStats';
import { Reveal, Section, Spoiler } from './WikiParts';

const REAL_STAGES: readonly StageId[] = STAGE_IDS.filter((id) => !STAGES[id].isPractice);

const percent = (ratio: number): string => `${Math.round(ratio * 100)}%`;
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

function Matchups({ label, list, strings }: { label: string; list: readonly (readonly [DamageElement, number])[]; strings: Strings }) {
  if (list.length === 0) return null;
  return (
    <p className="wiki-matchup">
      {label}
      {list.map(([element, ratio]) => (
        <span key={element} data-element={element}>
          <ElementSign element={element} strings={strings} /> {strings.elements[element]}
          {ratio > 0 && ` ${ratio > 1 ? '+' : '−'}${percent(Math.abs(ratio - 1))}`}
        </span>
      ))}
    </p>
  );
}

function FoeCard({ foe, numbers, survive, strings, portraits }: { foe: Foe; numbers: FoeNumbers; survive?: number; strings: Strings; portraits: EnemyPortraits | null }) {
  const text = strings.wiki.foes;
  const image = portraits?.[foe.key as keyof EnemyPortraits] ?? portraits?.[foe.portrait];
  const range = ([from, to]: readonly [number, number]): string => (from === to ? formatNumber(from, strings) : `${formatNumber(from, strings)} → ${formatNumber(to, strings)}`);
  return (
    <article className="wiki-foe" data-kind={foe.kind}>
      {image && <img src={image} alt="" />}
      <div>
        <small>{strings.foeKinds[foe.kind]}</small>
        <h4>{foe.name}</h4>
        <p>{foe.text}</p>
        <FoeElements elements={foe.elements} strings={strings} />
        <dl className="wiki-numbers">
          {survive === undefined && <div><dt>{text.hp}</dt><dd>{range(numbers.hp)}</dd></div>}
          {numbers.contact[1] > 0 && <div><dt>{text.contact}</dt><dd>{range(numbers.contact)}</dd></div>}
          {numbers.strike[1] > 0 && <div><dt>{text.strike}</dt><dd>{range(numbers.strike)}</dd></div>}
        </dl>
        {survive !== undefined && <p>{text.survive.replace('{seconds}', String(survive)).replace('{floor}', percent(SURVIVAL.hpFloor))}</p>}
        <Matchups label={text.strong} list={numbers.matchups.filter(([, ratio]) => ratio > 1)} strings={strings} />
        <Matchups label={text.weakened} list={numbers.matchups.filter(([, ratio]) => ratio > 0 && ratio < 1)} strings={strings} />
        <Matchups label={text.immune} list={numbers.matchups.filter(([, ratio]) => ratio === 0)} strings={strings} />
        {numbers.immuneSources.length > 0 && <p>{text.immune} {numbers.immuneSources.map((id) => strings.upgrades[id as keyof Strings['upgrades']]?.name ?? id).join(', ')}</p>}
        {numbers.isFinale && <p>{text.finale.replace('{crit}', percent(FINALE_BOOST.critResist)).replace('{dodge}', percent(FINALE_BOOST.dodge))}</p>}
      </div>
    </article>
  );
}

/** Những dòng thông tin riêng của ải ở bậc đang chọn. */
function stageFacts(stage: StageId, tier: StageTier, strings: Strings): [label: string, value: string][] {
  const text = strings.wiki.foes;
  const data = STAGES[stage];
  const minutes = minutesOf(data, tier);
  const advised = advisedPower(stage, tier);
  const names = (elements: readonly DamageElement[]): string => elements.map((element) => strings.elements[element]).join(', ');
  const traits = [
    data.resist && `${strings.stageTraits.resist} ${Object.entries(data.resist).map(([element, value]) => `${strings.elements[element as DamageElement]} ${percent(value)}`).join(', ')}`,
    data.weak && `${strings.stageTraits.weak} ${names(data.weak)}`,
    data.dodge && `${strings.stageTraits.dodge} ${percent(data.dodge)}`,
    data.healCut && `${strings.stageTraits.healCut} ${percent(data.healCut)}`,
  ].filter(Boolean).join(' · ');
  const schedule = championsOf(data, tier).map(({ at, id }) => `${clock(at * minutes * 60)} ${strings.champions[id]}`).join(' · ');
  const material = ALCHEMY.stageMaterial[stage];
  const element = MANUALS.stages[stage];
  const body = BODY_REWARDS.stages[stage];
  const drops = [
    text.dropGear.replace('{realm}', strings.craft.realms[data.gearRealm ?? 1]),
    material && text.dropMaterial.replace('{name}', strings.alchemy.materials[material]),
    data.region === ALCHEMY.earlyRecipe.region && text.dropEarlyRecipe.replace('{names}', ALCHEMY.earlyRecipe.recipes.map((id) => strings.alchemy.pills[id]).join(', ')),
    isHerbStage(stage) && text.dropHerb,
    element && text.dropManual.replace('{element}', strings.elements[element]),
    data.boss && data.gearRealm === YAO_CORE.gearRealm && text.dropYao,
  ].filter(Boolean).join(' · ');
  const rows: [string, string][] = [
    [text.length, (data.boss ? strings.wiki.minutes : strings.wiki.minutesFinale).replace('{minutes}', String(minutes))],
    [strings.wiki.maxLevel, String(maxLevelOf(data, tier))],
  ];
  if (advised) rows.push([text.advised, formatNumber(advised, strings)]);
  rows.push([text.traits, traits || text.noTraits]);
  rows.push([text.stones, `×${Math.round((data.stones ?? 1) * TIERS[tier].stones * 100) / 100}`]);
  if (schedule) rows.push([text.champions, schedule]);
  if (WANTED.stages.includes(stage)) rows.push([strings.wanted.label, text.wanted]);
  rows.push([text.drops, drops]);
  if (data.firstClear) rows.push([text.firstClear, `${formatNumber(data.firstClear, strings)}${body ? ` · ${text.bodyPoints.replace('{count}', String(body))}` : ''}`]);
  return rows;
}

export function WikiFoes({ strings, portraits }: { strings: Strings; portraits: EnemyPortraits | null }) {
  const { wiki } = strings;
  const text = wiki.foes;
  const [tier, setTier] = useState<StageTier>('normal');
  const rules = TIERS[tier];
  return (
    <Section id="foes" index={5} strings={strings}>
      <p>{strings.tiers.wiki}</p>
      <p>{strings.anomalyWiki}</p>
      <ul className="wiki-list">
        {ANOMALY_IDS.map((id) => <li key={id}><b>{strings.anomalies[id].name}:</b> {strings.anomalies[id].rule}</li>)}
      </ul>
      <p>{text.statNote}</p>
      <p>{text.suppression.replace('{normal}', percent(SUPPRESSION.normal)).replace('{hard}', percent(SUPPRESSION.hard)).replace('{perilous}', percent(SUPPRESSION.perilous))}</p>
      <Tabs tabs={STAGE_TIERS.map((id) => ({ id, label: strings.tiers.names[id] }))} active={tier} label={text.tierLabel} panelId="wiki-stages" onChange={setTier} />
      <p>{text.tierRules.replace('{hp}', String(rules.hp)).replace('{damage}', String(rules.damage)).replace('{speed}', String(rules.speed)).replace('{stones}', String(rules.stones)).replace('{xp}', String(rules.xp)).replace('{champions}', String(rules.champions))}</p>
      <div id="wiki-stages" role="tabpanel">
        {REAL_STAGES.map((stage) => {
          const { difficulty, boss, surviveSeconds } = STAGES[stage];
          const foes = listFoes(stage, strings);
          // `listFoes` xếp con cuối ải ở cuối: boss, hoặc tinh anh cuối của trận ngắn.
          const chief = foes[foes.length - 1];
          const numbersOf = foeNumbers(stage, tier);
          return (
            <Reveal key={stage}>
              <div className="wiki-stage">
                <header>
                  <h3>{strings.stages[stage]}</h3>
                  <span className="wiki-stars" role="img" aria-label={`${strings.difficulty} ${difficulty}/${MAX_DIFFICULTY}`}>
                    {'★'.repeat(difficulty)}<i>{'★'.repeat(MAX_DIFFICULTY - difficulty)}</i>
                  </span>
                </header>
                <dl className="wiki-facts">
                  {stageFacts(stage, tier, strings).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <div className="wiki-foes">
                  {foes.slice(0, -1).map((foe) => <FoeCard key={foe.key} foe={foe} numbers={numbersOf(foe)} strings={strings} portraits={portraits} />)}
                </div>
                <h4>{boss ? wiki.bossHeading : wiki.finaleHeading}</h4>
                <Spoiler strings={strings}>
                  <FoeCard foe={chief} numbers={numbersOf(chief)} survive={surviveSeconds} strings={strings} portraits={portraits} />
                </Spoiler>
                {listRewards(stage).length > 0 && <h4>{strings.rewards}</h4>}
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
      </div>
    </Section>
  );
}
