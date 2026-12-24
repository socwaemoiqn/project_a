/**
 * @file Cụm nút đánh, đỡ, lướt và ba chiêu cho màn hình cảm ứng, kèm vòng đếm hồi chiêu.
 * Ghi thẳng vào `InputManager`, đọc hồi chiêu từ `telemetry`. Máy có chuột thì ẩn cụm này và dùng `BattleBar`.
 */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Strings } from '../data/locale';
import { SPECIAL_UNLOCK_LEVELS, type SpecialSkillId } from '../data/skills';
import type { EventBus } from '../engine/core/EventBus';
import type { InputManager, PressAction } from '../engine/core/InputManager';
import { keepGameFocus } from './GameHUD';
import { ActionIcon } from './actionIcons';

interface ActionPadProps {
  bus: EventBus;
  input: InputManager | null;
  strings: Strings;
}

function showCooldown(element: HTMLElement | null, seconds: number, ratio: number): void {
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
  const slamTimer = useRef<HTMLSpanElement>(null);
  const dragonTimer = useRef<HTMLSpanElement>(null);
  const baguaTimer = useRef<HTMLSpanElement>(null);
  const dashTimer = useRef<HTMLSpanElement>(null);
  const [level, setLevel] = useState(1);

  useEffect(() => bus.on('progress:change', (event) => setLevel(event.level), { replay: true }), [bus]);

  // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
  useEffect(
    () =>
      bus.on('telemetry', (event) => {
        const { slamCooldown, slamCooldownRatio, dragonCooldown, dragonCooldownRatio } = event;
        const { baguaCooldown, baguaCooldownRatio, dashCooldown, dashCooldownRatio } = event;
        showCooldown(slamTimer.current, slamCooldown, slamCooldownRatio);
        showCooldown(dragonTimer.current, dragonCooldown, dragonCooldownRatio);
        showCooldown(baguaTimer.current, baguaCooldown, baguaCooldownRatio);
        showCooldown(dashTimer.current, dashCooldown, dashCooldownRatio);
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

  const labels = {
    bagua: strings.bagua, dragon: strings.dragon, slam: strings.states.CAST_SKILL, dash: strings.dash, attack: strings.states.ATTACK,
  };
  const timers = { bagua: baguaTimer, dragon: dragonTimer, slam: slamTimer, dash: dashTimer };

  return (
    <div className="action-pad" onContextMenu={preventMenu}>
      {(['bagua', 'dragon', 'slam', 'dash', 'attack'] as const).map((action) => (
        <button
          key={action}
          type="button"
          className={`pad-button pad-${action}`}
          data-locked={(action in SPECIAL_UNLOCK_LEVELS && level < SPECIAL_UNLOCK_LEVELS[action as SpecialSkillId]) || undefined}
          aria-label={labels[action]}
          onMouseDown={keepGameFocus}
          onPointerDown={(event) => pressAction(action, event)}
          onPointerUp={action === 'attack' ? releaseAttack : undefined}
          onPointerCancel={action === 'attack' ? releaseAttack : undefined}
          onLostPointerCapture={action === 'attack' ? releaseAttack : undefined}
          // detail = 0 là click từ bàn phím hoặc trình đọc màn hình, không có pointerdown đi trước.
          onClick={(event) => event.detail === 0 && input?.press(action)}
        >
          <ActionIcon id={action} />
          {action !== 'attack' && (
            <span
              ref={timers[action]}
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
