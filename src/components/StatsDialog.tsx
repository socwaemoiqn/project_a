/**
 * @file Bảng chỉ số của ván đang chơi: từng chỉ số gốc, phần cộng thêm đến từ đâu, và mọi kỹ năng, tu vi, Thẻ Nghịch Thiên đang có.
 * Mở từ `PauseOverlay` bằng phím Tab hoặc nút trong bảng tạm dừng. Số liệu lấy từ `progress:change` và các file trong src/data/.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { CHARACTER_PRESETS, type CharacterPreset, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { DEFAULT_LOADOUT, SKILL_IDS, SKILLS, SPECIAL_SLOT_LEVELS, type SkillId, type SpecialLoadout } from '../data/skills';
import { STAT_IDS, type StatId } from '../data/stats';
import { TRIBULATION } from '../data/tribulation';
import { PASSIVE_IDS, PASSIVES, ULTIMATE_PASSIVE_LEVEL } from '../data/upgrades';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { ActionIcon } from './actionIcons';
import { Dialog } from './Dialog';
import { SPECIAL_NUMBERS, describeSpecial } from './specialInfo';
import { formatChange, isGain, pactLines } from './UpgradeCardBody';
import { UpgradeIcon } from './upgradeIcons';

interface StatsDialogProps {
  bus: EventBus;
  strings: Strings;
  onClose: () => void;
}

type Progress = EngineEvents['progress:change'];
type Values = Progress['stats']['values'];

/** Bảng chỉ số. Game phải đang tạm dừng, nên số liệu đứng yên trong lúc đọc. */
export function StatsDialog({ bus, strings, onClose }: StatsDialogProps) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [preset, setPreset] = useState<PresetId | null>(null);
  const [loadout, setLoadout] = useState<SpecialLoadout>(DEFAULT_LOADOUT);

  useEffect(() => bus.on('progress:change', setProgress, { replay: true }), [bus]);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  useEffect(() => bus.on('loadout:change', (event) => setLoadout(event.loadout), { replay: true }), [bus]);
  useEffect(() => {
    // Bắt ở pha capture, vì `Dialog` không cho phím nào đi tiếp ra ngoài.
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'Tab') return;
      event.preventDefault();
      event.stopPropagation();
      // Phím còn giữ từ lúc mở bảng thì không được đóng ngay.
      if (!event.repeat) onClose();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [onClose]);

  if (!progress || !preset) return null;
  const character = CHARACTER_PRESETS[preset];
  const { values } = progress.stats;
  const passives = PASSIVE_IDS.filter((id) => progress.passives[id] > 0);
  return (
    <Dialog title={`${strings.stats} · ${strings.level} ${progress.level}`} closeLabel={strings.close} onClose={onClose} isWide hint="Tab / Esc">
      <div className="stats-columns">
        <div>
          <Section title={strings.statsBase}>
            <ul className="stats-list">
              {STAT_IDS.map((stat) => <StatRow key={stat} stat={stat} character={character} progress={progress} strings={strings} />)}
            </ul>
          </Section>
          <Section title={strings.statsPassives}>
            <div className="stats-origins">
              {passives.map((id) => (
                <span key={id} className="stats-pill" data-tone="gain">
                  {strings.upgrades[id].name} · {strings.level} {progress.passives[id]}/{PASSIVES[id].maxLevel} · <b>{formatChange(PASSIVES[id].perLevel * progress.passives[id])}</b>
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
                <ActionIcon id="slam" />
                <strong>{strings.slams[character.id]}</strong>
                <span><Numbers {...character.weapon.slam} values={values} strings={strings} /></span>
              </li>
              {loadout.map((id, slot) => {
                const unlockLevel = SPECIAL_SLOT_LEVELS[slot];
                const isLocked = progress.level < unlockLevel;
                return (
                  <li key={id} data-locked={isLocked || undefined} title={describeSpecial(id, strings)}>
                    <ActionIcon id={id} />
                    <strong>{strings[id]}</strong>
                    <span>
                      {isLocked ? `${strings.unlocksAt} ${unlockLevel}` : <Numbers {...SPECIAL_NUMBERS[id]} values={values} strings={strings} />}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Section>
          <Section title={strings.pact}>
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

/** Một chỉ số: gốc, kết quả, và từng thứ đã làm nó thay đổi. */
function StatRow({ stat, character, progress, strings }: { stat: StatId; character: CharacterPreset; progress: Progress; strings: Strings }) {
  const { values, modifiers } = progress.stats;
  const value = values[stat];
  const lines = modifiers.filter((line) => line.stat === stat);
  // Máu và tốc độ có gốc cụ thể theo nhân vật. Các chỉ số khác nhân vào từng kỹ năng, nên ghi phần trăm.
  const show = (ratio: number): string => {
    if (stat === 'maxHp') return String(Math.round(character.maxHp * ratio));
    if (stat === 'moveSpeed') return String(round(character.moveSpeed * ratio, 2));
    return `${Math.round(ratio * 100)}%`;
  };
  const isChanged = show(value) !== show(1);
  return (
    <li data-stat={stat}>
      <strong>{strings.passiveStats[stat]}</strong>
      <span className="stats-value" data-tone={isChanged ? toneOf(stat, value) : undefined}>
        {isChanged && <i>{show(1)} → </i>}<b>{show(value)}</b>
      </span>
      {lines.length > 0 && (
        <div className="stats-origins">
          {lines.map(({ from, add = 0, multiply = 1 }) => {
            const change = add || multiply - 1;
            return (
              <span key={from} className="stats-pill" data-tone={isGain(stat, change) ? 'gain' : 'loss'}>
                {from === 'rain' ? strings.rain : strings.upgrades[from].name} <b>{formatChange(change)}</b>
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
      <UpgradeIcon id={id} />
      <strong>{(isUltimate ? strings.ultimates : strings.upgrades)[id].name}</strong>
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

/**
 * Sát thương và thời gian hồi thật, đã nhân chỉ số của người chơi. Kiếm bay quanh người đánh liên tục nên không có hồi; Định
 * Thân Thuật và Hoán Vũ không có lượng sát thương cố định.
 */
function Numbers({ damage, cooldown, values, strings }: { damage?: number; cooldown?: number; values: Values; strings: Strings }) {
  return (
    <>
      {damage !== undefined && (
        <>{strings.skillStats.damage} <span data-tone={toneOf('damage', values.damage)}><b>{round(damage * values.damage, 1)}</b></span></>
      )}
      {damage !== undefined && cooldown !== undefined && ' · '}
      {cooldown !== undefined && (
        <>{strings.skillStats.cooldown} <span data-tone={toneOf('cooldown', values.cooldown)}><b>{round(cooldown * values.cooldown, 2)}</b></span></>
      )}
    </>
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

/** Tốt hơn gốc thì xanh, tệ hơn thì đỏ, bằng gốc thì giữ màu thường. So có dung sai vì hệ số là số thực. */
function toneOf(stat: StatId, value: number): 'gain' | 'loss' | undefined {
  if (Math.abs(value - 1) < 0.001) return undefined;
  return isGain(stat, value - 1) ? 'gain' : 'loss';
}

function round(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}
