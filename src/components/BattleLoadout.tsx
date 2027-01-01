/**
 * @file Trang Trận này của bảng Tab: những gì đã chọn trong ván (chiêu Q, E, R, kỹ năng thường, Ngũ Hành Đại Trận, tu vi, thẻ Cơ Duyên, Thẻ Nghịch Thiên, dòng kích hoạt bộ trang bị) và khung chi tiết bên phải.
 * Nằm trong `StatsDialog`. Ô và khung chi tiết ở `SkillDetail`, hai mốc của bộ dùng `GearSetProgress` như trang Trang bị.
 */
import { useState, type ReactNode } from 'react';
import type { PresetId } from '../data/characterConfig';
import { FIVE_ELEMENTS, fiveInterval, fiveRank, hasFiveElements, learnedSkills } from '../data/fiveElements';
import { GEAR_SETS, type GearBag } from '../data/gear';
import type { Strings } from '../data/locale';
import { ELEMENT_OF } from '../data/elements';
import { qTitle } from '../data/skinSkills';
import { SKILLS, type SkillId, type SlottedSpecialId } from '../data/skills';
import { PACT_LIMIT, PASSIVE_IDS, PASSIVES, ULTIMATE_PASSIVE_LEVEL, type PactId, type PassiveId } from '../data/upgrades';
import { TRIBULATION } from '../data/tribulation';
import type { BoonId } from '../data/boons';
import type { EngineEvents } from '../engine/core/EventBus';
import { equippedItems } from '../engine/systems/Gear';
import { ActionIcon, qIcon } from './actionIcons';
import { formatPressure } from './BoonBadge';
import { BoonIcon } from './BoonModal';
import { describeFive, FiveElementsRow, FiveSealIcon } from './ElementBadge';
import { GearSetProgress } from './GearSetProgress';
import { Detail, SkillDetail, SpecialDetail, Tile } from './SkillDetail';
import { Highlighted } from './SkillInspector';
import { formatStatChange, pactLines } from './UpgradeCardBody';
import { UpgradeIcon } from './upgradeIcons';

interface BattleLoadoutProps {
  progress: EngineEvents['progress:change'];
  preset: PresetId;
  kit: EngineEvents['loadout:change'];
  gear: GearBag | undefined;
  /** Trận Tâm ma không dùng kỹ năng thường. */
  isDuel: boolean;
  strings: Strings;
}

export function BattleLoadout({ progress, preset, kit, gear, isDuel, strings }: BattleLoadoutProps) {
  const [selected, setSelected] = useState('special:slam');
  const tile = { selected, onSelect: setSelected };
  const { values } = progress.stats;
  const isFive = hasFiveElements(progress.skills);
  const learned = learnedSkills(progress.skills);
  /** Đã học đứng trước, rồi tới thứ mang theo mà chưa bốc được. */
  const skills = [...learned, ...kit.skills.filter((id) => !learned.includes(id))];
  const emptySlots = Math.max(0, kit.slots - skills.length);
  const passives = PASSIVE_IDS.filter((id) => progress.passives[id] > 0);
  const worn = gear ? equippedItems(gear) : [];
  const sets = GEAR_SETS.map((set) => ({ set, count: worn.filter((item) => item.set === set).length })).filter(({ count }) => count > 0);

  return (
    <div className="stats-split">
      <div className="stats-picks">
        <Group title={strings.statsSpecials}>
          <Tile {...tile} pick="special:slam" icon={<ActionIcon id={qIcon(preset, isFive)} />} name={strings[qTitle(preset, isFive)]} tag="Q" />
          {kit.loadout.map((id, slot) => {
            const isLocked = progress.level < kit.slotLevels[slot];
            return (
              <Tile
                key={id} {...tile} pick={`special:${id}`} icon={<ActionIcon id={id} />} name={strings[id]} isDim={isLocked}
                tag={isLocked ? `${'ER'[slot]} · ${strings.unlocksAt} ${kit.slotLevels[slot]}` : 'ER'[slot]}
              />
            );
          })}
        </Group>
        {!isDuel && (
          <Group title={`${strings.statsSkills} ${learned.length}/${Math.max(kit.slots, learned.length)}`}>
            {skills.map((id) => {
              const level = progress.skills[id];
              const isUltimate = level > SKILLS[id].levels.length;
              return (
                <Tile
                  key={id} {...tile} pick={`skill:${id}`} isDim={level === 0} kind={isUltimate ? 'ultimate' : undefined}
                  icon={<UpgradeIcon id={id} isUltimate={isUltimate} />} name={(isUltimate ? strings.ultimates : strings.upgrades)[id].name}
                  tag={isUltimate ? strings.ultimate : level > 0 ? `${strings.level} ${level}/${SKILLS[id].levels.length}` : strings.statsCarried}
                />
              );
            })}
            {Array.from({ length: emptySlots }, (_, index) => <span key={index} className="stats-tile" data-empty="">{strings.slotEmpty}</span>)}
          </Group>
        )}
        {!isDuel && (
          <div className="stats-five">
            <Tile {...tile} pick="five" icon={<FiveSealIcon />} name={strings.nguHanh} isDim={!isFive} tag={describeFiveState(progress.skills, strings)} />
            <FiveElementsRow skills={learned} strings={strings} />
          </div>
        )}
        <section className="stats-section">
          <h2>{strings.statsSets}</h2>
          {sets.length > 0
            ? <div className="gear-sets">{sets.map(({ set, count }) => <GearSetProgress key={set} strings={strings} set={set} count={count} />)}</div>
            : <p className="stats-empty">{strings.statsNoSet}</p>}
        </section>
        <Group title={strings.statsPassives} isEmpty={passives.length === 0} empty={strings.statsNone}>
          {passives.map((id) => (
            <Tile key={id} {...tile} pick={`passive:${id}`} icon={<UpgradeIcon id={id} />} name={strings.upgrades[id].name} tag={`${strings.level} ${progress.passives[id]}/${PASSIVES[id].maxLevel}`} />
          ))}
        </Group>
        {progress.boons.length > 0 && (
          <Group title={strings.boon} note={formatPressure(progress.boonPoints, strings)}>
            {progress.boons.map((id) => <Tile key={id} {...tile} pick={`boon:${id}`} kind="boon" icon={<BoonIcon id={id} />} name={strings.boons[id].name} />)}
          </Group>
        )}
        <Group title={`${strings.pact} ${progress.pacts.length}/${PACT_LIMIT}`} isEmpty={progress.pacts.length === 0} empty={strings.statsNone}>
          {progress.pacts.map((id) => <Tile key={id} {...tile} pick={`pact:${id}`} kind="pact" icon={<UpgradeIcon id={id} />} name={strings.upgrades[id].name} />)}
        </Group>
        {progress.pacts.length > 0 && <TribulationInfo rank={progress.pacts.length} strings={strings} />}
      </div>
      <Chosen selected={selected} progress={progress} preset={preset} kit={kit} skills={skills} strings={strings} values={values} />
    </div>
  );
}

const describeFiveState = (levels: EngineEvents['progress:change']['skills'], strings: Strings): string => {
  if (!hasFiveElements(levels)) return strings.fiveInactive;
  const rank = fiveRank(levels);
  return strings.fiveActive.replace('{rank}', String(rank)).replace('{seconds}', String(fiveInterval(rank)));
};

/** Khung chi tiết của ô đang chọn. Mã ô có dạng `loại:mã`. */
function Chosen({ selected, progress, preset, kit, skills, values, strings }: Pick<BattleLoadoutProps, 'progress' | 'preset' | 'kit' | 'strings'> & { selected: string; skills: readonly SkillId[]; values: EngineEvents['progress:change']['stats']['values'] }) {
  const [kind, id] = selected.split(':');
  if (kind === 'skill') {
    const skill = id as SkillId;
    const { passive } = SKILLS[skill].ultimate;
    return (
      <SkillDetail
        id={skill} level={progress.skills[skill]} values={values} strings={strings} note={strings.statsCarried}
        partners={skills.filter((other) => other !== skill && SKILLS[other].ultimate.passive === passive)}
        isPartnerReady={progress.passives[passive] >= ULTIMATE_PASSIVE_LEVEL}
      />
    );
  }
  if (kind === 'five') {
    return (
      <Detail icon={<FiveSealIcon />} name={strings.nguHanh} note={describeFiveState(progress.skills, strings)}>
        <p><Highlighted text={describeFive(strings)} /></p>
        <ul className="stats-elements">
          {FIVE_ELEMENTS.map((element) => {
            const owned = learnedSkills(progress.skills).filter((skill) => ELEMENT_OF[skill] === element);
            return (
              <li key={element} data-missing={owned.length === 0 || undefined}>
                <b>{strings.elements[element]}</b>
                <span>{owned.length > 0 ? owned.map((skill) => strings.upgrades[skill].name).join(', ') : strings.statsNone}</span>
              </li>
            );
          })}
        </ul>
      </Detail>
    );
  }
  if (kind === 'passive') {
    const passive = id as PassiveId;
    const { stat, perLevel, maxLevel } = PASSIVES[passive];
    const level = progress.passives[passive];
    return (
      <Detail icon={<UpgradeIcon id={passive} />} name={strings.upgrades[passive].name} note={`${strings.level} ${level}/${maxLevel}`}>
        <p className="skill-pills"><span>{strings.passiveStats[stat]} <b>{formatStatChange(stat, perLevel * level)}</b></span></p>
        <p><Highlighted text={strings.upgrades[passive].text} /></p>
      </Detail>
    );
  }
  if (kind === 'boon') {
    const boon = id as BoonId;
    return (
      <Detail icon={<BoonIcon id={boon} />} name={strings.boons[boon].name} note={strings.boon}>
        <p><Highlighted text={strings.boons[boon].text} /></p>
      </Detail>
    );
  }
  if (kind === 'pact') {
    const pact = id as PactId;
    return (
      <Detail icon={<UpgradeIcon id={pact} />} name={strings.upgrades[pact].name} note={strings.pact}>
        <p className="skill-pills">
          {pactLines(pact, strings).map(({ label, to, tone }) => <span key={label} data-tone={tone}>{label} <b>{to}</b></span>)}
        </p>
        <p><Highlighted text={strings.upgrades[pact].text} /></p>
      </Detail>
    );
  }
  const special = id as SlottedSpecialId | 'slam';
  const slot = kit.loadout.indexOf(special as SlottedSpecialId);
  return <SpecialDetail id={special} preset={preset} values={values} strings={strings} isFive={hasFiveElements(progress.skills)} note={slot < 0 ? 'Q' : 'ER'[slot]} />;
}

function Group({ title, note, isEmpty, empty, children }: { title: string; note?: string; isEmpty?: boolean; empty?: string; children: ReactNode }) {
  return (
    <section className="stats-section">
      <h2>{title}{note && <small>{note}</small>}</h2>
      {isEmpty ? <p className="stats-empty">{empty}</p> : <div className="stats-tiles">{children}</div>}
    </section>
  );
}

function TribulationInfo({ rank, strings }: { rank: number; strings: Strings }) {
  const { ranks } = TRIBULATION;
  const describe = (index: number): string => {
    const { interval, count } = ranks[index];
    return strings.tribulationPace.replace('{interval}', String(interval)).replace('{count}', String(count));
  };
  const index = Math.min(rank, ranks.length) - 1;
  return (
    <p className="stats-tribulation">
      <strong>{strings.tribulation} {rank}</strong>: {describe(index)}.
      {index + 1 < ranks.length && <span> {strings.tribulationNext} {describe(index + 1)}.</span>}
    </p>
  );
}
