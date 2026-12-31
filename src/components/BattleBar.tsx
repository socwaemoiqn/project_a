/**
 * @file HUD ở giữa mép dưới: cầu máu, cầu linh lực, cấp độ, thanh XP, ô kỹ năng đặc biệt, ô kỹ năng thường và ô thẻ chờ (phím F, hoặc chữ thập lên trên tay cầm).
 * Chỉ hiện trên máy có chuột; cảm ứng dùng `ActionPad` và `ProgressHUD`. Phím chiêu đổi ở `InputManager` thì sửa cả `listSlots`.
 * Ô Q ghi phần sát thương cộng thêm của Bất Khuất Quyền theo máu đã mất. Ô E và R hiện hai chiêu người chơi mang theo, lấy từ `loadout:change`. Ô kỹ năng thường có dấu hệ ở góc trên. Rê chuột vào ô thì hiện mô tả bằng `SkillInfo`, nếu bật trong Cài đặt.
 * Bên trái cấp là icon Ngũ Hành Đại Trận kèm vòng hồi chiêu khi đã đủ năm hệ. Bên phải có dấu Thiên Nghịch Châu: sáng là còn, xám là đã dùng. Đã đổi sức mạnh ở Tế đàn thì có nhãn tím trên cầu máu.
 */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type SyntheticEvent } from 'react';
import { DASH, GUARD, LOW_HP_RATIO, type PresetId } from '../data/characterConfig';
import { ENCOUNTERS } from '../data/encounters';
import type { Strings } from '../data/locale';
import {
  DEFAULT_LOADOUT, SKILL_IDS, SKILLS, SPECIAL_SKILL_IDS, SPECIAL_SLOT_LEVELS, type SkillId, type SlotLevels, type SpecialLoadout,
} from '../data/skills';
import { CARD_BATCH } from '../data/upgrades';
import { BASE_SKILL_SLOTS } from '../data/unlocks';
import { fiveInterval, fiveRank, hasFiveElements } from '../data/fiveElements';
import { qTitle } from '../data/skinSkills';
import { fistBonus, UNYIELDING_FIST } from '../data/unyieldingFist';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { InputManager } from '../engine/core/InputManager';
import { keepGameFocus } from './GameHUD';
import { ActionIcon, qIcon } from './actionIcons';
import { describeFive, ElementMark, ElementSign, FiveSealIcon } from './ElementBadge';
import { PearlOrb } from './PearlOrb';
import { ActionInfo, describeGuard, InfoBody, SkillInfo, type BarAction } from './SkillInfo';
import { UpgradeIcon } from './upgradeIcons';
import { useSettings } from './useSettings';

interface BattleBarProps {
  bus: EventBus;
  input: InputManager | null;
  strings: Strings;
}

/** Ô đang được rê chuột vào hoặc focus. `x` là giữa ô, tính bằng phần trăm bề ngang của cả cụm để không phụ thuộc cỡ HUD. */
type Hovered = { x: number } & HoverTarget;
type HoverTarget = { kind: 'action'; id: BarAction } | { kind: 'skill'; id: SkillId } | { kind: 'cards' } | { kind: 'five' };

interface ActionSlot {
  action: BarAction;
  /** In trên ô. */
  label: string;
  /** Mọi phím dùng được, hiện khi rê chuột. */
  keys: string;
  /** Đạt cấp này thì dùng được. */
  unlockLevel: number;
}

/** Đổi phím thì sửa cả `PRESS_KEYS` và `SLOT_KEYS` trong `InputManager`, và `controlList` trong `locale.ts`. */
const listSlots = ([first, second]: SpecialLoadout, slotLevels: SlotLevels): readonly ActionSlot[] => [
  { action: 'slam', label: 'Q', keys: 'Q / Space / L', unlockLevel: 1 },
  { action: first, label: 'E', keys: 'E / U', unlockLevel: slotLevels[0] },
  { action: second, label: 'R', keys: 'R / O', unlockLevel: slotLevels[1] },
  { action: 'dash', label: 'Shift', keys: 'Shift / I', unlockLevel: 1 },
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
  const [isPoisoned, setIsPoisoned] = useState(false);
  const [hasAltar, setHasAltar] = useState(false);
  const [extreme, setExtreme] = useState<EngineEvents['extreme:change']['state']>('locked');
  const extremeFill = useRef<HTMLSpanElement>(null);
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const [preset, setPreset] = useState<PresetId>('phamNhan');
  const [pearl, setPearl] = useState<EngineEvents['pearl:change']['state']>('none');
  const [{ loadout, slotLevels, slots: skillSlotCount }, setKit] = useState<Pick<EngineEvents['loadout:change'], 'loadout' | 'slotLevels' | 'slots'>>({ loadout: DEFAULT_LOADOUT, slotLevels: SPECIAL_SLOT_LEVELS, slots: BASE_SKILL_SLOTS });
  const { isInfoEnabled } = useSettings(bus);
  const [hovered, setHovered] = useState<Hovered | null>(null);
  // Chỉ đổi khi tu luyện, thẻ hay cây Thể Tu đổi, nên đặt state theo nhịp telemetry không gây re-render thừa.
  const [guardMax, setGuardMax] = useState<number>(GUARD.max);
  const [dashCost, setDashCost] = useState<number>(DASH.cost);
  const guardFill = useRef<HTMLDivElement>(null);
  const guardText = useRef<HTMLSpanElement>(null);
  const xpBar = useRef<HTMLDivElement>(null);
  const xpFill = useRef<HTMLDivElement>(null);
  const actionSlots = useRef<Partial<Record<BarAction, HTMLButtonElement | null>>>({});
  const actionTexts = useRef<Partial<Record<BarAction, HTMLSpanElement | null>>>({});
  const skillSlots = useRef<Partial<Record<SkillId, HTMLLIElement | null>>>({});
  const fiveSlot = useRef<HTMLSpanElement>(null);
  const fiveText = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const replay = { replay: true };
    const showCooldown = (action: BarAction, seconds: number, ratio: number): void => {
      sweep(actionSlots.current[action], ratio);
      const text = actionTexts.current[action];
      if (text) text.textContent = seconds <= 0 ? '' : seconds >= 1 ? String(Math.ceil(seconds)) : seconds.toFixed(1);
    };
    const subscriptions = [
      bus.on('hp:change', setHealth, replay),
      bus.on('player:poison', (event) => setIsPoisoned(event.isPoisoned), replay),
      bus.on('progress:change', setProgress, replay),
      bus.on('altar:change', ({ isTaken }) => setHasAltar(isTaken), replay),
      bus.on('pearl:change', ({ state }) => setPearl(state), replay),
      bus.on('preset:change', (event) => setPreset(event.preset), replay),
      bus.on('extreme:change', ({ state }) => setExtreme(state), replay),
      bus.on('loadout:change', setKit, replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', (event) => {
        const { guard, isGuardBroken, xp, xpNeeded, skillCooldowns } = event;
        if (guardFill.current) {
          guardFill.current.style.transform = `translateY(${((1 - guard) * 100).toFixed(1)}%)`;
          guardFill.current.dataset.broken = String(isGuardBroken);
        }
        if (extremeFill.current) extremeFill.current.style.transform = `scaleX(${event.extreme.toFixed(3)})`;
        if (guardText.current) guardText.current.textContent = isGuardBroken ? strings.guardBroken : `${Math.round(guard * event.guardMax)}/${event.guardMax}`;
        setGuardMax(event.guardMax);
        setDashCost(event.dashCost);
        // `xpNeeded` bằng 0 là đã đạt cấp tối đa: thanh đầy.
        if (xpFill.current) xpFill.current.style.transform = `scaleX(${xpNeeded > 0 ? (xp / xpNeeded).toFixed(3) : 1})`;
        if (xpBar.current) xpBar.current.title = xpNeeded > 0 ? `XP ${xp} / ${xpNeeded}` : strings.maxLevel;
        // Chiêu không mang theo thì không có ô, và `showCooldown` bỏ qua.
        for (const id of SPECIAL_SKILL_IDS) showCooldown(id, event.specialCooldowns[id], event.specialCooldownRatios[id]);
        showCooldown('dash', event.dashCooldown, event.dashCooldownRatio);
        const dashSlot = actionSlots.current.dash;
        if (dashSlot) dashSlot.dataset.starved = String(guard * event.guardMax < event.dashCost);
        for (const id of SKILL_IDS) sweep(skillSlots.current[id], skillCooldowns[id]);
        sweep(fiveSlot.current, event.fiveCooldownRatio);
        if (fiveText.current) fiveText.current.textContent = event.fiveCooldown > 0 ? String(Math.ceil(event.fiveCooldown)) : '';
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus, strings]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'KeyF') bus.emit('cmd:cards', {});
      if (event.code === 'KeyV') bus.emit('cmd:extreme', {});
    };
    window.addEventListener('keydown', onKeyDown);
    const offPad = bus.on('gamepad:press', ({ action }) => {
      if (action === 'cards') bus.emit('cmd:cards', {});
      if (action === 'extreme') bus.emit('cmd:extreme', {});
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      offPad();
    };
  }, [bus]);

  // Ô đang rê có thể biến mất khi ván được đặt lại, lúc đó trình duyệt không báo con trỏ đã rời đi.
  useEffect(() => bus.on('preset:change', () => setHovered(null)), [bus]);

  const hoverProps = (target: HoverTarget) => {
    const enter = ({ currentTarget }: SyntheticEvent<HTMLElement>): void => {
      const bar = currentTarget.closest('.battle-bar');
      if (!bar) return;
      const slot = currentTarget.getBoundingClientRect();
      const { left, width } = bar.getBoundingClientRect();
      setHovered({ ...target, x: ((slot.left + slot.width / 2 - left) / width) * 100 });
    };
    const leave = (): void => setHovered(null);
    return { onPointerEnter: enter, onPointerLeave: leave, onFocus: enter, onBlur: leave };
  };
  const press = (action: BarAction, event: PointerEvent): void => {
    if (event.button === 0) input?.press(action);
  };
  const level = progress?.level ?? 1;
  // Bất Khuất Quyền mạnh dần khi mất máu: ô sáng lên và ghi phần sát thương cộng thêm.
  const bonus = fistBonus(health.hp / health.maxHp);
  const isFurious = bonus >= UNYIELDING_FIST.showFrom;
  const isFive = progress ? hasFiveElements(progress.skills) : false;
  // Kỹ năng có trước đứng trước, ô chưa có để trống.
  const slots = listSlots(loadout, slotLevels);
  const cards = progress?.pendingCards ?? 0;
  const isBatching = level >= CARD_BATCH.fromLevel;
  const cardsText = strings.cardsText.replace('{level}', String(CARD_BATCH.fromLevel)).replace('{size}', String(CARD_BATCH.size));
  const hoveredSlot = hovered?.kind === 'action' ? slots.find(({ action }) => action === hovered.id) : undefined;
  const owned = progress ? SKILL_IDS.filter((id) => progress.skills[id] > 0) : [];

  return (
    <section className="battle-bar" aria-label={strings.battleBar}>
      <div className="orb orb-hp" data-low={health.hp / health.maxHp <= LOW_HP_RATIO || undefined} data-poisoned={isPoisoned || undefined}>
        {isPoisoned && <p className="orb-poison" role="status"><ElementSign element="wood" strings={strings} />{strings.poisoned}</p>}
        <div className="orb-glass">
          <div className="orb-fill" style={{ transform: `translateY(${(1 - health.hp / health.maxHp) * 100}%)` }} />
        </div>
        {hasAltar && <AltarMark strings={strings} />}
        <span className="orb-text"><small>{strings.hp}</small>{Math.ceil(health.hp)}/{health.maxHp}</span>
      </div>

      <div className="battle-deck">
        {extreme !== 'locked' && (
          <button type="button" className="extreme-meter" data-state={extreme} title={strings.extremeHint} aria-label={`${strings.extreme}. ${strings.extremeHint}`}
            onClick={() => bus.emit('cmd:extreme', {})} onMouseDown={keepGameFocus}>
            <b>{extreme === 'charging' ? strings.extremeMeter : strings.extreme}</b>
            <span className="extreme-track"><span ref={extremeFill} /></span>
            <kbd>V</kbd>
          </button>
        )}
        <div className="battle-level">
          {isFive && (
            <span ref={fiveSlot} className="five-slot" tabIndex={0} role="img" aria-label={strings.nguHanh} {...hoverProps({ kind: 'five' })}>
              <FiveSealIcon />
              <span className="slot-sweep" />
              <span ref={fiveText} className="five-seconds" aria-hidden="true" />
            </span>
          )}
          <CloudScroll />
          <strong title={strings.level}>{level}</strong>
          <CloudScroll />
          {pearl !== 'none' && (
            <span className="pearl-seal" role="img" aria-label={pearl === 'used' ? strings.pearl.spent : strings.pearl.ready} title={pearl === 'used' ? strings.pearl.spent : strings.pearl.ready}>
              <PearlOrb isSpent={pearl === 'used'} />
            </span>
          )}
        </div>
        <div ref={xpBar} className="battle-xp"><div ref={xpFill} className="battle-xp-fill" /></div>
        <div className="battle-slots">
          {slots.map(({ action, label, keys, unlockLevel }) => {
            const isLocked = level < unlockLevel;
            const name = strings[action === 'slam' ? qTitle(preset, isFive) : action];
            return (
              <button
                key={action}
                ref={(element) => { actionSlots.current[action] = element; }}
                type="button"
                className="battle-slot battle-action"
                data-action={action}
                data-locked={isLocked || undefined}
                data-fury={(action === 'slam' && isFurious) || undefined}
                data-five={(action === 'slam' && isFive) || undefined}
                style={action === 'slam' ? { '--fury': (bonus / UNYIELDING_FIST.maxBonus).toFixed(2) } as CSSProperties : undefined}
                aria-disabled={isLocked}
                aria-label={isLocked ? `${name}, ${strings.unlocksAt} ${unlockLevel}` : `${name} (${keys})`}
                {...hoverProps({ kind: 'action', id: action })}
                onMouseDown={keepGameFocus}
                onPointerDown={(event) => press(action, event)}
                // detail = 0 là click từ bàn phím hoặc trình đọc màn hình, không có pointerdown đi trước.
                onClick={(event) => event.detail === 0 && input?.press(action)}
              >
                <ActionIcon id={action === 'slam' ? qIcon(preset, isFive) : action} />
                <span className="slot-sweep" />
                <span ref={(element) => { actionTexts.current[action] = element; }} className="slot-seconds" aria-hidden="true" />
                {action === 'slam' && isFurious && <span className="slot-level">+{Math.round(bonus * 100)}%</span>}
                <kbd>{isLocked ? `${strings.level} ${unlockLevel}` : label}</kbd>
              </button>
            );
          })}
          <span className="battle-divider" />
          <ul aria-label={strings.skillSlots}>
            {Array.from({ length: skillSlotCount }, (_, index) => {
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
                  aria-label={(isUltimate ? strings.ultimates[id] : strings.upgrades[id]).name}
                  {...hoverProps({ kind: 'skill', id })}
                >
                  <UpgradeIcon id={id} isUltimate={isUltimate} />
                  <span className="slot-sweep" />
                  <ElementMark source={id} strings={strings} />
                  <span className="slot-level">{isUltimate ? '★' : progress.skills[id]}</span>
                </li>
              );
            })}
          </ul>
          <span className="battle-divider" />
          <button
            type="button"
            className="battle-slot battle-cards"
            data-ready={cards > 0 || undefined}
            aria-disabled={cards === 0}
            aria-label={`${strings.cards} ${cards}/${CARD_BATCH.size} (F)`}
            {...hoverProps({ kind: 'cards' })}
            onMouseDown={keepGameFocus}
            onClick={() => bus.emit('cmd:cards', {})}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2h12v16H8zM4 6h2v14h10v2H4zM14 5l-3 5 3 5 3-5z" fillRule="evenodd" /></svg>
            {isBatching && <span className="slot-level">{cards}/{CARD_BATCH.size}</span>}
            <kbd>{isBatching ? 'F' : `${strings.level} ${CARD_BATCH.fromLevel}`}</kbd>
          </button>
        </div>
      </div>

      <div className="orb orb-guard" title={describeGuard(strings, guardMax)}>
        <div className="orb-glass"><div ref={guardFill} className="orb-fill" /></div>
        <span className="orb-text"><small>{strings.guard}</small><span ref={guardText}>{guardMax}/{guardMax}</span></span>
      </div>

      {isInfoEnabled && hovered && progress && (
        <div className="skill-info slot-info jade-panel" role="tooltip" style={{ left: `${hovered.x}%` }}>
          {hoveredSlot && (
            <ActionInfo
              action={hoveredSlot.action}
              preset={preset}
              values={progress.stats.values}
              guardMax={guardMax}
              dashCost={dashCost}
              strings={strings}
              note={level < hoveredSlot.unlockLevel ? `${strings.unlocksAt} ${hoveredSlot.unlockLevel}` : hoveredSlot.keys}
            />
          )}
          {hovered.kind === 'skill' && progress.skills[hovered.id] > 0 && <SkillInfo id={hovered.id} progress={progress} strings={strings} />}
          {hovered.kind === 'five' && <InfoBody name={strings.nguHanh} note={`${fiveInterval(fiveRank(progress.skills))}s`} text={describeFive(strings)} />}
          {hovered.kind === 'cards' && <InfoBody name={strings.cards} note={`${cards}/${CARD_BATCH.size}`} text={cardsText} />}
        </div>
      )}
    </section>
  );
}

/** Nhãn trên cầu máu nhắc rằng máu tối đa đã đổi lấy sát thương. */
function AltarMark({ strings }: { strings: Strings }) {
  const altar = ENCOUNTERS.altar;
  if (altar.kind !== 'offer') return null;
  const gain = Math.round(altar.damageGain * 100);
  const label = `${strings.encounters.altar.name}: -${Math.round(altar.hpCost * 100)}% ${strings.hp}, +${gain}%`;
  return (
    <p className="orb-altar" role="status" aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3 3 4 5 4 7a4 4 0 01-8 0c0-2 1-4 4-7zM4 15h16l-2 3h-3l1 4H8l1-4H6z" /></svg>
      +{gain}%
    </p>
  );
}

/** Dải mây cuộn hai bên ô cấp độ. Dải bên phải được lật bằng CSS. */
const CloudScroll = () => (
  <svg viewBox="0 0 120 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M2 18H62C74 18 76 6 88 6C96 6 99 14 92 15C87 15.500 86 10 90 10M100 18H118C108 18 110 5 118 3M22 18C22 12 32 11 33 16" />
  </svg>
);
