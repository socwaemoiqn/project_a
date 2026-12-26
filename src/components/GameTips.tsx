/**
 * @file Lời nhắc trong trận, dưới thanh tiến trình: mẹo chơi hiện đúng lúc, và thẻ giới thiệu khi ô E hoặc R vừa mở.
 * Chỉ nghe sự kiện của engine, không có luật chơi. Nhịp ở src/data/tips.ts, tắt mẹo và thẻ giới thiệu trong `SettingsDialog`. Chỉ hiện trên máy có chuột.
 */
import { useEffect, useRef, useState } from 'react';
import { LOW_HP_RATIO, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import {
  DEFAULT_LOADOUT, SKILL_IDS, SKILLS, SPECIAL_SLOT_LEVELS, type SkillId, type SpecialLoadout, type SpecialSkillId,
} from '../data/skills';
import { TIP_IDS, TIP_RULES, URGENT_TIP_IDS, type TipId } from '../data/tips';
import { CARD_BATCH, ULTIMATE_PASSIVE_LEVEL } from '../data/upgrades';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { ActionIcon } from './actionIcons';
import { ActionInfo, nameOfAction } from './SkillInfo';
import { useSettings } from './useSettings';

interface GameTipsProps {
  bus: EventBus;
  strings: Strings;
}

type Progress = EngineEvents['progress:change'];
/** `special` là chiêu mà lời nhắc nói tới, `skill` là kỹ năng thường đang chờ tu vi. */
type Notice =
  | { kind: 'tip'; id: TipId; special?: SpecialSkillId; skill?: SkillId }
  | { kind: 'unlock'; special: SpecialSkillId };

const SLOT_KEYS = ['E', 'R'] as const;
const keyOf = (id: SpecialSkillId, loadout: SpecialLoadout): string => (id === 'slam' ? 'Q' : id === loadout[0] ? SLOT_KEYS[0] : SLOT_KEYS[1]);

export function GameTips({ bus, strings }: GameTipsProps) {
  const { isTipsEnabled, isInfoEnabled } = useSettings(bus);
  /** Đọc qua ref, để bật tắt giữa ván không làm mất danh sách mẹo đã hiện. */
  const isEnabled = useRef({ tip: isTipsEnabled, unlock: isInfoEnabled });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [preset, setPreset] = useState<PresetId>('phamNhan');
  const [loadout, setLoadout] = useState<SpecialLoadout>(DEFAULT_LOADOUT);

  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  useEffect(() => bus.on('loadout:change', (event) => setLoadout(event.loadout), { replay: true }), [bus]);
  useEffect(() => bus.on('progress:change', setProgress, { replay: true }), [bus]);

  useEffect(() => {
    isEnabled.current = { tip: isTipsEnabled, unlock: isInfoEnabled };
    setNotice((shown) => (shown && !isEnabled.current[shown.kind] ? null : shown));
  }, [isTipsEnabled, isInfoEnabled]);

  useEffect(() => {
    let now = 0;
    let nextAt: number = TIP_RULES.firstAt;
    let shown: Notice | null = null;
    let shownUntil = 0;
    let isLowHp = false;
    let hasBoss = false;
    let hasChampion = false;
    let hasDashed = false;
    let guard = 1;
    let current: Progress | null = null;
    /** Những thứ phải báo ngay khi có chỗ, kể cả lúc nguy hiểm. */
    const queue: Notice[] = [];
    const seen = new Set<TipId>();
    let slots: SpecialLoadout = DEFAULT_LOADOUT;
    /** Lần cuối mỗi chiêu còn đang hồi hoặc còn khoá. */
    const busyAt: Partial<Record<SpecialSkillId, number>> = {};

    const show = (next: Notice | null): void => {
      if (next === shown) return;
      shown = next;
      setNotice(next);
    };
    const restart = (): void => {
      now = 0;
      guard = 1;
      nextAt = TIP_RULES.firstAt;
      hasBoss = hasChampion = hasDashed = false;
      queue.length = 0;
      seen.clear();
      for (const id of Object.keys(busyAt) as SpecialSkillId[]) delete busyAt[id];
      show(null);
    };
    /** Chỉ xét chiêu đang mang: người chơi có thể đã đổi chiêu ở menu. */
    const idleSpecial = (): SpecialSkillId | undefined =>
      (['slam', ...slots] as const).find((id) => now - (busyAt[id] ?? now) >= TIP_RULES.idleSpecial);
    /** Kỹ năng đã đủ cấp nhưng thiếu tu vi để lên tối thượng. */
    const waitingSkill = (): SkillId | undefined => SKILL_IDS.find((id) => current !== null
      && current.skills[id] === SKILLS[id].levels.length && current.passives[SKILLS[id].ultimate.passive] < ULTIMATE_PASSIVE_LEVEL);
    /** Mẹo này có hợp lúc này không. */
    const match = (id: (typeof TIP_IDS)[number]): Notice | null => {
      const tip: Notice = { kind: 'tip', id };
      switch (id) {
        case 'guard':
          return guard < TIP_RULES.lowGuard ? tip : null;
        case 'champion':
          return hasChampion ? tip : null;
        case 'tribulation':
          return current && current.pacts.length > 0 ? tip : null;
        case 'ultimate': {
          const skill = waitingSkill();
          return skill ? { ...tip, skill } : null;
        }
        case 'special': {
          const special = idleSpecial();
          return special ? { ...tip, special } : null;
        }
        case 'dash':
          return !hasDashed && now >= TIP_RULES.dashAt ? tip : null;
        case 'block':
          return now >= TIP_RULES.blockAt ? tip : null;
        case 'stats':
          return now >= TIP_RULES.statsAt ? tip : null;
      }
    };
    const pick = (): Notice | null => {
      for (const id of TIP_IDS) {
        const tip = seen.has(id) ? null : match(id);
        if (!tip) continue;
        seen.add(id);
        return tip;
      }
      return null;
    };

    const subscriptions = [
      bus.on('loadout:change', (event) => { slots = event.loadout; }, { replay: true }),
      bus.on('hp:change', ({ hp, maxHp }) => { isLowHp = hp / maxHp <= LOW_HP_RATIO; }, { replay: true }),
      bus.on('champion:appeared', () => { hasChampion = true; }),
      bus.on('boss:crush', () => {
        if (!isEnabled.current.tip || seen.has('crush')) return;
        seen.add('crush');
        queue.push({ kind: 'tip', id: 'crush' });
      }),
      bus.on('boss:warning', () => { hasBoss = true; }),
      bus.on('boss:change', (boss) => { hasBoss = boss !== null; }, { replay: true }),
      bus.on('progress:change', (event) => {
        const before = current?.level ?? event.level;
        current = event;
        // Ván được đặt lại thì cấp tụt về 1.
        if (event.level < before) restart();
        SPECIAL_SLOT_LEVELS.forEach((level, slot) => {
          if (isEnabled.current.unlock && before < level && event.level >= level) queue.push({ kind: 'unlock', special: slots[slot] });
        });
        if (isEnabled.current.tip && before < CARD_BATCH.fromLevel && event.level >= CARD_BATCH.fromLevel) queue.push({ kind: 'tip', id: 'cards' });
      }, { replay: true }),
      // Theo nhịp telemetry, nhưng chỉ đổi state khi lời nhắc đổi.
      bus.on('telemetry', ({ stageTime, guard: spirit, dashCooldown, specialCooldowns }) => {
        if (stageTime < now) restart();
        now = stageTime;
        guard = spirit;
        hasDashed ||= dashCooldown > 0;
        const level = current?.level ?? 1;
        for (const id of ['slam', ...slots] as const) {
          const slot = slots.findIndex((other) => other === id);
          const isLocked = slot >= 0 && level < SPECIAL_SLOT_LEVELS[slot];
          if (isLocked || specialCooldowns[id] > 0 || busyAt[id] === undefined) busyAt[id] = now;
        }
        const isTense = isLowHp || hasBoss;
        if (shown) {
          const isInterrupted = isTense && shown.kind === 'tip' && !URGENT_TIP_IDS.some((id) => shown?.kind === 'tip' && shown.id === id);
          if (now < shownUntil && !isInterrupted) return;
          show(null);
          nextAt = Math.max(nextAt, now + TIP_RULES.gap);
        }
        // Có thể đã bị tắt trong lúc chờ.
        const queued = queue.shift();
        const urgent = queued && isEnabled.current[queued.kind] ? queued : undefined;
        const next = urgent ?? (isEnabled.current.tip && !isTense && now >= nextAt ? pick() : null);
        if (!next) return;
        shownUntil = now + (next.kind === 'unlock' ? TIP_RULES.unlockDuration : TIP_RULES.duration);
        show(next);
      }),
    ];
    return () => {
      subscriptions.forEach((unsubscribe) => unsubscribe());
      setNotice(null);
    };
  }, [bus]);

  return (
    <div className="game-tips" role="status">
      {notice?.kind === 'unlock' && progress && (
        <section className="skill-info skill-unlock jade-panel" data-action={notice.special}>
          <ActionIcon id={notice.special} />
          <div>
            <ActionInfo
              action={notice.special}
              preset={preset}
              values={progress.stats.values}
              strings={strings}
              note={`${strings.justUnlocked} · ${strings.key} ${keyOf(notice.special, loadout)}`}
            />
          </div>
        </section>
      )}
      {notice?.kind === 'tip' && <p className="game-tip"><b>{strings.tip}</b> {textOf(notice, preset, loadout, strings)}</p>}
    </div>
  );
}

/** Điền tên và phím vào các chỗ `{...}` trong lời nhắc. */
function textOf({ id, special, skill }: Extract<Notice, { kind: 'tip' }>, preset: PresetId, loadout: SpecialLoadout, strings: Strings): string {
  const values: Record<string, string> = { size: String(CARD_BATCH.size) };
  if (special) {
    values.key = keyOf(special, loadout);
    values.name = nameOfAction(special, preset, strings);
  }
  if (skill) {
    values.name = strings.upgrades[skill].name;
    values.passive = strings.upgrades[SKILLS[skill].ultimate.passive].name;
  }
  return strings.tips[id].replace(/\{(\w+)\}/g, (hole, key: string) => values[key] ?? hole);
}
