/**
 * @file Cụm nút đánh, đỡ, lướt, chiêu riêng và hai chiêu mang theo cho màn hình cảm ứng, kèm vòng đếm hồi chiêu.
 * Ghi thẳng vào `InputManager`, đọc hồi chiêu từ `telemetry`. Máy có chuột thì ẩn cụm này và dùng `BattleBar`.
 */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import { DEFAULT_LOADOUT, SPECIAL_SKILL_IDS, SPECIAL_SLOT_LEVELS } from '../data/skills';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { InputManager, PressAction } from '../engine/core/InputManager';
import { keepGameFocus } from './GameHUD';
import { ActionIcon, qIcon } from './actionIcons';

interface ActionPadProps {
  bus: EventBus;
  input: InputManager | null;
  strings: Strings;
}

function showCooldown(element: HTMLElement | null | undefined, seconds: number, ratio: number): void {
  if (!element) return;
  element.hidden = seconds <= 0;
  element.style.setProperty('--cooldown', ratio.toFixed(3));
  element.textContent = seconds >= 1 ? String(Math.ceil(seconds)) : seconds.toFixed(1);
}

/**
 * Các nút hành động cho cảm ứng và chuột. Phản hồi ngay lúc nhấn xuống (không đợi click), và ghi
 * thẳng vào `InputManager`. Trên máy tính cụm này ẩn đi, vì đã có `BattleBar`. Các nút chiêu và nút lướt có vòng đếm hồi,
 * đọc từ `telemetry`.
 */
export function ActionPad({ bus, input, strings }: ActionPadProps) {
  const timers = useRef<Partial<Record<PressAction, HTMLSpanElement | null>>>({});
  const [level, setLevel] = useState(1);
  const [preset, setPreset] = useState<PresetId>('phamNhan');
  useEffect(() => bus.on('preset:change', (event) => setPreset(event.preset), { replay: true }), [bus]);
  const [{ loadout: [first, second], slotLevels }, setKit] = useState<Pick<EngineEvents['loadout:change'], 'loadout' | 'slotLevels'>>({ loadout: DEFAULT_LOADOUT, slotLevels: SPECIAL_SLOT_LEVELS });

  useEffect(() => bus.on('progress:change', (event) => setLevel(event.level), { replay: true }), [bus]);

  useEffect(() => bus.on('loadout:change', setKit, { replay: true }), [bus]);

  // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
  useEffect(
    () =>
      bus.on('telemetry', (event) => {
        for (const id of SPECIAL_SKILL_IDS) showCooldown(timers.current[id], event.specialCooldowns[id], event.specialCooldownRatios[id]);
        showCooldown(timers.current.dash, event.dashCooldown, event.dashCooldownRatio);
      }),
    [bus],
  );

  const preventMenu = (event: { preventDefault(): void }): void => event.preventDefault();
  const releaseAttack = (): void => input?.setVirtualAttack(false);
  const pressAction = (action: PressAction, event: PointerEvent<HTMLButtonElement>): void => {
    input?.press(action);
    if (action !== 'attack') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    input?.setVirtualAttack(true);
  };
  const releaseBlock = (): void => input?.setVirtualBlock(false);
  const holdBlock = (event: PointerEvent<HTMLButtonElement>): void => {
    // Giữ pointer để thả tay ở ngoài nút vẫn nhả đỡ đòn.
    event.currentTarget.setPointerCapture(event.pointerId);
    input?.setVirtualBlock(true);
  };

  // `place` là chỗ của nút trong cụm, đặt bằng CSS.
  const buttons: readonly { action: PressAction; place: string; label: string; unlockLevel: number }[] = [
    { action: second, place: 'second', label: strings[second], unlockLevel: slotLevels[1] },
    { action: first, place: 'first', label: strings[first], unlockLevel: slotLevels[0] },
    { action: 'slam', place: 'slam', label: strings.states.CAST_SKILL, unlockLevel: 1 },
    { action: 'dash', place: 'dash', label: strings.dash, unlockLevel: 1 },
    { action: 'attack', place: 'attack', label: strings.states.ATTACK, unlockLevel: 1 },
  ];

  return (
    <div className="action-pad" onContextMenu={preventMenu}>
      {buttons.map(({ action, place, label, unlockLevel }) => (
        <button
          key={action}
          type="button"
          className={`pad-button pad-${place}`}
          data-action={action}
          data-locked={level < unlockLevel || undefined}
          aria-label={label}
          onMouseDown={keepGameFocus}
          onPointerDown={(event) => pressAction(action, event)}
          onPointerUp={action === 'attack' ? releaseAttack : undefined}
          onPointerCancel={action === 'attack' ? releaseAttack : undefined}
          onLostPointerCapture={action === 'attack' ? releaseAttack : undefined}
          // detail = 0 là click từ bàn phím hoặc trình đọc màn hình, không có pointerdown đi trước.
          onClick={(event) => event.detail === 0 && input?.press(action)}
        >
          <ActionIcon id={action === 'slam' ? qIcon(preset) : action} />
          {action !== 'attack' && (
            <span
              ref={(element) => { timers.current[action] = element; }}
              className="pad-cooldown"
              aria-hidden="true"
              hidden
            />
          )}
        </button>
      ))}
      <button
        type="button"
        className="pad-button pad-block"
        aria-label={strings.states.BLOCK}
        onMouseDown={keepGameFocus}
        onPointerDown={holdBlock}
        onPointerUp={releaseBlock}
        onPointerCancel={releaseBlock}
        onLostPointerCapture={releaseBlock}
      >
        <ActionIcon id="block" />
      </button>
    </div>
  );
}
