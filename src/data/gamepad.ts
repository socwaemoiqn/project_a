/**
 * @file Bố cục nút và vùng chết của tay cầm: nút nào làm việc gì trong trận, nút nào dùng cho menu, trục nào là cần.
 * `GamepadInput` đọc. Đổi nút thì sửa cả `padList` trong `locale.ts`.
 */

/** Việc một nút tay cầm làm được. `slot0`, `slot1` là hai ô chiêu E và R. */
export const PAD_ACTIONS = ['attack', 'block', 'dash', 'slam', 'slot0', 'slot1', 'cards', 'extreme', 'stats', 'pause'] as const;

export type PadAction = (typeof PAD_ACTIONS)[number];

/** Nút dùng cho menu và các bảng. Hướng (chữ thập, cần trái) đi riêng. */
export const PAD_UI_BUTTONS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'view'] as const;

export type PadUiButton = (typeof PAD_UI_BUTTONS)[number];
export type PadDirection = 'up' | 'down' | 'left' | 'right';

export interface PadLayout {
  readonly ui: Readonly<Record<PadUiButton, number>>;
  /** Nút chữ thập. Tay cầm không chuẩn thì để trống và chỉ đi bằng cần trái. */
  readonly dpad: Readonly<Partial<Record<PadDirection, number>>>;
  /** Chỉ số nút của từng việc, theo `Gamepad.buttons`. */
  readonly buttons: Readonly<Record<PadAction, readonly number[]>>;
  /** Hai trục (ngang, dọc) của cần phải, theo `Gamepad.axes`. Cần trái luôn là trục 0 và 1. */
  readonly aimAxes: (axisCount: number) => readonly [number, number];
}

/** Bố cục chuẩn (`mapping === 'standard'`), kiểu Xbox: A 0, B 1, X 2, Y 3, LB 4, RB 5, LT 6, RT 7, View 8, Menu 9, chữ thập lên 12. */
export const STANDARD_LAYOUT: PadLayout = {
  buttons: {
    attack: [2, 7],
    block: [6],
    dash: [0, 4],
    slam: [5],
    slot0: [3],
    slot1: [1],
    cards: [12],
    extreme: [11],
    stats: [8],
    pause: [9],
  },
  aimAxes: () => [2, 3],
  ui: { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, view: 8 },
  dpad: { up: 12, down: 13, left: 14, right: 15 },
};

/**
 * Tay cầm không báo bố cục chuẩn, thường là chế độ DirectInput hoặc Android: A 0, B 1, X 3, Y 4, LB 6, RB 7, LT 8, RT 9,
 * Select 10, Start 11, cần phải ở trục 2 và 5. Chữ thập của loại này là một trục nên chưa gán thẻ đang chờ vào đó.
 */
export const FALLBACK_LAYOUT: PadLayout = {
  buttons: {
    attack: [3, 9],
    block: [8],
    dash: [0, 6],
    slam: [7],
    slot0: [4],
    slot1: [1],
    cards: [],
    extreme: [],
    stats: [10],
    pause: [11],
  },
  aimAxes: (axisCount) => (axisCount >= 6 ? [2, 5] : [2, 3]),
  ui: { a: 0, b: 1, x: 3, y: 4, lb: 6, rb: 7, view: 10 },
  dpad: {},
};

export const PAD_TUNING = {
  /** Cần lệch dưới mức này thì coi như đang thả, để cần bị trôi không làm nhân vật tự đi. */
  moveDeadzone: 0.22,
  /** Cần phải cần vùng chết lớn hơn, vì chạm nhẹ là đổi hướng chém. */
  aimDeadzone: 0.3,
  /** Đẩy cần tới mức này là đã hết cỡ, vì nhiều cần không chạm được tới 1. */
  outerZone: 0.95,
  /** Nút bóp (trigger) ấn sâu quá mức này mới tính là bấm. */
  triggerThreshold: 0.35,
  /** Trong menu: cần trái lệch quá mức này mới nhảy sang mục kế. */
  navThreshold: 0.6,
  /** Giữ hướng: đợi chừng này mili giây rồi mới lặp, sau đó lặp theo `navRepeat`. */
  navDelay: 420,
  navRepeat: 160,
} as const;
