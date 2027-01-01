/**
 * @file Trang Trận này của bảng Tab: những gì mang vào trận (chiêu Q, E, R, kỹ năng thường, Ngũ Hành Đại Trận, tu vi, thẻ Cơ Duyên, Thẻ Nghịch Thiên, dòng kích hoạt bộ trang bị), mỗi thứ một thẻ chỉ ghi số liệu, không mô tả.
 * Nằm trong `StatsDialog`. Thẻ ở `SkillCards`, số ở `skillNumbers`, hai mốc của bộ dùng `GearSetProgress` như trang Trang bị.
 */
import type { ReactNode } from 'react';
import type { PresetId } from '../data/characterConfig';
import { fiveInterval, fiveRank, hasFiveElements, learnedSkills } from '../data/fiveElements';
import { GEAR_SETS, type GearBag } from '../data/gear';
import type { Strings } from '../data/locale';
import { qTitle } from '../data/skinSkills';
import { SKILL_IDS, SKILLS } from '../data/skills';
import { PACT_LIMIT, PASSIVE_IDS, PASSIVES } from '../data/upgrades';
import { TRIBULATION } from '../data/tribulation';
import type { EngineEvents } from '../engine/core/EventBus';
import { equippedItems } from '../engine/systems/Gear';
import { ActionIcon, qIcon } from './actionIcons';
import { formatPressure } from './BoonBadge';
import { BoonIcon } from './BoonModal';
import { FiveSealIcon } from './ElementBadge';
import { GearSetProgress } from './GearSetProgress';
import { Card } from './SkillCards';
import { Highlighted } from './SkillInspector';
import { fiveNumbers, skillNumbers, specialNumbers, type Buffs } from './skillNumbers';
import { formatStatChange, pactLines } from './UpgradeCardBody';
import { UpgradeIcon } from './upgradeIcons';

interface BattleLoadoutProps {
  progress: EngineEvents['progress:change'];
  preset: PresetId;
  kit: EngineEvents['loadout:change'];
  gear: GearBag | undefined;
  elements: EngineEvents['damage:scale'];
  /** Trận Tâm ma không dùng kỹ năng thường. */
  isDuel: boolean;
  strings: Strings;
}

export function BattleLoadout({ progress, preset, kit, gear, elements, isDuel, strings }: BattleLoadoutProps) {
  const buffs: Buffs = { values: progress.stats.values, elements, preset, level: progress.level };
  const isFive = hasFiveElements(progress.skills);
  const learned = learnedSkills(progress.skills);
  /** Đã học đứng trước, rồi tới thứ mang theo mà chưa bốc được. Luyện tập và Phòng thử để cả kho vào túi thẻ, nên lúc đó chỉ thứ đã học mới là đã chọn. */
  const skills = kit.skills.length > kit.slots ? learned : [...learned, ...kit.skills.filter((id) => !learned.includes(id))].slice(0, Math.max(kit.slots, learned.length));
  const emptySlots = Math.max(0, kit.slots - skills.length);
  const passives = PASSIVE_IDS.filter((id) => progress.passives[id] > 0);
  const worn = gear ? equippedItems(gear) : [];
  const sets = GEAR_SETS.map((set) => ({ set, count: worn.filter((item) => item.set === set).length })).filter(({ count }) => count > 0);
  const total = SKILL_IDS.reduce((sum, id) => sum + progress.skills[id], 0);

  return (
    <div className="stats-run">
      <Group title={strings.statsSpecials}>
        {(['slam', ...kit.loadout] as const).map((id, index) => {
          const slot = index - 1;
          const isLocked = slot >= 0 && progress.level < kit.slotLevels[slot];
          const key = slot < 0 ? 'Q' : 'ER'[slot];
          return (
            <Card
              key={id} pick={`special:${id}`} source={id} strings={strings} isDim={isLocked}
              icon={<ActionIcon id={id === 'slam' ? qIcon(preset, isFive) : id} />}
              name={strings[id === 'slam' ? qTitle(preset, isFive) : id]}
              tag={isLocked ? `${key} · ${strings.unlocksAt} ${kit.slotLevels[slot]}` : key}
              numbers={specialNumbers(id, buffs, strings)}
            />
          );
        })}
      </Group>
      {!isDuel && (
        <Group title={`${strings.statsSkills} ${learned.length}/${Math.max(kit.slots, learned.length)}`}>
          {skills.map((id) => {
            const level = progress.skills[id];
            const { levels } = SKILLS[id];
            const isUltimate = level > levels.length;
            const { name } = (isUltimate ? strings.ultimates : strings.upgrades)[id];
            return (
              <Card
                key={id} pick={`skill:${id}`} source={id} strings={strings} isDim={level === 0} kind={isUltimate ? 'ultimate' : undefined}
                icon={<UpgradeIcon id={id} isUltimate={isUltimate} />} name={name}
                tag={isUltimate ? strings.ultimate : level > 0 ? `${strings.level} ${level}/${levels.length}` : strings.statsCarried}
                numbers={skillNumbers(id, level, buffs, strings)}
              />
            );
          })}
          {Array.from({ length: emptySlots }, (_, index) => <span key={index} className="stats-card" data-empty="">{strings.slotEmpty}</span>)}
        </Group>
      )}
      <p className="stats-note">{strings.statsNumbersNote}</p>
      {!isDuel && (
        <Group title={strings.nguHanh}>
          <Card
            pick="five" strings={strings} icon={<FiveSealIcon />} name={strings.nguHanh} isDim={!isFive} tag={describeFiveState(progress.skills, strings)}
            numbers={fiveNumbers(isFive ? fiveRank(progress.skills) : 1, total, buffs, strings)}
          />
        </Group>
      )}
      <section className="stats-section">
        <h2>{strings.statsSets}</h2>
        {sets.length > 0
          ? <div className="gear-sets">{sets.map(({ set, count }) => <GearSetProgress key={set} strings={strings} set={set} count={count} />)}</div>
          : <p className="stats-empty">{strings.statsNoSet}</p>}
      </section>
      <Group title={strings.statsPassives} isEmpty={passives.length === 0} empty={strings.statsNone}>
        {passives.map((id) => {
          const { stat, perLevel, maxLevel } = PASSIVES[id];
          const level = progress.passives[id];
          return (
            <Card key={id} pick={`passive:${id}`} strings={strings} icon={<UpgradeIcon id={id} />} name={strings.upgrades[id].name} tag={`${strings.level} ${level}/${maxLevel}`}>
              <p className="skill-pills"><span>{strings.passiveStats[stat]} <b>{formatStatChange(stat, perLevel * level)}</b></span></p>
            </Card>
          );
        })}
      </Group>
      {progress.boons.length > 0 && (
        <Group title={strings.boon} note={formatPressure(progress.boonPoints, strings)}>
          {progress.boons.map((id) => (
            <Card key={id} pick={`boon:${id}`} kind="boon" strings={strings} icon={<BoonIcon id={id} />} name={strings.boons[id].name}>
              <p><Highlighted text={strings.boons[id].text} /></p>
            </Card>
          ))}
        </Group>
      )}
      <Group title={`${strings.pact} ${progress.pacts.length}/${PACT_LIMIT}`} isEmpty={progress.pacts.length === 0} empty={strings.statsNone}>
        {progress.pacts.map((id) => (
          <Card key={id} pick={`pact:${id}`} kind="pact" strings={strings} icon={<UpgradeIcon id={id} />} name={strings.upgrades[id].name}>
            <p className="skill-pills">
              {pactLines(id, strings).map(({ label, to, tone }) => <span key={label} data-tone={tone}>{label} <b>{to}</b></span>)}
            </p>
          </Card>
        ))}
      </Group>
      {progress.pacts.length > 0 && <TribulationInfo rank={progress.pacts.length} strings={strings} />}
    </div>
  );
}

const describeFiveState = (levels: EngineEvents['progress:change']['skills'], strings: Strings): string => {
  if (!hasFiveElements(levels)) return strings.fiveInactive;
  const rank = fiveRank(levels);
  return strings.fiveActive.replace('{rank}', String(rank)).replace('{seconds}', String(fiveInterval(rank)));
};

function Group({ title, note, isEmpty, empty, children }: { title: string; note?: string; isEmpty?: boolean; empty?: string; children: ReactNode }) {
  return (
    <section className="stats-section">
      <h2>{title}{note && <small>{note}</small>}</h2>
      {isEmpty ? <p className="stats-empty">{empty}</p> : <div className="stats-cards">{children}</div>}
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
