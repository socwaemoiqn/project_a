/**
 * @file Ba mục đầu của Cẩm Nang: Nhập môn, Điều khiển (bàn phím bấm được) và Trong trận (vòng chơi, giữ mạng, thẻ, rương, vật phẩm, Thẻ Nghịch Thiên, Cơ Duyên).
 * Danh sách phím lấy từ `controlList`, tỉ lệ rương và thẻ Cơ Duyên lấy từ src/data/, nên luôn khớp với game.
 */
import { BOON_IDS, BOONS, CO_DUYEN } from '../../data/boons';
import { CHEST_TIERS } from '../../data/chests';
import { ENCOUNTER_IDS, ENCOUNTER_PLAN, ENCOUNTERS } from '../../data/encounters';
import { ITEM_IDS } from '../../data/items';
import type { Strings } from '../../data/locale';
import { PACT_IDS, PACT_LIMIT } from '../../data/upgrades';
import { fill } from '../EncounterBanner';
import { KeyBoard, KeyList } from '../KeyGuide';
import { pactLines } from '../UpgradeCardBody';
import { CardRow, Reveal, Section } from './WikiParts';

export function WikiStart({ strings }: { strings: Strings }) {
  return (
    <Section id="start" index={0} strings={strings}>
      <ol className="wiki-path">
        {strings.wiki.steps.map(({ title, text }, index) => (
          <li key={title}>
            <Reveal delay={index * 60}>
              <article className="wiki-card">
                <h4>{title}</h4>
                <p>{text}</p>
              </article>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function WikiControls({ strings }: { strings: Strings }) {
  return (
    <Section id="controls" index={1} strings={strings}>
      <Reveal><KeyBoard strings={strings} /></Reveal>
      <Reveal><KeyList rows={strings.controlList} /></Reveal>
    </Section>
  );
}

const percent = (ratio: number): string => `${Math.round(ratio * 100)}%`;

export function WikiBattle({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  return (
    <Section id="battle" index={2} strings={strings}>
      <h3>{wiki.loopTitle}</h3>
      <div className="wiki-loop"><CardRow cards={wiki.loop} numbered /></div>
      <h3>{wiki.survivalTitle}</h3>
      <div className="wiki-survival"><CardRow cards={wiki.survival} /></div>
      <h3>{strings.extreme}</h3>
      <Reveal><p>{strings.extremeHint}</p></Reveal>
      <h3>{wiki.eventsTitle}</h3>
      <Reveal>
        <p>{wiki.eventsNote.replace('{events}', String(ENCOUNTER_PLAN.events)).replace('{missions}', String(ENCOUNTER_PLAN.missions)).replace('{chance}', percent(ENCOUNTER_PLAN.chance))}</p>
        <ul className="wiki-list">
          {ENCOUNTER_IDS.map((id) => <li key={id}><b>{strings.encounters[id].name}:</b> {fill(strings.encounters[id].rule, ENCOUNTERS[id])}</li>)}
        </ul>
      </Reveal>
      <h3>{wiki.cardsTitle}</h3>
      <CardRow cards={wiki.cards} />
      <div className="wiki-two">
        <Reveal>
          <h3>{wiki.chestsTitle}</h3>
          <ul className="wiki-chests">
            {CHEST_TIERS.map(({ id, chance, upgrades, color }) => (
              <li key={id} style={{ borderColor: color }}>
                <b style={{ color }}>{strings.chestTiers[id]}</b>
                <span>{upgrades} {strings.chestUpgrades}</span>
                <em>{percent(chance)}</em>
              </li>
            ))}
          </ul>
          <p>{wiki.chestsNote}</p>
        </Reveal>
        <Reveal delay={120}>
          <h3>{wiki.itemsTitle}</h3>
          <ul className="wiki-list">{ITEM_IDS.map((id) => <li key={id}>{wiki.items[id]}</li>)}</ul>
        </Reveal>
      </div>
      <h3>{wiki.pactTitle}</h3>
      <Reveal><p>{wiki.pactText.replace('{limit}', String(PACT_LIMIT))}</p></Reveal>
      <div className="wiki-grid">
        {PACT_IDS.map((id, index) => (
          <Reveal key={id} delay={(index % 4) * 60}>
            <article className="wiki-card">
              <h4>{strings.upgrades[id].name}</h4>
              <p>{strings.upgrades[id].text}</p>
              <p>{pactLines(id, strings).map(({ label, to }) => `${label} ${to}`).join(' · ')}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <h3>{wiki.boonTitle}</h3>
      <Reveal><p>{wiki.boonText.replace('{chance}', percent(CO_DUYEN.chance))}</p></Reveal>
      <div className="wiki-grid wiki-boons">
        {BOON_IDS.map((id, index) => (
          <Reveal key={id} delay={(index % 4) * 60}>
            <article className="wiki-card" data-tier={BOONS[id].tier}>
              <small>{strings.boonTiers[BOONS[id].tier]}</small>
              <h4>{strings.boons[id].name}</h4>
              <p>{strings.boons[id].text}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
