/**
 * @file Mục Thôn và chế tạo của Cẩm Nang: trang bị, cường hóa, luyện đan, tiến hóa chiêu, Thể Tu, Phường thị và treo thưởng, tài khoản và bảng xếp hạng.
 * Số liệu lấy từ src/data/, tên món lấy từ locale.ts, lời giải thích ở wikiText.ts. Dùng bởi `WikiDialog`.
 */
import { ALCHEMY, PILL_IDS, PILLS } from '../../data/alchemy';
import { BODY_TIER_IDS, BODY_TIERS, BODY_REWARDS } from '../../data/bodyTree';
import { BOUNTIES, BOUNTY_IDS, BOUNTY_TIERS } from '../../data/bounties';
import { ACTIVATION_LEVELS, CRYSTAL_FUSE, ENHANCE, ENHANCE_MAX } from '../../data/enhance';
import { GEAR_BAG_SIZE, GEAR_FUSE, GEAR_GRADES, GEAR_SETS, GEAR_SLOTS, SET_REALM } from '../../data/gear';
import { LEADERBOARD } from '../../data/leaderboard';
import type { Strings } from '../../data/locale';
import { MANUAL_ELEMENTS, MANUAL_SPELLS, MANUALS } from '../../data/manuals';
import { formatNumber } from '../formatNumber';
import { nameOfSkill } from '../SkillInspector';
import { Reveal, Section } from './WikiParts';

const percent = (ratio: number): string => `${Math.round(ratio * 100)}%`;

const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));

export function WikiVillage({ strings }: { strings: Strings }) {
  const { wiki, gear, alchemy, manuals, bounties } = strings;
  const text = wiki.village;
  const refunds = ENHANCE.refundBands.map(([, refund]) => refund);
  const stagesWith = (element: string): string =>
    Object.entries(MANUALS.stages).filter(([, own]) => own === element).map(([stage]) => strings.stages[stage as keyof Strings['stages']]).join(', ');
  return (
    <Section id="village" index={7} strings={strings}>
      <Reveal>
        <h3>{gear.origin}</h3>
        <p>{fill(text.gear, { slots: GEAR_SLOTS.map((slot) => gear.slots[slot]).join(', '), grades: GEAR_GRADES.map((grade) => gear.grades[grade]).join(', '), bag: GEAR_BAG_SIZE, fuse: GEAR_FUSE.count })}</p>
        <ul className="wiki-list">
          {GEAR_SETS.map((set) => (
            <li key={set}><b>{gear.sets[set]} ({strings.craft.realms[SET_REALM[set] as 1 | 2]}):</b> {gear.setBonus[set][0]} · {gear.setBonus[set][1]}</li>
          ))}
        </ul>
      </Reveal>
      <Reveal>
        <h3>{strings.craft.tabs.enhance}</h3>
        <p>{fill(text.enhance, { max: ENHANCE_MAX, marks: ACTIVATION_LEVELS.map((level) => `+${level}`).join(', '), min: percent(ENHANCE.minRate), low: percent(Math.min(...refunds)), high: percent(Math.max(...refunds)), fuse: CRYSTAL_FUSE })}</p>
      </Reveal>
      <Reveal>
        <h3>{strings.craft.tabs.alchemy}</h3>
        <p>{fill(text.alchemy, { rate: percent(ALCHEMY.successRate), carry: ALCHEMY.carry })}</p>
        <ul className="wiki-list">
          {PILL_IDS.map((id) => (
            <li key={id}>
              <b>{alchemy.pills[id]}:</b> {alchemy.effects[id]} <i>{Object.entries(PILLS[id].materials).map(([material, count]) => `${count} ${alchemy.materials[material as keyof typeof alchemy.materials]}`).join(' + ')}, {formatNumber(PILLS[id].fee, strings)} {text.stones}</i>
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal>
        <h3>{manuals.title}</h3>
        <p>{fill(text.manuals, { cost: MANUALS.costs[0], champion: MANUALS.champion, victory: MANUALS.victory.normal, hard: MANUALS.victory.hard, perilous: MANUALS.victory.perilous, bounty: MANUALS.bounty })}</p>
        <ul className="wiki-list">
          {MANUAL_ELEMENTS.map((element) => {
            const spell = MANUAL_SPELLS[element];
            return (
              <li key={element}>
                <b>{nameOfSkill(spell, strings)} → {manuals.evolved[spell]}</b> ({strings.elements[element]}): {manuals.info[spell]} <i>{stagesWith(element)}</i>
              </li>
            );
          })}
        </ul>
      </Reveal>
      <Reveal>
        <h3>{strings.body.tab}</h3>
        <p>{fill(text.body, { foundation: BODY_REWARDS.foundation, challenge: BODY_REWARDS.challenge })}</p>
        <ul className="wiki-list">
          {BODY_TIER_IDS.map((id) => {
            const tier = strings.body.tiers[id];
            const { at, isLocked } = BODY_TIERS[id];
            return <li key={id}><b>{tier.name}</b> ({at}{isLocked ? `, ${strings.body.locked}` : ''}): {tier.grand}. {tier.grandDesc}</li>;
          })}
        </ul>
      </Reveal>
      <Reveal>
        <h3>{strings.market.name}</h3>
        <p>{fill(text.market, { hard: BOUNTY_TIERS.find((step) => step.tier === 'hard')!.claims, perilous: BOUNTY_TIERS.find((step) => step.tier === 'perilous')!.claims })}</p>
        <ul className="wiki-list">
          {BOUNTY_IDS.map((id) => (
            <li key={id}>
              <b>{bounties.names[id]}:</b> {bounties.tasks[id].replace('{count}', formatNumber(BOUNTIES[id].goal, strings))} <i>{fill(text.bounty, { stones: formatNumber(BOUNTIES[id].stones, strings), goal: formatNumber(BOUNTIES[id].goalStep, strings), step: formatNumber(BOUNTIES[id].stonesStep, strings) })}</i>
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal>
        <h3>{strings.leaderboard.title}</h3>
        <p>{fill(text.account, { size: LEADERBOARD.size })}</p>
      </Reveal>
    </Section>
  );
}
