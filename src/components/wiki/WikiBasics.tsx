/**
 * @file Ba mục đầu của Cẩm Nang: Nhập môn, Điều khiển (bàn phím bấm được) và Trong trận (vòng chơi, giữ mạng, thẻ, rương, vật phẩm, Thẻ Nghịch Thiên, Cơ Duyên).
 * Danh sách phím lấy từ `controlList`, tỉ lệ rương và thẻ Cơ Duyên lấy từ src/data/, nên luôn khớp với game.
 */
import { useState } from 'react';
import { BOON_IDS, BOONS, CO_DUYEN } from '../../data/boons';
import { CHEST_TIERS } from '../../data/chests';
import { ITEM_IDS } from '../../data/items';
import type { Strings } from '../../data/locale';
import { PACT_IDS, PACT_LIMIT } from '../../data/upgrades';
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

/** Phím trên bàn phím minh hoạ. `row` là dòng trong `controlList` nói về phím đó. */
const KEY_ROWS: readonly (readonly { label: string; row?: number; wide?: number }[])[] = [
  [{ label: 'Esc', row: 10 }, { label: '1' }, { label: '2' }, { label: '3' }, { label: '4' }, { label: '5' }],
  [{ label: 'Tab', row: 9, wide: 1.5 }, { label: 'Q', row: 3 }, { label: 'W', row: 0 }, { label: 'E', row: 4 }, { label: 'R', row: 5 }, { label: 'T' }, { label: 'Y' }, { label: 'U', row: 4 }, { label: 'I', row: 6 }, { label: 'O', row: 5 }],
  [{ label: 'Caps', wide: 1.75 }, { label: 'A', row: 0 }, { label: 'S', row: 0 }, { label: 'D', row: 0 }, { label: 'F', row: 7 }, { label: 'G' }, { label: 'H' }, { label: 'J', row: 1 }, { label: 'K', row: 2 }, { label: 'L', row: 3 }],
  [{ label: 'Shift', row: 6, wide: 2.25 }, { label: 'Z' }, { label: 'X' }, { label: 'C', row: 8 }, { label: 'V' }, { label: 'B' }, { label: 'N' }, { label: 'M' }],
  [{ label: 'Space', row: 3, wide: 6 }],
];
const MOUSE = [{ side: 'left', row: 1 }, { side: 'right', row: 2 }] as const;

export function WikiControls({ strings }: { strings: Strings }) {
  const [row, setRow] = useState(0);
  const [keys, action] = strings.controlList[row] ?? strings.controlList[0];
  const pick = (next: number) => ({ onPointerEnter: () => setRow(next), onFocus: () => setRow(next), onClick: () => setRow(next) });
  return (
    <Section id="controls" index={1} strings={strings}>
      <Reveal>
        <div className="wiki-controls">
          <div className="wiki-keyboard">
            {KEY_ROWS.map((line, index) => (
              <div key={index} className="wiki-keyrow">
                {line.map(({ label, row: target, wide = 1 }) => target === undefined
                  ? <span key={label} className="wiki-key" style={{ flexGrow: wide }} aria-hidden="true">{label}</span>
                  : <button key={label} type="button" className="wiki-key" style={{ flexGrow: wide }} data-on={target === row || undefined} {...pick(target)}>{label}</button>)}
              </div>
            ))}
          </div>
          <div className="wiki-mouse" aria-label={strings.wiki.mouse}>
            {MOUSE.map(({ side, row: target }) => (
              <button key={side} type="button" data-side={side} data-on={target === row || undefined} aria-label={strings.controlList[target]?.[0]} {...pick(target)} />
            ))}
            <span>{strings.wiki.mouse}</span>
          </div>
          <p className="wiki-keyinfo" aria-live="polite"><kbd key={keys}>{keys}</kbd><span>{action}</span></p>
          <small>{strings.wiki.keyHint}</small>
        </div>
      </Reveal>
      <Reveal>
        <dl className="wiki-keylist">
          {strings.controlList.map(([name, text]) => <div key={name}><dt><kbd>{name}</kbd></dt><dd>{text}</dd></div>)}
        </dl>
      </Reveal>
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
