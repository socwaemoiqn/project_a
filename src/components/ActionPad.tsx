import type { PointerEvent } from 'react';
import type { Strings } from '../data/locale';
import type { InputManager } from '../engine/core/InputManager';
import { keepGameFocus } from './SandboxHUD';

interface ActionPadProps {
  input: InputManager | null;
  strings: Strings;
}

const ICONS = {
  attack: 'M19 3h2v2L10 16l2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2z',
  block: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z',
  skill: 'M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z',
} as const;

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
);

/**
 * Các nút hành động cho cảm ứng và chuột. Phản hồi ngay lúc nhấn xuống (không đợi click), và ghi
 * thẳng vào `InputManager`.
 */
export function ActionPad({ input, strings }: ActionPadProps) {
  const preventMenu = (event: { preventDefault(): void }): void => event.preventDefault();
  const releaseBlock = (): void => input?.setVirtualBlock(false);
  const holdBlock = (event: PointerEvent<HTMLButtonElement>): void => {
    // Giữ pointer để thả tay ở ngoài nút vẫn nhả đỡ đòn.
    event.currentTarget.setPointerCapture(event.pointerId);
    input?.setVirtualBlock(true);
  };

  return (
    <div className="action-pad" onContextMenu={preventMenu}>
      {(['skill', 'attack'] as const).map((action) => (
        <button
          key={action}
          type="button"
          className={`pad-button pad-${action}`}
          aria-label={strings.states[action === 'skill' ? 'CAST_SKILL' : 'ATTACK']}
          onMouseDown={keepGameFocus}
          onPointerDown={() => input?.press(action)}
          // detail = 0 là click từ bàn phím hoặc trình đọc màn hình, không có pointerdown đi trước.
          onClick={(event) => event.detail === 0 && input?.press(action)}
        >
          <Icon path={ICONS[action]} />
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
