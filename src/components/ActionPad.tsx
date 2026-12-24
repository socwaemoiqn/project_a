import { useEffect, useRef, type PointerEvent } from 'react';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { InputManager, PressAction } from '../engine/core/InputManager';
import { keepGameFocus } from './GameHUD';

interface ActionPadProps {
  bus: EventBus;
  input: InputManager | null;
  strings: Strings;
}

const ICONS = {
  attack: 'M19 3h2v2L10 16l2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2z',
  block: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z',
  dash: 'M3 5l8 7-8 7v-4l4-3-4-3zM12 5l9 7-9 7v-4l4-3-4-3z',
  // Đầu rồng nhìn nghiêng.
  dragon: 'M3 3l6 3 1-4 3 5 5 1 4 4-1 3-5-1 3 3-3 3-6-3-2 5-2-5-4 1 2-4-3-2 4-1z',
  // Khung bát quái, một vạch liền và một vạch đứt.
  bagua: 'M8 1h8l7 7v8l-7 7H8l-7-7V8zM9 3.500L3.500 9v6L9 20.500h6l5.500-5.500V9L15 3.500zM7 8h10v2.500H7zM7 13.500h4V16H7zM13 13.500h4V16h-4z',
  skill: 'M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z',
} as const;

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
);

function showCooldown(element: HTMLElement | null, seconds: number, ratio: number): void {
  if (!element) return;
  element.hidden = seconds <= 0;
  element.style.setProperty('--cooldown', ratio.toFixed(3));
  element.textContent = seconds >= 1 ? String(Math.ceil(seconds)) : seconds.toFixed(1);
}

/**
 * Các nút hành động cho cảm ứng và chuột. Phản hồi ngay lúc nhấn xuống (không đợi click), và ghi
 * thẳng vào `InputManager`. Các nút chiêu và nút lướt có vòng đếm hồi, đọc từ `telemetry`.
 */
export function ActionPad({ bus, input, strings }: ActionPadProps) {
  const skillTimer = useRef<HTMLSpanElement>(null);
  const dragonTimer = useRef<HTMLSpanElement>(null);
  const baguaTimer = useRef<HTMLSpanElement>(null);
  const dashTimer = useRef<HTMLSpanElement>(null);

  // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
  useEffect(
    () =>
      bus.on('telemetry', (event) => {
        const { skillCooldown, skillCooldownRatio, dragonCooldown, dragonCooldownRatio } = event;
        const { baguaCooldown, baguaCooldownRatio, dashCooldown, dashCooldownRatio } = event;
        showCooldown(skillTimer.current, skillCooldown, skillCooldownRatio);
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
    bagua: strings.bagua, dragon: strings.dragon, skill: strings.states.CAST_SKILL, dash: strings.dash, attack: strings.states.ATTACK,
  };
  const timers = { bagua: baguaTimer, dragon: dragonTimer, skill: skillTimer, dash: dashTimer };

  return (
    <div className="action-pad" onContextMenu={preventMenu}>
      {(['bagua', 'dragon', 'skill', 'dash', 'attack'] as const).map((action) => (
        <button
          key={action}
          type="button"
          className={`pad-button pad-${action}`}
          aria-label={labels[action]}
          onMouseDown={keepGameFocus}
          onPointerDown={(event) => pressAction(action, event)}
          onPointerUp={action === 'attack' ? releaseAttack : undefined}
          onPointerCancel={action === 'attack' ? releaseAttack : undefined}
          onLostPointerCapture={action === 'attack' ? releaseAttack : undefined}
          // detail = 0 là click từ bàn phím hoặc trình đọc màn hình, không có pointerdown đi trước.
          onClick={(event) => event.detail === 0 && input?.press(action)}
        >
          <Icon path={ICONS[action]} />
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
        <Icon path={ICONS.block} />
      </button>
    </div>
  );
}
