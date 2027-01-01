/**
 * @file Bảng chỉ số của ván đang chơi: từng chỉ số gốc, phần cộng thêm đến từ đâu, và mọi kỹ năng, tu vi, thẻ Cơ Duyên, Thẻ Nghịch Thiên đang có.
 * Mở từ `PauseOverlay` bằng phím Tab hoặc nút trong bảng tạm dừng. `formatStat` và `nameOfOrigin` dùng chung với trang Chỉ số ở thôn (`CharacterSheet`). Số liệu lấy từ `progress:change` và các file trong src/data/.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { CHARACTER_PRESETS, type CharacterPreset, type PresetId } from '../data/characterConfig';
import { hasFiveElements } from '../data/fiveElements';
import type { Strings } from '../data/locale';
import { qTitle } from '../data/skinSkills';
import { DEFAULT_LOADOUT, SKILL_IDS, SKILLS, SPECIAL_SLOT_LEVELS, type SkillId } from '../data/skills';
import { STAT_BASE, STAT_IDS, type StatId, type StatOrigin } from '../data/stats';
import { TRIBULATION } from '../data/tribulation';
import { PASSIVE_IDS, PASSIVES, ULTIMATE_PASSIVE_LEVEL } from '../data/upgrades';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { BOON_IDS, type BoonId } from '../data/boons';
import { PACT_LIMIT } from '../data/upgrades';
import { ActionIcon, qIcon } from './actionIcons';
import { formatPressure } from './BoonBadge';
import { BoonIcon } from './BoonModal';
import { Dialog } from './Dialog';
import { ElementBadge } from './ElementBadge';
import { SPECIAL_NUMBERS, describeSpecial } from './specialInfo';
import { Numbers, round, toneOf } from './SkillInfo';
import { formatRegen, formatStatChange, isGain, pactLines } from './UpgradeCardBody';
import { UpgradeIcon } from './upgradeIcons';

interface StatsDialogProps {
  bus: EventBus;
  strings: Strings;
  onClose: () => void;
}

type Progress = EngineEvents['progress:change'];

/** Bảng chỉ số. Game phải đang tạm dừng, nên số liệu đứng yên trong lúc đọc. */
export function StatsDialog({ bus, strings, onClose }: StatsDialogProps) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [preset, setPreset] = useState<PresetId | null>(null);
  const [{ loadout, slotLevels }, setKit] = useState<Pick<EngineEvents['loadout:change'], 'loadout' | 'slotLevels'>>({ loadout: DEFAULT_LOADOUT, slotLevels: SPECIAL_SLOT_LEVELS });

  useEffect(() => bus.on('progress:change', setProgress, { replay: true }), [bus]);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  useEffect(() => bus.on('loadout:change', setKit, { replay: true }), [bus]);

  if (!progress || !preset) return null;
  const character = CHARACTER_PRESETS[preset];
  const { values } = progress.stats;
  const passives = PASSIVE_IDS.filter((id) => progress.passives[id] > 0);
  return (
    <Dialog title={`${strings.stats} · ${strings.level} ${progress.level}`} closeLabel={strings.close} onClose={onClose} isWide hint="Tab / Esc" closeKey="Tab">
      <div className="stats-columns">
        <div>
          <Section title={strings.statsBase}>
            <BaseStats character={character} progress={progress} strings={strings} />
          </Section>
          <Section title={strings.statsPassives}>
            <div className="stats-origins">
              {passives.map((id) => (
                <span key={id} className="stats-pill" data-tone="gain">
                  {strings.upgrades[id].name} · {strings.level} {progress.passives[id]}/{PASSIVES[id].maxLevel} · <b>{formatStatChange(PASSIVES[id].stat, PASSIVES[id].perLevel * progress.passives[id])}</b>
                </span>
              ))}
            </div>
            {passives.length === 0 && <p className="stats-empty">{strings.statsNone}</p>}
          </Section>
          <p className="stats-note">{strings.statsNote}</p>
        </div>
        <div>
          <Section title={strings.statsSkills}>
            <ul className="stats-list">
              {SKILL_IDS.filter((id) => progress.skills[id] > 0).map((id) => (
                <SkillRow key={id} id={id} progress={progress} strings={strings} />
              ))}
            </ul>
          </Section>
          <Section title={strings.statsSpecials}>
            <ul className="stats-list">
              <li>
                <ActionIcon id={qIcon(preset, hasFiveElements(progress.skills))} />
                <strong>{strings[qTitle(preset, hasFiveElements(progress.skills))]}</strong>
                <span><Numbers {...character.weapon.slam} values={values} strings={strings} /></span>
              </li>
              {loadout.map((id, slot) => {
                const unlockLevel = slotLevels[slot];
                const isLocked = progress.level < unlockLevel;
                return (
                  <li key={id} data-locked={isLocked || undefined} title={describeSpecial(id, strings)}>
                    <ActionIcon id={id} />
                    <strong>{strings[id]}</strong>
                    <ElementBadge source={id} strings={strings} />
                    <span>
                      {isLocked ? `${strings.unlocksAt} ${unlockLevel}` : <Numbers {...SPECIAL_NUMBERS[id]} values={values} strings={strings} />}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Section>
          {progress.boons.length > 0 && (
            <Section title={strings.boon}>
              <ul className="stats-list">
                {progress.boons.map((id) => (
                  <li key={id} data-kind="boon">
                    <BoonIcon id={id} />
                    <strong>{strings.boons[id].name}</strong>
                    <span>{strings.boons[id].text}</span>
                  </li>
                ))}
              </ul>
              <p className="stats-empty">{formatPressure(progress.boonPoints, strings)}</p>
            </Section>
          )}
          <Section title={`${strings.pact} ${progress.pacts.length}/${PACT_LIMIT}`}>
            <ul className="stats-list">
              {progress.pacts.map((id) => (
                <li key={id} data-kind="pact">
                  <UpgradeIcon id={id} />
                  <strong>{strings.upgrades[id].name}</strong>
                  <span>
                    {pactLines(id, strings).map(({ label, to, tone }) => (
                      <span key={label} className="stats-pill" data-tone={tone}>{label} <b>{to}</b></span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            {progress.pacts.length > 0
              ? <TribulationInfo rank={progress.pacts.length} strings={strings} />
              : <p className="stats-empty">{strings.statsNone}</p>}
          </Section>
        </div>
      </div>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="stats-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Mọi chỉ số của nhân vật, kèm từng nguồn đã làm nó thay đổi. */
function BaseStats(props: { character: CharacterPreset; progress: Progress; strings: Strings }) {
  return <ul className="stats-list">{STAT_IDS.map((stat) => <StatRow key={stat} stat={stat} {...props} />)}</ul>;
}

/** Tên của thứ đã làm chỉ số thay đổi. */
export function nameOfOrigin(from: StatOrigin, strings: Strings): string {
  if (from === 'rain') return strings.rain;
  if ((BOON_IDS as readonly string[]).includes(from)) return strings.boons[from as BoonId].name;
  if (from === 'gear') return strings.gear.origin;
  if (from === 'body') return strings.body.tab;
  if (from === 'foundation') return strings.foundation.realm;
  if (from === 'skin') return strings.skin.origin;
  if (from === 'altar') return strings.encounters.altar.name;
  if (from === 'extreme') return strings.extreme;
  if (from === 'elixir') return strings.alchemy.origin;
  return from === 'cultivation' ? strings.realm : strings.upgrades[from as Exclude<StatOrigin, BoonId | 'rain' | 'cultivation' | 'foundation' | 'skin' | 'altar' | 'gear' | 'body' | 'extreme' | 'elixir'>].name;
}

/** Giá trị của chỉ số. Máu, tốc độ và hồi máu có gốc cụ thể. Các chỉ số khác nhân vào từng kỹ năng, nên ghi phần trăm. */
export function formatStat(stat: StatId, ratio: number, character: CharacterPreset): string {
  if (stat === 'maxHp') return String(Math.round(character.maxHp * ratio));
  if (stat === 'moveSpeed') return String(round(character.moveSpeed * ratio, 2));
  if (stat === 'regen') return formatRegen(ratio);
  return `${round(ratio * 100, 1)}%`;
}

/** Một chỉ số: gốc, kết quả, và từng thứ đã làm nó thay đổi. */
function StatRow({ stat, character, progress, strings }: { stat: StatId; character: CharacterPreset; progress: Progress; strings: Strings }) {
  const { values, modifiers } = progress.stats;
  const value = values[stat];
  const lines = modifiers.filter((line) => line.stat === stat);
  const show = (ratio: number): string => formatStat(stat, ratio, character);
  const isChanged = show(value) !== show(STAT_BASE[stat]);
  return (
    <li data-stat={stat}>
      <strong>{strings.passiveStats[stat]}</strong>
      <span className="stats-value" data-tone={isChanged ? toneOf(stat, value) : undefined}>
        {isChanged && <i>{show(STAT_BASE[stat])} → </i>}<b>{show(value)}</b>
      </span>
      {lines.length > 0 && (
        <div className="stats-origins">
          {lines.map(({ from, add = 0, multiply = 1 }) => {
            const change = add || multiply - 1;
            return (
              <span key={from} className="stats-pill" data-tone={isGain(stat, change) ? 'gain' : 'loss'}>
                {nameOfOrigin(from, strings)} <b>{formatStatChange(stat, change)}</b>
              </span>
            );
          })}
        </div>
      )}
    </li>
  );
}

function SkillRow({ id, progress, strings }: { id: SkillId; progress: Progress; strings: Strings }) {
  const { levels, ultimate } = SKILLS[id];
  const level = progress.skills[id];
  const isUltimate = level > levels.length;
  const now: { damage: number; cooldown?: number } = isUltimate ? ultimate.stats : levels[level - 1];
  const isPartnerReady = progress.passives[ultimate.passive] >= ULTIMATE_PASSIVE_LEVEL;
  return (
    <li data-kind={isUltimate ? 'ultimate' : 'skill'}>
      <UpgradeIcon id={id} isUltimate={isUltimate} />
      <strong>{(isUltimate ? strings.ultimates : strings.upgrades)[id].name}</strong>
      <ElementBadge source={id} strings={strings} />
      <span>
        {isUltimate ? strings.ultimate : `${strings.level} ${level}/${levels.length}`} · <Numbers {...now} values={progress.stats.values} strings={strings} />
      </span>
      {!isUltimate && (
        <small data-owned={isPartnerReady || undefined}>
          {strings.ultimateWith} {strings.upgrades[ultimate.passive].name}{isPartnerReady && ` (${strings.partnerOwned})`}
        </small>
      )}
    </li>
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
