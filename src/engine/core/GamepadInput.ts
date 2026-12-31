/**
 * @file Đọc tay cầm qua Gamepad API mỗi frame và chuyển thành thao tác của `InputManager`: cần trái di chuyển, cần phải
 * ngắm, nút đánh, đỡ, lướt và ba chiêu. Tạm dừng, bảng chỉ số và thẻ đang chờ thì phát `gamepad:press` cho UI.
 * Menu và các bảng nghe `gamepad:ui` (nút và hướng), xử lý ở `GamepadNavigator`. Nút đang giữ lúc bảng mở hoặc đóng
 * không thành đòn: phải nhả rồi bấm lại.
 * `SandboxEngine.tick` gọi `update`, kể cả lúc game đang dừng. Bố cục nút ở `src/data/gamepad.ts`.
 */
import {
  FALLBACK_LAYOUT, PAD_ACTIONS, PAD_TUNING, PAD_UI_BUTTONS, STANDARD_LAYOUT,
  type PadAction, type PadDirection, type PadLayout,
} from '../../data/gamepad';
import type { EventBus } from './EventBus';
import type { InputManager } from './InputManager';

/** Những việc không phải đòn đánh: vẫn chạy lúc game đang dừng. */
const UI_ACTIONS: ReadonlySet<PadAction> = new Set(['cards', 'extreme', 'stats', 'pause']);

export class GamepadInput {
  private readonly abort = new AbortController();
  /** `Gamepad.index` của tay cầm đang dùng, -1 khi chưa có. */
  private active = -1;
  /** Việc nào đang được giữ, theo thứ tự của `PAD_ACTIONS`. */
  private readonly down: boolean[] = PAD_ACTIONS.map(() => false);
  /** Nút nào đang được giữ, theo `Gamepad.buttons`, để biết lúc nào có một lần bấm mới. */
  private readonly buttons: boolean[] = [];
  private readonly move = { x: 0, y: 0 };
  /** Nút vừa được bấm ở lần đọc này. */
  private readonly fresh = new Set<number>();
  private readonly aim = { x: 0, y: 0 };
  /** Đòn bị giữ từ lúc game còn chặn (bảng đang mở): chờ nhả nút. */
  private readonly latched: boolean[] = PAD_ACTIONS.map(() => false);
  private direction: PadDirection | null = null;
  private repeatAt = 0;

  /** @param isBlocked nhân vật đang không nhận lệnh: menu, bảng đang mở, tạm dừng, hết ván */
  constructor(private readonly input: InputManager, private readonly bus: EventBus, private readonly isBlocked: () => boolean) {
    const { signal } = this.abort;
    window.addEventListener('gamepadconnected', ({ gamepad }) => {
      // Ghi ra để kiểm tra tay cầm lạ: id, bố cục và số nút, số trục.
      console.info(`[gamepad] cắm "${gamepad.id}", mapping "${gamepad.mapping}", ${gamepad.buttons.length} nút, ${gamepad.axes.length} trục`);
      this.bus.emit('gamepad:change', { isConnected: true, isStandard: gamepad.mapping === 'standard', wasInUse: false });
    }, { signal });
    window.addEventListener('gamepaddisconnected', ({ gamepad }) => {
      console.info(`[gamepad] rút "${gamepad.id}"`);
      const wasInUse = gamepad.index === this.active && this.input.isUsingPad;
      if (gamepad.index === this.active) this.drop();
      this.bus.emit('gamepad:change', { isConnected: false, isStandard: gamepad.mapping === 'standard', wasInUse });
    }, { signal });
  }

  /** Đọc tay cầm một lần. */
  update(): void {
    const pad = this.pick();
    if (!pad) {
      if (this.active >= 0) this.drop();
      return;
    }
    // Cửa sổ không được chọn thì bỏ qua, nhưng vẫn nhớ nút đang giữ để khi quay lại không thành một lần bấm mới.
    const isListening = document.hasFocus();
    const layout = pad.mapping === 'standard' ? STANDARD_LAYOUT : FALLBACK_LAYOUT;

    let hasNewButton = false;
    this.fresh.clear();
    for (let i = 0; i < pad.buttons.length; i++) {
      const isDown = isPressed(pad.buttons[i]);
      if (isDown && !this.buttons[i]) {
        hasNewButton = true;
        this.fresh.add(i);
        if (isListening && pad.mapping !== 'standard') console.info(`[gamepad] nút ${i}`);
      }
      this.buttons[i] = isDown;
    }

    const [aimX, aimY] = layout.aimAxes(pad.axes.length);
    readStick(pad.axes[0], pad.axes[1], PAD_TUNING.moveDeadzone, this.move);
    readStick(pad.axes[aimX], pad.axes[aimY], PAD_TUNING.aimDeadzone, this.aim);
    if (!isListening) {
      this.move.x = this.move.y = this.aim.x = this.aim.y = 0;
    }
    if (isListening && (hasNewButton || this.move.x || this.move.y || this.aim.x || this.aim.y)) this.input.usePad();
    this.input.setPadSticks(this.move.x, this.move.y, this.aim.x, this.aim.y);

    const isBlocked = this.isBlocked();
    let hasAction = false;
    for (let i = 0; i < PAD_ACTIONS.length; i++) {
      const action = PAD_ACTIONS[i];
      let isDown = false;
      for (const index of layout.buttons[action]) isDown ||= this.buttons[index] === true;
      isDown &&= isListening;
      if (!UI_ACTIONS.has(action)) {
        // Phải tính theo nút thật, không theo `isListening`, để rời cửa sổ không xoá mất việc đang chờ nhả.
        if (!layout.buttons[action].some((index) => this.buttons[index])) this.latched[i] = false;
        else if (isBlocked) this.latched[i] = true;
        isDown &&= !this.latched[i] && !isBlocked;
      }
      if (isDown === this.down[i]) continue;
      this.down[i] = isDown;
      if (isDown) hasAction = true;
      this.dispatch(action, isDown);
    }
    this.navigate(layout, pad, isListening);
    // Nút chưa gán việc gì vẫn tính là "bấm một phím", ví dụ để bỏ qua cảnh boss xuất hiện.
    if (isListening && hasNewButton && !hasAction) this.bus.emit('gamepad:press', { action: null });
  }

  /** Nút và hướng cho menu. Chỉ phát ở lần bấm mới, riêng hướng thì lặp khi giữ. */
  private navigate(layout: PadLayout, pad: Gamepad, isListening: boolean): void {
    for (const button of PAD_UI_BUTTONS) {
      const index = layout.ui[button];
      if (isListening && this.fresh.has(index)) this.bus.emit('gamepad:ui', { button, isRepeat: false });
    }
    const direction = this.readDirection(layout, pad);
    if (direction !== this.direction) {
      this.direction = direction;
      this.repeatAt = performance.now() + PAD_TUNING.navDelay;
      if (direction && isListening) {
        this.input.usePad();
        this.bus.emit('gamepad:ui', { button: direction, isRepeat: false });
      }
    } else if (direction && isListening && performance.now() >= this.repeatAt) {
      this.repeatAt = performance.now() + PAD_TUNING.navRepeat;
      this.bus.emit('gamepad:ui', { button: direction, isRepeat: true });
    }
  }

  private readDirection(layout: PadLayout, pad: Gamepad): PadDirection | null {
    for (const [direction, index] of Object.entries(layout.dpad) as [PadDirection, number][]) {
      if (this.buttons[index]) return direction;
    }
    const x = pad.axes[0] ?? 0;
    const y = pad.axes[1] ?? 0;
    if (Math.max(Math.abs(x), Math.abs(y)) < PAD_TUNING.navThreshold) return null;
    if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
    return y > 0 ? 'down' : 'up';
  }

  dispose(): void {
    this.abort.abort();
    this.drop();
  }

  private dispatch(action: PadAction, isDown: boolean): void {
    const { input } = this;
    switch (action) {
      case 'attack':
      case 'dash':
        input.setPadHeld(action, isDown);
        if (isDown) input.pressPad(action);
        break;
      case 'block':
        input.setPadHeld(action, isDown);
        break;
      case 'slam':
        if (isDown) input.pressPad('slam');
        break;
      case 'slot0':
      case 'slot1':
        if (isDown) input.pressPadSlot(action === 'slot0' ? 0 : 1);
        break;
      default:
        if (isDown) this.bus.emit('gamepad:press', { action });
        return;
    }
    if (isDown) this.bus.emit('gamepad:press', { action: null });
  }

  /**
   * Tay cầm sẽ đọc ở frame này. Đang dùng cái nào thì giữ cái đó; cái khác chỉ giành quyền khi được bấm nút. Ưu tiên
   * bố cục chuẩn, vì có thiết bị lạ tự nhận là tay cầm và trục của nó không về 0.
   */
  private pick(): Gamepad | null {
    const pads = navigator.getGamepads?.();
    if (!pads) return null;
    let current: Gamepad | null = null;
    let fallback: Gamepad | null = null;
    for (const pad of pads) {
      if (!pad?.connected) continue;
      if (pad.index === this.active) current = pad;
      else if (!fallback || (fallback.mapping !== 'standard' && pad.mapping === 'standard')) fallback = pad;
    }
    for (const pad of pads) {
      if (pad?.connected && pad.index !== this.active && current && pad.buttons.some(isPressed)) return this.adopt(pad);
    }
    return current ?? (fallback && this.adopt(fallback));
  }

  private adopt(pad: Gamepad): Gamepad {
    this.drop();
    this.active = pad.index;
    return pad;
  }

  /** Nhả mọi thứ tay cầm đang giữ, dùng khi rút dây hoặc đổi sang tay cầm khác. */
  private drop(): void {
    this.active = -1;
    this.buttons.length = 0;
    this.down.fill(false);
    this.latched.fill(false);
    this.direction = null;
    this.input.releasePad();
  }
}

function isPressed(button: GamepadButton): boolean {
  return button.pressed || button.value > PAD_TUNING.triggerThreshold;
}

/** Vùng chết hình tròn, rồi giãn phần còn lại về 0..1 để đẩy nhẹ là đi chậm. */
function readStick(x = 0, y = 0, deadzone: number, out: { x: number; y: number }): void {
  const length = Math.hypot(x, y);
  if (length <= deadzone) {
    out.x = out.y = 0;
    return;
  }
  const scale = Math.min(1, (length - deadzone) / (PAD_TUNING.outerZone - deadzone)) / length;
  out.x = x * scale;
  out.y = y * scale;
}
