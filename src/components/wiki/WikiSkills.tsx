/**
 * @file Mục Công pháp của Cẩm Nang: chiêu bấm phím, kỹ năng thường (bảng từng cấp và dạng tối thượng) và tu vi, chia ba tab.
 * Số liệu lấy từ skills.json, upgrades.ts, unlocks.ts và `specialInfo.ts`; chiêu đang cất đi thì không hiện.
 */
import { useState } from 'react';
import type { SkillStat, Strings } from '../../data/locale';
import { isManualSpell } from '../../data/manuals';
import { SKILL_IDS, SKILLS, SLOTTED_SPECIAL_IDS, type SkillId, type SpecialSkillId } from '../../data/skills';
import { BASE_SKILL_SLOTS, isHidden, SKILL_UNLOCKS, type CollectibleId } from '../../data/unlocks';
import { PASSIVE_IDS, PASSIVES } from '../../data/upgrades';
import { ElementBadge, ElementEffect } from '../ElementBadge';
import { describeMilestone } from '../milestoneText';
import { nameOfSkill } from '../SkillInspector';
import { describeSpecial, levelNote, SPECIAL_NUMBERS } from '../specialInfo';
import { Tabs } from '../Tabs';
import { Section } from './WikiParts';

type Tab = 'special' | 'skill' | 'passive';

const specialName = (id: SpecialSkillId, strings: Strings): string => (id === 'slam' ? strings.slam : nameOfSkill(id, strings));

const SPECIALS: readonly SpecialSkillId[] = ['slam', ...SLOTTED_SPECIAL_IDS.filter((id) => !isHidden(id))];

function unlockText(id: CollectibleId, strings: Strings): string {
  const milestone = SKILL_UNLOCKS[id];
  return milestone === null || milestone === 'hidden' ? strings.wiki.atStart : describeMilestone(milestone, strings);
}

export function WikiSkills({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  const [tab, setTab] = useState<Tab>('special');
  return (
    <Section id="skills" index={3} strings={strings}>
      <Tabs
        tabs={[{ id: 'special', label: wiki.specialTab }, { id: 'skill', label: wiki.skillTab }, { id: 'passive', label: wiki.passiveTab }]}
        active={tab} label={wiki.sections.skills.name} panelId="wiki-arts" onChange={setTab}
      />
      <div id="wiki-arts" role="tabpanel" className="wiki-arts" key={tab}>
        {tab === 'special' && <Specials strings={strings} />}
        {tab === 'skill' && <Skills strings={strings} />}
        {tab === 'passive' && <Passives strings={strings} />}
      </div>
    </Section>
  );
}

function Picker<T extends string>({ ids, active, name, source, onPick, strings }: {
  ids: readonly T[]; active: T; name: (id: T) => string; source: (id: T) => SpecialSkillId | SkillId; onPick: (id: T) => void; strings: Strings;
}) {
  return (
    <div className="wiki-picker">
      {ids.map((id) => (
        <button key={id} type="button" aria-pressed={id === active} onClick={() => onPick(id)}>
          <span>{name(id)}</span><ElementBadge source={source(id)} strings={strings} />
        </button>
      ))}
    </div>
  );
}

function Specials({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  const [id, setId] = useState<SpecialSkillId>('slam');
  const numbers = id === 'slam' ? undefined : SPECIAL_NUMBERS[id];
  return (
    <>
      <p>{wiki.specialIntro}</p>
      <div className="wiki-browser">
        <Picker ids={SPECIALS} active={id} name={(item) => specialName(item, strings)} source={(item) => item} onPick={setId} strings={strings} />
        <article key={id} className="wiki-detail">
          <h4>{specialName(id, strings)}</h4>
          <ElementBadge source={id} strings={strings} />
          <p>{describeSpecial(id, strings)}</p>
          {levelNote(id, strings) && <p>{levelNote(id, strings)}</p>}
          {id === 'slam' && <p>{strings.qSkinsNote}</p>}
          {isManualSpell(id) && <p><b>{wiki.evolved}, {strings.manuals.evolved[id]}:</b> {strings.manuals.info[id]}</p>}
          <ElementEffect source={id} strings={strings} />
          <dl>
            {numbers && <div><dt>{wiki.cooldown}</dt><dd>{wiki.seconds.replace('{seconds}', String(numbers.cooldown))}</dd></div>}
            {numbers?.damage !== undefined && <div><dt>{wiki.damage}</dt><dd>{numbers.damage}</dd></div>}
            <div><dt>{wiki.howToGet}</dt><dd>{id === 'slam' ? wiki.alwaysOn : unlockText(id as CollectibleId, strings)}</dd></div>
          </dl>
        </article>
      </div>
    </>
  );
}

const STATS: readonly SkillStat[] = ['damage', 'cooldown', 'count', 'pierce', 'radius', 'width', 'burn', 'chain', 'rings', 'echoes'];

function Skills({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  const [id, setId] = useState<SkillId>(SKILL_IDS[0]);
  const { levels, ultimate } = SKILLS[id];
  const rows = [...levels, ultimate.stats] as readonly Partial<Record<SkillStat, number>>[];
  const columns = STATS.filter((stat) => rows.some((row) => row[stat] !== undefined));
  return (
    <>
      <p>{wiki.skillIntro.replaceAll('{base}', String(BASE_SKILL_SLOTS))}</p>
      <div className="wiki-browser">
        <Picker ids={SKILL_IDS} active={id} name={(item) => strings.upgrades[item].name} source={(item) => item} onPick={setId} strings={strings} />
        <article key={id} className="wiki-detail">
          <h4>{strings.upgrades[id].name}</h4>
          <ElementBadge source={id} strings={strings} />
          <p>{strings.upgrades[id].text}</p>
          <ElementEffect source={id} strings={strings} />
          <div className="wiki-table">
            <table>
              <thead><tr><th>{wiki.levelColumn}</th>{columns.map((stat) => <th key={stat}>{strings.skillStats[stat]}</th>)}</tr></thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index} data-ultimate={index === levels.length || undefined}>
                    <th>{index === levels.length ? strings.ultimate : index + 1}</th>
                    {columns.map((stat) => <td key={stat}>{row[stat] ?? '–'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="wiki-ultimate">
            <b>{strings.ultimates[id].name}</b>
            <p>{strings.ultimates[id].text}</p>
            <small>{wiki.ultimateNeeds}: {strings.upgrades[ultimate.passive].name}</small>
          </div>
          <dl><div><dt>{wiki.howToGet}</dt><dd>{unlockText(id, strings)}</dd></div></dl>
        </article>
      </div>
    </>
  );
}

function Passives({ strings }: { strings: Strings }) {
  const { wiki } = strings;
  return (
    <>
      <p>{wiki.passiveIntro}</p>
      <div className="wiki-grid">
        {PASSIVE_IDS.map((id) => {
          const { perLevel, maxLevel } = PASSIVES[id];
          // Hồi máu tính theo bội số của mức gốc, nên mỗi cấp cũng ghi là +100%.
          const amount = `${perLevel > 0 ? '+' : ''}${Math.round(perLevel * 100)}%`;
          return (
            <article key={id} className="wiki-card">
              <h4>{strings.upgrades[id].name}</h4>
              <p>{strings.upgrades[id].text}</p>
              <small>{wiki.passiveLine.replace('{amount}', amount).replace('{max}', String(maxLevel))}</small>
            </article>
          );
        })}
      </div>
    </>
  );
}
