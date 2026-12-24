/**
 * @file HUD ở giữa mép dưới: cầu máu, cầu linh lực, cấp độ, thanh XP, ô kỹ năng đặc biệt và ô kỹ năng thường.
 * Chỉ hiện trên máy có chuột; cảm ứng dùng `ActionPad` và `ProgressHUD`. Phím chiêu đổi ở `InputManager` thì sửa cả `ACTION_SLOTS`.
 */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { DASH, GUARD, LOW_HP_RATIO, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { SKILL_IDS, SKILL_SLOTS, SKILLS, SPECIAL_UNLOCK_LEVELS, type SkillId, type SpecialSkillId } from '../data/skills';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { InputManager } from '../engine/core/InputManager';
import { keepGameFocus } from './GameHUD';
import { ActionIcon } from './actionIcons';
import { UpgradeIcon } from './upgradeIcons';

interface BattleBarProps {
  bus: EventBus;
  input: InputManager | null;
  strings: Strings;
}

type BarAction = SpecialSkillId | 'dash';

/** `label` in trên ô, `keys` là mọi phím dùng được và hiện khi rê chuột. Đổi phím thì sửa cả `PRESS_KEYS` trong `InputManager` và `controlList` trong `locale.ts`. */
const ACTION_SLOTS: readonly { action: BarAction; label: string; keys: string }[] = [
  { action: 'slam', label: 'Q', keys: 'Q / Space / L' },
  { action: 'dragon', label: 'E', keys: 'E / U' },
  { action: 'bagua', label: 'R', keys: 'R / O' },
  { action: 'dash', label: 'Shift', keys: 'Shift / I' },
];

/** Quét phần tối theo hồi chiêu còn lại. Bước giữa hai lần `telemetry` do transition của `--sweep` làm mượt. */
function sweep(slot: HTMLElement | null | undefined, ratio: number): void {
  if (!slot) return;
  // Chưa từng hồi chiêu thì không đặt `false`, để ô không loé sáng lúc vào ván.
  if (ratio > 0 || slot.dataset.cooling) slot.dataset.cooling = String(ratio > 0);
  slot.style.setProperty('--sweep', ratio.toFixed(3));
}

/**
 * Cụm HUD ở giữa mép dưới, theo bố cục của Grim Dawn: cầu máu và cầu linh lực hai bên, cấp độ và thanh XP ở trên, ô kỹ năng
 * đặc biệt và ô kỹ năng thường ở dưới. Màn hình cảm ứng ẩn cụm này bằng CSS và dùng `ActionPad`.
 */
export function BattleBar({ bus, input, strings }: BattleBarProps) {
  const [health, setHealth] = useState({ hp: 1, maxHp: 1 });
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const [preset, setPreset] = useState<PresetId>('phamNhan');
  const guardFill = useRef<HTMLDivElement>(null);
  const guardText = useRef<HTMLSpanElement>(null);
  const xpBar = useRef<HTMLDivElement>(null);
  const xpFill = useRef<HTMLDivElement>(null);
  const actionSlots = useRef<Partial<Record<BarAction, HTMLButtonElement | null>>>({});
  const actionTexts = useRef<Partial<Record<BarAction, HTMLSpanElement | null>>>({});
  const skillSlots = useRef<Partial<Record<SkillId, HTMLLIElement | null>>>({});

  useEffect(() => {
    const replay = { replay: true };
    const showCooldown = (action: BarAction, seconds: number, ratio: number): void => {
      sweep(actionSlots.current[action], ratio);
      const text = actionTexts.current[action];
      if (text) text.textContent = seconds <= 0 ? '' : seconds >= 1 ? String(Math.ceil(seconds)) : seconds.toFixed(1);
    };
    const subscriptions = [
      bus.on('hp:change', setHealth, replay),
      bus.on('progress:change', setProgress, replay),
      bus.on('preset:change', (event) => setPreset(event.preset), replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', (event) => {
        const { guard, isGuardBroken, xp, xpNeeded, skillCooldowns } = event;
        if (guardFill.current) {
          guardFill.current.style.transform = `translateY(${((1 - guard) * 100).toFixed(1)}%)`;
          guardFill.current.dataset.broken = String(isGuardBroken);
        }
        if (guardText.current) guardText.current.textContent = isGuardBroken ? strings.guardBroken : `${Math.round(guard * 100)}%`;
        // `xpNeeded` bằng 0 là đã đạt cấp tối đa: thanh đầy.
        if (xpFill.current) xpFill.current.style.transform = `scaleX(${xpNeeded > 0 ? (xp / xpNeeded).toFixed(3) : 1})`;
        if (xpBar.current) xpBar.current.title = xpNeeded > 0 ? `XP ${xp} / ${xpNeeded}` : strings.maxLevel;
        showCooldown('slam', event.slamCooldown, event.slamCooldownRatio);
        showCooldown('dragon', event.dragonCooldown, event.dragonCooldownRatio);
        showCooldown('bagua', event.baguaCooldown, event.baguaCooldownRatio);
        showCooldown('dash', event.dashCooldown, event.dashCooldownRatio);
        const dashSlot = actionSlots.current.dash;
        if (dashSlot) dashSlot.dataset.starved = String(guard * GUARD.max < DASH.cost);
        for (const id of SKILL_IDS) sweep(skillSlots.current[id], skillCooldowns[id]);
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, strings]);

  const press = (action: BarAction, event: PointerEvent): void => {
    if (event.button === 0) input?.press(action);
  };
  const names: Readonly<Record<BarAction, string>> = {
    slam: strings.slams[preset], dragon: strings.dragon, bagua: strings.bagua, dash: strings.dash,
  };
  const level = progress?.level ?? 1;
  // Kỹ năng có trước đứng trước, ô chưa có để trống.
  const owned = progress ? SKILL_IDS.filter((id) => progress.skills[id] > 0) : [];

  return (
    <section className="battle-bar" aria-label={strings.battleBar}>
      <div className="orb orb-hp" data-low={health.hp / health.maxHp <= LOW_HP_RATIO || undefined}>
        <div className="orb-glass">
          <div className="orb-fill" style={{ transform: `translateY(${(1 - health.hp / health.maxHp) * 100}%)` }} />
        </div>
        <span className="orb-text"><small>{strings.hp}</small>{Math.ceil(health.hp)}/{health.maxHp}</span>
      </div>

      <div className="battle-deck">
        <div className="battle-level">
          <CloudScroll />
          <strong title={strings.level}>{level}</strong>
          <CloudScroll />
        </div>
        <div ref={xpBar} className="battle-xp"><div ref={xpFill} className="battle-xp-fill" /></div>
        <div className="battle-slots">
          {ACTION_SLOTS.map(({ action, label, keys }) => {
            const unlockLevel = action === 'dash' ? 1 : SPECIAL_UNLOCK_LEVELS[action];
            const isLocked = level < unlockLevel;
            return (
              <button
                key={action}
                ref={(element) => { actionSlots.current[action] = element; }}
                type="button"
                className="battle-slot battle-action"
                data-action={action}
                data-locked={isLocked || undefined}
                aria-disabled={isLocked}
                title={`${names[action]} (${isLocked ? `${strings.unlocksAt} ${unlockLevel}` : keys})`}
                aria-label={isLocked ? `${names[action]}, ${strings.unlocksAt} ${unlockLevel}` : names[action]}
                onMouseDown={keepGameFocus}
                onPointerDown={(event) => press(action, event)}
                // detail = 0 là click từ bàn phím hoặc trình đọc màn hình, không có pointerdown đi trước.
                onClick={(event) => event.detail === 0 && input?.press(action)}
              >
                <ActionIcon id={action} />
                <span className="slot-sweep" />
                <span ref={(element) => { actionTexts.current[action] = element; }} className="slot-seconds" aria-hidden="true" />
                <kbd>{isLocked ? `${strings.level} ${unlockLevel}` : label}</kbd>
              </button>
            );
          })}
          <span className="battle-divider" />
          <ul aria-label={strings.skillSlots}>
            {Array.from({ length: SKILL_SLOTS }, (_, index) => {
              const id = owned[index];
              if (!id || !progress) return <li key={index} className="battle-slot" />;
              const isUltimate = progress.skills[id] > SKILLS[id].levels.length;
              return (
                <li
                  key={id}
                  ref={(element) => { skillSlots.current[id] = element; }}
                  className="battle-slot"
                  data-skill={id}
                  data-ultimate={isUltimate || undefined}
                  title={(isUltimate ? strings.ultimates[id] : strings.upgrades[id]).name}
                >
                  <UpgradeIcon id={id} />
                  <span className="slot-sweep" />
                  <span className="slot-level">{isUltimate ? '★' : progress.skills[id]}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="orb orb-guard">
        <div className="orb-glass"><div ref={guardFill} className="orb-fill" /></div>
        <span className="orb-text"><small>{strings.guard}</small><span ref={guardText}>100%</span></span>
      </div>
    </section>
  );
}

/** Dải mây cuộn hai bên ô cấp độ. Dải bên phải được lật bằng CSS. */
const CloudScroll = () => (
  <svg viewBox="0 0 120 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M2 18H62C74 18 76 6 88 6C96 6 99 14 92 15C87 15.500 86 10 90 10M100 18H118C108 18 110 5 118 3M22 18C22 12 32 11 33 16" />
  </svg>
);
