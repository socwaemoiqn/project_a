/** Hành động một lần, mỗi lần nhấn chỉ được dùng một lần. */
export type PressAction = 'attack' | 'skill' | 'dragon' | 'bagua' | 'dash';

/**
 * Điều nhân vật muốn làm trong frame này. `InputManager` của người chơi triển khai interface này;
 * AI của quái hay đồng minh cũng có thể triển khai để điều khiển cùng `CharacterController`.
 */
export interface CharacterIntent {
  /** Hướng trên mặt sàn, độ dài <= 1. +x là bên phải màn hình, +z là về phía camera. */
  readonly moveX: number;
  readonly moveZ: number;
  readonly blockHeld: boolean;
  /** Đang giữ nút đánh: chém tiếp ngay khi nhát trước cho phép. */
  readonly attackHeld: boolean;
  /** Trả về true đúng một lần cho mỗi lần nhấn. */
  consume(action: PressAction): boolean;
}

const MOVE_KEYS: Readonly<Record<string, readonly [x: number, z: number]>> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

/** Vừa là một lần nhấn, vừa giữ được để chém liên tục. */
const ATTACK_KEY = 'KeyJ';

const PRESS_KEYS: Readonly<Record<string, PressAction>> = {
  [ATTACK_KEY]: 'attack',
  KeyL: 'skill',
  Space: 'skill',
  KeyU: 'dragon',
  KeyO: 'bagua',
  // Q, E, R cho tay trái, khi tay phải đang giữ chuột. Các ô trong `BattleBar` in cả hai bộ phím.
  KeyQ: 'skill',
  KeyE: 'dragon',
  KeyR: 'bagua',
  // Có thêm phím I vì nhấn Shift năm lần liền sẽ mở hộp thoại Sticky Keys của Windows.
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyI: 'dash',
};

const BLOCK_KEY = 'KeyK';
const MOUSE_ATTACK = 'Mouse0';
const TOUCH_ATTACK = 'TouchAttack';
const MOUSE_BLOCK = 'Mouse2';
const TOUCH_BLOCK = 'TouchBlock';

/** Các phím mà nút hoặc thanh trượt đang focus cần dùng cho chính nó. */
const UI_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Input bàn phím và chuột, cùng các cửa vào `setVirtual*` / `press` để điều khiển cảm ứng
 * ghi trực tiếp (ngoại lệ duy nhất được phép của quy tắc EventBus).
 */
export class InputManager implements CharacterIntent {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<PressAction>();
  private readonly abort = new AbortController();
  private virtualX = 0;
  private virtualZ = 0;
  private x = 0;
  private z = 0;
  private isEnabled = true;

  constructor(canvas: HTMLCanvasElement) {
    const { signal } = this.abort;
    window.addEventListener('keydown', this.onKeyDown, { signal });
    window.addEventListener('keyup', (e) => this.release(e.code), { signal });
    window.addEventListener('blur', () => this.releaseAll(), { signal });
    document.addEventListener('visibilitychange', () => document.hidden && this.releaseAll(), { signal });
    // Dùng mouse event thay vì pointer event: khi một nút đang giữ, nhấn thêm nút thứ hai
    // không phát thêm `pointerdown`.
    canvas.addEventListener('mousedown', this.onMouseDown, { signal });
    window.addEventListener('mouseup', (e) => this.release(`Mouse${e.button}`), { signal });
    // Chặn sự kiện chuột giả lập sau khi chạm, để chạm vào sân không thành một đòn tấn công.
    canvas.addEventListener('touchend', (e) => e.preventDefault(), { signal, passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }

  get moveX(): number {
    return this.x;
  }
  get moveZ(): number {
    return this.z;
  }
  get blockHeld(): boolean {
    return this.held.has(BLOCK_KEY) || this.held.has(MOUSE_BLOCK) || this.held.has(TOUCH_BLOCK);
  }

  get attackHeld(): boolean {
    return this.held.has(ATTACK_KEY) || this.held.has(MOUSE_ATTACK) || this.held.has(TOUCH_ATTACK);
  }

  consume(action: PressAction): boolean {
    return this.pressed.delete(action);
  }

  /**
   * Tắt khi người chơi không điều khiển nhân vật, như ở màn hình bắt đầu và lúc ván đã kết thúc. Phím được trả lại cho
   * trang, nên menu dùng được phím mũi tên và Space.
   */
  setEnabled(isEnabled: boolean): void {
    if (this.isEnabled === isEnabled) return;
    this.isEnabled = isEnabled;
    this.releaseAll();
  }

  /** Xếp hàng một lần nhấn, ví dụ từ nút trên màn hình. */
  press(action: PressAction): void {
    if (this.isEnabled) this.pressed.add(action);
  }

  /** Bỏ các lần nhấn đang chờ nhưng giữ nguyên phím đang giữ, dùng khi game chạy tiếp sau lúc tạm dừng. */
  clearPresses(): void {
    this.pressed.clear();
  }

  /** Vector của joystick, mỗi trục -1..1. Cộng thêm vào hướng bàn phím. */
  setVirtualMove(x: number, z: number): void {
    this.virtualX = this.isEnabled ? x : 0;
    this.virtualZ = this.isEnabled ? z : 0;
    this.refreshMove();
  }

  setVirtualBlock(isHeld: boolean): void {
    this.setVirtualHeld(TOUCH_BLOCK, isHeld);
  }

  /** Chỉ là trạng thái giữ; nhát chém đầu tiên vẫn đến từ `press('attack')`. */
  setVirtualAttack(isHeld: boolean): void {
    this.setVirtualHeld(TOUCH_ATTACK, isHeld);
  }

  /** Nhả mọi phím, nút đang giữ và lần nhấn đang chờ (cửa sổ mất focus, tab bị ẩn). */
  releaseAll(): void {
    this.held.clear();
    this.pressed.clear();
    this.setVirtualMove(0, 0);
  }

  dispose(): void {
    this.abort.abort();
    this.releaseAll();
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.isEnabled || e.ctrlKey || e.metaKey || e.altKey) return;
    if (UI_KEYS.has(e.code) && e.target instanceof Element && e.target.closest('button, input, summary')) return;
    const press = PRESS_KEYS[e.code];
    if (!press && !MOVE_KEYS[e.code] && e.code !== BLOCK_KEY) return;
    e.preventDefault(); // Space và phím mũi tên sẽ làm cuộn trang.
    if (e.repeat) return;
    this.held.add(e.code);
    if (press) this.pressed.add(press);
    this.refreshMove();
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (!this.isEnabled) return;
    if (e.button === 0) {
      this.pressed.add('attack');
      this.held.add(MOUSE_ATTACK);
    }
    if (e.button === 2) this.held.add(MOUSE_BLOCK);
  };

  private setVirtualHeld(code: string, isHeld: boolean): void {
    if (isHeld && this.isEnabled) this.held.add(code);
    else this.held.delete(code);
  }

  private release(code: string): void {
    if (this.held.delete(code)) this.refreshMove();
  }

  private refreshMove(): void {
    let x = this.virtualX;
    let z = this.virtualZ;
    for (const code of this.held) {
      const dir = MOVE_KEYS[code];
      if (dir) {
        x += dir[0];
        z += dir[1];
      }
    }
    const length = Math.max(1, Math.hypot(x, z));
    this.x = x / length;
    this.z = z / length;
  }
}
