/**
 * @file Gộp bàn phím, chuột, cảm ứng và tay cầm thành `CharacterIntent`, tức điều nhân vật muốn làm trong frame này.
 * `CharacterController` đọc. `ActionPad`, `VirtualJoystick` và `GamepadInput` ghi trực tiếp vào đây.
 * Hướng ngắm theo thiết bị vừa dùng: chuột và phím thì theo con trỏ, tay cầm thì theo cần phải. Đổi phím chiêu thì sửa cả `BattleBar`.
 * Trong thôn (`setPeaceful`) chỉ còn đi lại và lướt. Phím E và R tung chiêu nào là theo bộ chiêu mà `RunFlow` đưa vào bằng `setLoadout`.
 */
import * as THREE from 'three';
import { DEFAULT_LOADOUT, type SpecialLoadout, type SpecialSkillId } from '../../data/skills';

/** Hành động một lần, mỗi lần nhấn chỉ được dùng một lần. */
export type PressAction = 'attack' | 'dash' | SpecialSkillId;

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
  /** Đang giữ phím lướt: cú lướt kéo dài thêm. */
  readonly dashHeld: boolean;
  /** Trả về true đúng một lần cho mỗi lần nhấn. */
  consume(action: PressAction): boolean;
  /**
   * Hướng ngắm bằng con trỏ của một hành động, tính từ `from` trên mặt sàn và đã chuẩn hoá.
   * @returns false khi hành động không được ngắm bằng con trỏ; `out` giữ nguyên
   */
  readAim(action: PressAction, from: Readonly<THREE.Vector3>, out: THREE.Vector2): boolean;
  /**
   * Chỗ trên mặt sàn mà con trỏ đang chỉ, cho chiêu đánh vào một điểm. `out` nhận (x, z) theo toạ độ của sân.
   * @returns false khi hành động không được ngắm bằng con trỏ; `out` giữ nguyên
   */
  readSpot(action: PressAction, out: THREE.Vector2): boolean;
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
  KeyL: 'slam',
  Space: 'slam',
  // Q, E, R cho tay trái, khi tay phải đang giữ chuột. Các ô trong `BattleBar` in cả hai bộ phím.
  KeyQ: 'slam',
  // Có thêm phím I vì nhấn Shift năm lần liền sẽ mở hộp thoại Sticky Keys của Windows.
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyI: 'dash',
};

/** Phím của hai ô chiêu tự chọn: giá trị là vị trí trong `SpecialLoadout`. */
const SLOT_KEYS: Readonly<Record<string, 0 | 1>> = { KeyE: 0, KeyU: 0, KeyR: 1, KeyO: 1 };

/**
 * Phím đi cùng tay cầm chuột: chiêu có hướng thì bay về phía con trỏ. Phím khác, nút trên màn hình và cảm ứng thì theo
 * hướng đang đi, vì khi đó con trỏ nằm ở chỗ không liên quan.
 */
// Q chỉ có hướng ở skin có chiêu cắm phiên hoặc phóng kiếm; Bất Khuất Quyền nện quanh người nên không đọc hướng.
const AIMED_KEYS: ReadonlySet<string> = new Set(['KeyQ', 'KeyE', 'KeyR']);
const DASH_KEYS = Object.keys(PRESS_KEYS).filter((code) => PRESS_KEYS[code] === 'dash');
/** Con trỏ được chiếu xuống mặt phẳng ở ngang thân, để trỏ vào mình quái là trúng con đó dù camera nhìn chéo. */
const AIM_HEIGHT = 0.6;
/** Con trỏ gần nhân vật hơn mức này thì không ra hướng nào rõ ràng. */
const AIM_MIN_DISTANCE = 0.25;
/** Tia nhìn gần như nằm ngang thì coi như trỏ tới một điểm xa chừng này. */
const AIM_FAR = 200;

const BLOCK_KEY = 'KeyK';
const MOUSE_ATTACK = 'Mouse0';
const TOUCH_ATTACK = 'TouchAttack';
const MOUSE_BLOCK = 'Mouse2';
const TOUCH_BLOCK = 'TouchBlock';
const PAD_CODES = { attack: 'PadAttack', block: 'PadBlock', dash: 'PadDash' } as const;

/** Các phím mà nút hoặc thanh trượt đang focus cần dùng cho chính nó. */
const UI_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Input bàn phím và chuột, cùng các cửa vào `setVirtual*` / `press` để điều khiển cảm ứng
 * ghi trực tiếp (ngoại lệ duy nhất được phép của quy tắc EventBus).
 */
export class InputManager implements CharacterIntent {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<PressAction>();
  /** Những hành động mà lần nhấn gần nhất là nhấn có ngắm. */
  private readonly aimed = new Set<PressAction>();
  private readonly abort = new AbortController();
  /** Vị trí con trỏ theo toạ độ chuẩn hoá của canvas, -1..1. */
  private readonly pointer = new THREE.Vector2();
  private hasPointer = false;
  private readonly aimPoint = new THREE.Vector3();
  /** Như `aimPoint` nhưng nằm ngay trên mặt sàn. */
  private readonly spot = new THREE.Vector2();
  private readonly ray = new THREE.Vector3();
  private virtualX = 0;
  private virtualZ = 0;
  private padX = 0;
  private padZ = 0;
  private padAimX = 0;
  private padAimZ = 0;
  /** Thiết bị vừa dùng là tay cầm: hướng ngắm lấy từ cần phải thay vì con trỏ. */
  private isPad = false;
  private x = 0;
  private z = 0;
  private isEnabled = true;
  private isPeaceful = false;
  private loadout: SpecialLoadout = DEFAULT_LOADOUT;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const { signal } = this.abort;
    window.addEventListener('keydown', this.onKeyDown, { signal });
    window.addEventListener('keyup', (e) => this.release(e.code), { signal });
    window.addEventListener('blur', () => this.releaseAll(), { signal });
    document.addEventListener('visibilitychange', () => document.hidden && this.releaseAll(), { signal });
    // Dùng mouse event thay vì pointer event: khi một nút đang giữ, nhấn thêm nút thứ hai
    // không phát thêm `pointerdown`.
    canvas.addEventListener('mousedown', this.onMouseDown, { signal });
    window.addEventListener('pointermove', this.onPointerMove, { signal });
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
    return !this.isPeaceful && (this.held.has(BLOCK_KEY) || this.held.has(MOUSE_BLOCK) || this.held.has(TOUCH_BLOCK) || this.held.has(PAD_CODES.block));
  }

  get attackHeld(): boolean {
    return !this.isPeaceful && (this.held.has(ATTACK_KEY) || this.held.has(MOUSE_ATTACK) || this.held.has(TOUCH_ATTACK) || this.held.has(PAD_CODES.attack));
  }

  get dashHeld(): boolean {
    for (const code of DASH_KEYS) if (this.held.has(code)) return true;
    return this.held.has(PAD_CODES.dash);
  }

  consume(action: PressAction): boolean {
    return this.pressed.delete(action);
  }

  readAim(action: PressAction, from: Readonly<THREE.Vector3>, out: THREE.Vector2): boolean {
    if (this.isPad) {
      // Thả cần phải thì không ngắm: đòn đi theo hướng đang đi, đứng yên thì theo hướng mặt.
      const stick = Math.hypot(this.padAimX, this.padAimZ);
      if (stick === 0) return false;
      out.set(this.padAimX / stick, this.padAimZ / stick);
      return true;
    }
    const isAimed = this.aimed.has(action) || (action === 'attack' && this.held.has(MOUSE_ATTACK));
    if (!isAimed || !this.hasPointer) return false;
    const x = this.aimPoint.x - from.x;
    const z = this.aimPoint.z - from.z;
    const length = Math.hypot(x, z);
    if (length < AIM_MIN_DISTANCE) return false;
    out.set(x / length, z / length);
    return true;
  }

  readSpot(action: PressAction, out: THREE.Vector2): boolean {
    // Tay cầm không chỉ được một chỗ trên sàn: chiêu rơi ở phía trước theo hướng ngắm.
    if (this.isPad || !this.aimed.has(action) || !this.hasPointer) return false;
    out.copy(this.spot);
    return true;
  }

  /** Tính lại điểm trên sàn mà con trỏ đang chỉ. Gọi mỗi frame, vì camera trôi thì điểm đó đổi dù chuột đứng yên. */
  updateAim(camera: THREE.Camera): void {
    if (!this.hasPointer) return;
    const { ray, aimPoint, spot } = this;
    aimPoint.setFromMatrixPosition(camera.matrixWorld);
    ray.set(this.pointer.x, this.pointer.y, 0.5).unproject(camera).sub(aimPoint).normalize();
    const distance = ray.y < -0.01 ? (AIM_HEIGHT - aimPoint.y) / ray.y : AIM_FAR;
    const toFloor = ray.y < -0.01 ? -aimPoint.y / ray.y : AIM_FAR;
    spot.set(aimPoint.x + ray.x * toFloor, aimPoint.z + ray.z * toFloor);
    aimPoint.addScaledVector(ray, distance);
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

  /** Trong thôn: chỉ nhận di chuyển và lướt, mọi đòn, chiêu và đỡ đều bị bỏ qua. */
  setPeaceful(isPeaceful: boolean): void {
    if (this.isPeaceful === isPeaceful) return;
    this.isPeaceful = isPeaceful;
    this.releaseAll();
  }

  /** Gắn hai chiêu đang mang vào phím E và R. */
  setLoadout(loadout: SpecialLoadout): void {
    this.loadout = loadout;
  }

  /** Đang nhận lệnh điều khiển nhân vật; tắt ở menu, khi bảng ở thôn mở và lúc hết ván. */
  get isAccepting(): boolean {
    return this.isEnabled;
  }

  /** Thiết bị vừa dùng là tay cầm. */
  get isUsingPad(): boolean {
    return this.isPad;
  }

  /** Tay cầm vừa được chạm vào: từ giờ ngắm bằng cần phải, tới khi đụng chuột hoặc bàn phím. */
  usePad(): void {
    this.showPad(true);
  }

  /** Hai cần của tay cầm, mỗi trục -1..1, đã trừ vùng chết. Cần trái cộng thêm vào hướng bàn phím. */
  setPadSticks(moveX: number, moveZ: number, aimX: number, aimZ: number): void {
    this.padAimX = aimX;
    this.padAimZ = aimZ;
    const x = this.isEnabled ? moveX : 0;
    const z = this.isEnabled ? moveZ : 0;
    if (x === this.padX && z === this.padZ) return;
    this.padX = x;
    this.padZ = z;
    this.refreshMove();
  }

  /** Chỉ là trạng thái giữ; lần đầu vẫn đến từ `pressPad`. */
  setPadHeld(action: keyof typeof PAD_CODES, isHeld: boolean): void {
    this.setVirtualHeld(PAD_CODES[action], isHeld);
  }

  pressPad(action: PressAction): void {
    if (this.isEnabled && this.accepts(action)) this.queue(action, true);
  }

  /** Nút của ô chiêu E (0) hoặc R (1) trên tay cầm. */
  pressPadSlot(slot: 0 | 1): void {
    this.pressPad(this.loadout[slot]);
  }

  /** Nhả riêng những gì tay cầm đang giữ, khi rút dây. */
  releasePad(): void {
    for (const code of Object.values(PAD_CODES)) this.held.delete(code);
    this.setPadSticks(0, 0, 0, 0);
  }

  /** Xếp hàng một lần nhấn không ngắm, ví dụ từ nút trên màn hình. */
  press(action: PressAction): void {
    if (this.isEnabled && this.accepts(action)) this.queue(action, false);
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
    this.aimed.clear();
    this.padX = this.padZ = 0;
    this.setVirtualMove(0, 0);
  }

  dispose(): void {
    this.abort.abort();
    this.releaseAll();
    this.showPad(false);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    // Phím giả do `GamepadNavigator` phát để đóng bảng, không phải người chơi gõ.
    if (!e.isTrusted) return;
    this.showPad(false);
    if (!this.isEnabled || e.ctrlKey || e.metaKey || e.altKey) return;
    if (UI_KEYS.has(e.code) && e.target instanceof Element && e.target.closest('button, input, summary')) return;
    const slot = SLOT_KEYS[e.code];
    const press = slot === undefined ? PRESS_KEYS[e.code] : this.loadout[slot];
    if (!press && !MOVE_KEYS[e.code] && e.code !== BLOCK_KEY) return;
    e.preventDefault(); // Space và phím mũi tên sẽ làm cuộn trang.
    if (e.repeat) return;
    this.held.add(e.code);
    if (press && this.accepts(press)) this.queue(press, AIMED_KEYS.has(e.code));
    this.refreshMove();
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    this.showPad(false);
    if (!this.isEnabled || this.isPeaceful) return;
    if (e.button === 0) {
      this.queue('attack', true);
      this.held.add(MOUSE_ATTACK);
    }
    if (e.button === 2) this.held.add(MOUSE_BLOCK);
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    this.showPad(false);
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    this.pointer.set(((e.clientX - left) / width) * 2 - 1, 1 - ((e.clientY - top) / height) * 2);
    this.hasPointer = true;
  };

  /** Đổi thiết bị ngắm. Đang cầm tay cầm thì ẩn con trỏ trên sân, vì tâm ngắm của chuột không còn đúng hướng. */
  private showPad(isPad: boolean): void {
    if (this.isPad === isPad) return;
    this.isPad = isPad;
    this.canvas.toggleAttribute('data-pad', isPad);
  }

  private accepts(action: PressAction): boolean {
    return !this.isPeaceful || action === 'dash';
  }

  private queue(action: PressAction, isAimed: boolean): void {
    this.pressed.add(action);
    if (isAimed) this.aimed.add(action);
    else this.aimed.delete(action);
  }

  private setVirtualHeld(code: string, isHeld: boolean): void {
    if (isHeld && this.isEnabled) this.held.add(code);
    else this.held.delete(code);
  }

  private release(code: string): void {
    if (this.held.delete(code)) this.refreshMove();
  }

  private refreshMove(): void {
    let x = this.virtualX + this.padX;
    let z = this.virtualZ + this.padZ;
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
