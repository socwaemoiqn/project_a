import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { WEAPON_SLOTS, WEAPONS, type WeaponId } from '../data/weapons';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { InputManager } from '../engine/core/InputManager';
import { keepGameFocus } from './GameHUD';
import { SkillIcon } from './skillIcons';
import { UpgradeIcon } from './weaponIcons';

interface BattleBarProps {
  bus: EventBus;
  input: InputManager | null;
  strings: Strings;
}

type SkillAction = 'skill' | 'dragon' | 'bagua' | 'dash';

/** Phím in trên ô. Đổi phím thì sửa cả `PRESS_KEYS` trong `InputManager` và `controlList` trong `locale.ts`. */
const SKILL_SLOTS: readonly { action: SkillAction; keys: string }[] = [
  { action: 'skill', keys: 'Q · L' },
  { action: 'dragon', keys: 'E · U' },
  { action: 'bagua', keys: 'R · O' },
  { action: 'dash', keys: 'Shift' },
];
const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** Quét phần tối theo hồi chiêu còn lại. Bước giữa hai lần `telemetry` do transition của `--sweep` làm mượt. */
function sweep(slot: HTMLElement | null | undefined, ratio: number): void {
  if (!slot) return;
  // Chưa từng hồi chiêu thì không đặt `false`, để ô không loé sáng lúc vào ván.
  if (ratio > 0 || slot.dataset.cooling) slot.dataset.cooling = String(ratio > 0);
  slot.style.setProperty('--sweep', ratio.toFixed(3));
}

/**
 * Cụm HUD ở giữa mép dưới, theo bố cục của Grim Dawn: cầu máu và cầu linh lực hai bên, cấp độ và thanh XP ở trên, ô chiêu
 * và pháp bảo ở dưới. Màn hình cảm ứng ẩn cụm này bằng CSS và dùng `ActionPad`.
 */
export function BattleBar({ bus, input, strings }: BattleBarProps) {
  const [health, setHealth] = useState({ hp: 1, maxHp: 1 });
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const [preset, setPreset] = useState<PresetId>('phamNhan');
  const guardFill = useRef<HTMLDivElement>(null);
  const guardText = useRef<HTMLSpanElement>(null);
  const xpBar = useRef<HTMLDivElement>(null);
  const xpFill = useRef<HTMLDivElement>(null);
  const skillSlots = useRef<Partial<Record<SkillAction, HTMLButtonElement | null>>>({});
  const skillTexts = useRef<Partial<Record<SkillAction, HTMLSpanElement | null>>>({});
  const weaponSlots = useRef<Partial<Record<WeaponId, HTMLLIElement | null>>>({});

  useEffect(() => {
    const replay = { replay: true };
    const showSkill = (action: SkillAction, seconds: number, ratio: number): void => {
      sweep(skillSlots.current[action], ratio);
      const text = skillTexts.current[action];
      if (text) text.textContent = seconds <= 0 ? '' : seconds >= 1 ? String(Math.ceil(seconds)) : seconds.toFixed(1);
    };
    const subscriptions = [
      bus.on('hp:change', setHealth, replay),
      bus.on('progress:change', setProgress, replay),
      bus.on('preset:change', (event) => setPreset(event.preset), replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', (event) => {
        const { guard, isGuardBroken, xp, xpNeeded, weaponCooldowns } = event;
        if (guardFill.current) {
          guardFill.current.style.transform = `translateY(${((1 - guard) * 100).toFixed(1)}%)`;
          guardFill.current.dataset.broken = String(isGuardBroken);
        }
        if (guardText.current) guardText.current.textContent = isGuardBroken ? strings.guardBroken : `${Math.round(guard * 100)}%`;
        // `xpNeeded` bằng 0 là đã đạt cấp tối đa: thanh đầy.
        if (xpFill.current) xpFill.current.style.transform = `scaleX(${xpNeeded > 0 ? (xp / xpNeeded).toFixed(3) : 1})`;
        if (xpBar.current) xpBar.current.title = xpNeeded > 0 ? `XP ${xp} / ${xpNeeded}` : strings.maxLevel;
        showSkill('skill', event.skillCooldown, event.skillCooldownRatio);
        showSkill('dragon', event.dragonCooldown, event.dragonCooldownRatio);
        showSkill('bagua', event.baguaCooldown, event.baguaCooldownRatio);
        showSkill('dash', event.dashCooldown, event.dashCooldownRatio);
        for (const id of WEAPON_IDS) sweep(weaponSlots.current[id], weaponCooldowns[id]);
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, strings]);

  const press = (action: SkillAction, event: PointerEvent): void => {
    if (event.button === 0) input?.press(action);
  };
  const names: Readonly<Record<SkillAction, string>> = {
    skill: strings.slams[preset], dragon: strings.dragon, bagua: strings.bagua, dash: strings.dash,
  };
  // Vũ khí có trước đứng trước, ô chưa có để trống.
  const owned = progress ? WEAPON_IDS.filter((id) => progress.weapons[id] > 0) : [];

  return (
    <section className="battle-bar" aria-label={strings.battleBar}>
      <div className="orb orb-hp">
        <div className="orb-glass">
          <div className="orb-fill" style={{ transform: `translateY(${(1 - health.hp / health.maxHp) * 100}%)` }} />
        </div>
        <span className="orb-text"><small>{strings.hp}</small>{Number(health.hp.toFixed(1))}/{health.maxHp}</span>
      </div>

      <div className="battle-deck">
        <div className="battle-level">
          <CloudScroll />
          <strong title={strings.level}>{progress?.level ?? 1}</strong>
          <CloudScroll />
        </div>
        <div ref={xpBar} className="battle-xp"><div ref={xpFill} className="battle-xp-fill" /></div>
        <div className="battle-slots">
          {SKILL_SLOTS.map(({ action, keys }) => (
            <button
              key={action}
              ref={(element) => { skillSlots.current[action] = element; }}
              type="button"
              className="battle-slot battle-skill"
              data-skill={action}
              title={`${names[action]} (${keys})`}
              aria-label={names[action]}
              onMouseDown={keepGameFocus}
              onPointerDown={(event) => press(action, event)}
              // detail = 0 là click từ bàn phím hoặc trình đọc màn hình, không có pointerdown đi trước.
              onClick={(event) => event.detail === 0 && input?.press(action)}
            >
              <SkillIcon id={action} />
              <span className="slot-sweep" />
              <span ref={(element) => { skillTexts.current[action] = element; }} className="slot-seconds" aria-hidden="true" />
              <kbd>{keys}</kbd>
            </button>
          ))}
          <span className="battle-divider" />
          <ul aria-label={strings.weaponSlots}>
            {Array.from({ length: WEAPON_SLOTS }, (_, index) => {
              const id = owned[index];
              if (!id || !progress) return <li key={index} className="battle-slot" />;
              const isEvolved = progress.weapons[id] > WEAPONS[id].levels.length;
              return (
                <li
                  key={id}
                  ref={(element) => { weaponSlots.current[id] = element; }}
                  className="battle-slot"
                  data-weapon={id}
                  data-evolved={isEvolved || undefined}
                  title={(isEvolved ? strings.evolutions[id] : strings.upgrades[id]).name}
                >
                  <UpgradeIcon id={id} />
                  <span className="slot-sweep" />
                  <span className="slot-level">{isEvolved ? '★' : progress.weapons[id]}</span>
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
