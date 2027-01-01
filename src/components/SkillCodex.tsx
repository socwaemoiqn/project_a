/**
 * @file Trang Tất cả kỹ năng của bảng Tab: mọi chiêu đặc biệt và kỹ năng thường (kèm dạng tối thượng), cái đang dùng có dấu, cái chưa mở thì mờ và ghi cách mở. Chiêu đang cất đi không hiện.
 * Nằm trong `StatsDialog`. Ô và khung chi tiết ở `SkillDetail`.
 */
import { useState } from 'react';
import type { PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { qTitle } from '../data/skinSkills';
import { SKILL_IDS, SKILLS, SLOTTED_SPECIAL_IDS, type SkillId, type SlottedSpecialId } from '../data/skills';
import { isHidden, SKILL_UNLOCKS, type CollectibleId } from '../data/unlocks';
import { ULTIMATE_PASSIVE_LEVEL } from '../data/upgrades';
import type { EngineEvents } from '../engine/core/EventBus';
import { ActionIcon, qIcon } from './actionIcons';
import { describeMilestone } from './milestoneText';
import { SkillDetail, SpecialDetail, Tile } from './SkillDetail';
import { UpgradeIcon } from './upgradeIcons';

interface SkillCodexProps {
  progress: EngineEvents['progress:change'];
  preset: PresetId;
  kit: EngineEvents['loadout:change'];
  /** Luyện tập dùng được mọi kỹ năng. */
  isPractice: boolean;
  strings: Strings;
}

export function SkillCodex({ progress, preset, kit, isPractice, strings }: SkillCodexProps) {
  const [selected, setSelected] = useState('special:slam');
  const tile = { selected, onSelect: setSelected };
  const { values } = progress.stats;
  const isUsed = (id: CollectibleId): boolean =>
    (kit.loadout as readonly CollectibleId[]).includes(id) || (kit.skills as readonly CollectibleId[]).includes(id);
  const isLocked = (id: CollectibleId): boolean => !isPractice && !isUsed(id) && !kit.unlocked.includes(id);
  /** Dòng nhỏ: đang dùng, hoặc cách mở. */
  const tagOf = (id: CollectibleId): string | undefined => {
    if (isUsed(id)) return strings.statsInUse;
    const milestone = SKILL_UNLOCKS[id];
    return isLocked(id) && milestone && milestone !== 'hidden' ? describeMilestone(milestone, strings) : undefined;
  };
  const [kind, id] = selected.split(':') as ['special' | 'skill', string];
  const skill = id as SkillId;

  return (
    <div className="stats-split">
      <div className="stats-picks">
        <section className="stats-section">
          <h2>{strings.statsSpecials}</h2>
          <div className="stats-tiles">
            <Tile {...tile} pick="special:slam" icon={<ActionIcon id={qIcon(preset, false)} />} name={strings[qTitle(preset, false)]} tag={strings.statsInUse} />
            {SLOTTED_SPECIAL_IDS.filter((each) => !isHidden(each) || isUsed(each)).map((each) => (
              <Tile key={each} {...tile} pick={`special:${each}`} icon={<ActionIcon id={each} />} name={strings[each]} tag={tagOf(each)} isDim={isLocked(each)} />
            ))}
          </div>
        </section>
        <section className="stats-section">
          <h2>{strings.statsSkills}</h2>
          <div className="stats-tiles">
            {SKILL_IDS.filter((each) => !isHidden(each) || isUsed(each)).map((each) => (
              <Tile key={each} {...tile} pick={`skill:${each}`} icon={<UpgradeIcon id={each} />} name={strings.upgrades[each].name} tag={tagOf(each)} isDim={isLocked(each)} />
            ))}
          </div>
        </section>
      </div>
      {kind === 'skill' ? (
        <SkillDetail
          id={skill} level={progress.skills[skill]} values={values} strings={strings} note={tagOf(skill)}
          partners={kit.skills.filter((other) => other !== skill && SKILLS[other].ultimate.passive === SKILLS[skill].ultimate.passive)}
          isPartnerReady={progress.passives[SKILLS[skill].ultimate.passive] >= ULTIMATE_PASSIVE_LEVEL}
        />
      ) : (
        <SpecialDetail id={id as SlottedSpecialId | 'slam'} preset={preset} values={values} strings={strings} note={id === 'slam' ? 'Q' : tagOf(id as SlottedSpecialId)} />
      )}
    </div>
  );
}
