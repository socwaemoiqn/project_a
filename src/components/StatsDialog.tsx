/**
 * @file Bảng Tab của ván đang chơi, hai trang: Trận này (`BattleLoadout`) và Chỉ số chia ba cột tấn công, phòng thủ, tiện ích kèm nguồn cộng thêm. Tiêu đề ghi tên ải và cấp nhân vật.
 * Mở từ `PauseOverlay` bằng phím Tab hoặc nút trong bảng tạm dừng; đổi trang bằng phím ← →. `formatStat` và `nameOfOrigin` dùng chung với trang Chỉ số ở thôn (`CharacterSheet`). Số liệu lấy từ `progress:change` và các file trong src/data/.
 */
import { useEffect, useRef, useState } from 'react';
import { CHARACTER_PRESETS, type CharacterPreset, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { DEFAULT_LOADOUT, SPECIAL_SLOT_LEVELS } from '../data/skills';
import { STAT_BASE, STAT_GROUPS, type StatId, type StatOrigin } from '../data/stats';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { BOON_IDS, type BoonId } from '../data/boons';
import { BattleLoadout } from './BattleLoadout';
import { Dialog } from './Dialog';
import { round, toneOf } from './SkillInfo';
import { Tabs } from './Tabs';
import { formatRegen, formatStatChange, isGain } from './UpgradeCardBody';

interface StatsDialogProps {
  bus: EventBus;
  strings: Strings;
  onClose: () => void;
}

type Progress = EngineEvents['progress:change'];

const TAB_IDS = ['run', 'stats'] as const;
type TabId = (typeof TAB_IDS)[number];
const PANEL_ID = 'stats-panel';

/** Bảng Tab. Game phải đang tạm dừng, nên số liệu đứng yên trong lúc đọc. */
export function StatsDialog({ bus, strings, onClose }: StatsDialogProps) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [preset, setPreset] = useState<PresetId | null>(null);
  const [kit, setKit] = useState<EngineEvents['loadout:change']>({ loadout: DEFAULT_LOADOUT, slotLevels: SPECIAL_SLOT_LEVELS, skills: [], slots: 0, unlocked: [], stages: [], practice: { loadout: DEFAULT_LOADOUT, skills: [], slots: 0 } });
  const [save, setSave] = useState<EngineEvents['save:change'] | null>(null);
  const [flow, setFlow] = useState<EngineEvents['flow:change'] | null>(null);
  const [elements, setElements] = useState<EngineEvents['damage:scale']>({});
  const [tab, setTab] = useState<TabId>('run');
  const root = useRef<HTMLDivElement>(null);
  const isReady = progress !== null && preset !== null && flow !== null;

  useEffect(() => bus.on('progress:change', setProgress, { replay: true }), [bus]);
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  useEffect(() => bus.on('loadout:change', setKit, { replay: true }), [bus]);
  useEffect(() => bus.on('save:change', setSave, { replay: true }), [bus]);
  useEffect(() => bus.on('flow:change', setFlow, { replay: true }), [bus]);
  useEffect(() => bus.on('damage:scale', setElements, { replay: true }), [bus]);

  // Focus nằm ở phần nội dung của hộp thoại, nên phím ← → phải nghe ở chính thẻ <dialog>. Đang đứng trên hàng tab thì `Tabs` tự lo.
  useEffect(() => {
    const dialog = root.current?.closest('dialog');
    if (!dialog) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      const step = event.code === 'ArrowRight' ? 1 : event.code === 'ArrowLeft' ? -1 : 0;
      if (step === 0 || (event.target as Element).closest('[role="tablist"]')) return;
      event.preventDefault();
      setTab((current) => TAB_IDS[(TAB_IDS.indexOf(current) + step + TAB_IDS.length) % TAB_IDS.length]);
    };
    dialog.addEventListener('keydown', onKeyDown);
    return () => dialog.removeEventListener('keydown', onKeyDown);
  }, [isReady]);

  // Đổi trang thì ô đang focus bị gỡ và focus rơi ra ngoài hộp thoại, mọi phím (← →, Tab, Esc) sẽ không tới bảng nữa. Đưa focus về phần nội dung.
  useEffect(() => {
    const dialog = root.current?.closest('dialog');
    if (dialog && !dialog.contains(document.activeElement)) dialog.querySelector<HTMLElement>('.dialog-content')?.focus();
  }, [tab]);

  if (!progress || !preset || !flow) return null;
  const character = CHARACTER_PRESETS[preset];
  return (
    <Dialog title={`${flow.isDuel ? strings.duel.title : strings.stages[flow.stage]} · ${strings.level} ${progress.level}`} closeLabel={strings.close} onClose={onClose} isWide hint="← → · Tab / Esc" closeKey="Tab">
      <div ref={root} className="stats-body">
        <Tabs tabs={TAB_IDS.map((id) => ({ id, label: strings.statsTabs[id] }))} active={tab} label={strings.stats} panelId={PANEL_ID} onChange={setTab} />
        <div id={PANEL_ID} role="tabpanel" className="stats-panel" data-page={tab}>
          {tab === 'run' && (
            <BattleLoadout progress={progress} preset={preset} kit={kit} gear={save?.slots[save.slot]?.gear} elements={elements} isDuel={flow.isDuel} strings={strings} />
          )}
          {tab === 'stats' && <StatColumns character={character} progress={progress} strings={strings} />}
        </div>
      </div>
    </Dialog>
  );
}

/** Mọi chỉ số chia ba cột, mỗi chỉ số kèm từng nguồn đã làm nó thay đổi. Cách chia giống trang Chỉ số của bảng Nhân vật (`STAT_GROUPS`). */
function StatColumns({ character, progress, strings }: { character: CharacterPreset; progress: Progress; strings: Strings }) {
  return (
    <>
      <div className="stats-columns">
        {STAT_GROUPS.map(({ id, stats }) => (
          <section key={id} className="stats-section" data-group={id}>
            <h2>{strings.statGroups[id]}</h2>
            <ul className="stats-list">
              {stats.map((stat) => <StatRow key={stat} stat={stat} character={character} progress={progress} strings={strings} />)}
            </ul>
          </section>
        ))}
      </div>
      <p className="stats-note">{strings.statsNote}</p>
    </>
  );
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
  // Chỉ Linh Triều đổi chỉ số.
  if (from === 'anomaly') return strings.anomalies.tide.name;
  return from === 'cultivation' ? strings.realm : strings.upgrades[from as Exclude<StatOrigin, BoonId | 'rain' | 'cultivation' | 'foundation' | 'skin' | 'altar' | 'gear' | 'body' | 'extreme' | 'elixir' | 'anomaly'>].name;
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
