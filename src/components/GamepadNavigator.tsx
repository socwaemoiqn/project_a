/**
 * @file Lớp điều hướng chung bằng tay cầm cho mọi menu và bảng: chữ thập, cần trái đi giữa các mục theo vị trí trên màn
 * hình, A chọn, B lui hoặc đóng, X bấm nút chính, LB và RB đổi tab. Ở thôn khi không có bảng nào: X tương tác, Y túi
 * đồ, View nhân vật. Làm việc trên DOM nên bảng mới không phải viết thêm, chỉ cần dùng `button`, `input`, `select`.
 * Nghe `gamepad:ui`; khung chọn và thanh gợi ý nút chỉ hiện khi đang dùng tay cầm (kiểu ở `global.css`).
 */
import { useEffect, useRef } from 'react';
import type { PadDirection } from '../data/gamepad';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';

/** Lớp đang nhận điều khiển, theo thứ tự ưu tiên. Hộp thoại `<dialog>` luôn đứng trên tất cả. */
const LAYERS = ['.dialogue-layer', '.pearl-card', '.draft-panel', '.chest[role="dialog"]', '.summary', '.pause-card', '.start-screen'];
/** Bảng mà bấm nhầm thì mất lượt chọn hoặc rời ván: không tự chọn sẵn mục nào, X không làm gì. */
const CAREFUL = '.pearl-card, .draft-panel, .chest, .summary';
const FOCUSABLE = 'button, a[href], input, select, summary, [role="button"], [tabindex]:not([tabindex="-1"])';
const PRIMARY = '.primary, .stage-enter';
/** Mục mà đi tới là xem luôn, như phím mũi tên ở các bảng đó: bấm chỉ đổi khung chi tiết, không làm gì tốn kém. */
const SHOW_ON_FOCUS = '[data-item], [data-skin], [data-layer], [data-challenge], [data-stage]';
/** Bảng vừa mở thì bỏ qua nút chọn trong chừng này mili giây, vì người chơi có thể đang bấm liên tục. */
const SETTLE = 350;
const SCROLL_STEP = 90;
const SYNC_MS = 150;

export function GamepadNavigator({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const hint = useRef<HTMLDivElement>(null);
  const text = useRef(strings.padHints);
  text.current = strings.padHints;

  useEffect(() => {
    const root = document.documentElement;
    const abort = new AbortController();
    let isActive = false;
    let layer: HTMLElement | null = null;
    let openedAt = 0;
    let isHeld = false;
    let marked: Element | null = null;
    let timer = 0;

    const mark = (): void => {
      const element = layer && document.activeElement;
      const next = element && layer?.contains(element) && element.matches(FOCUSABLE) ? element : null;
      if (next === marked) return;
      marked?.removeAttribute('data-pad-focus');
      marked = next;
      next?.setAttribute('data-pad-focus', '');
    };

    const focus = (element: HTMLElement): void => {
      element.focus();
      element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      mark();
    };

    const showHint = (): void => {
      const element = hint.current;
      if (!element) return;
      const inVillage = !layer && document.querySelector('.village-character') !== null;
      const kind = !layer ? (inVillage ? 'village' : null)
        : layer.matches(CAREFUL) ? 'choose'
          : layer.matches('.dialogue-layer, .prologue') ? 'talk'
            : layer.querySelector('[role="tablist"]') ? 'tabs' : 'panel';
      const line = kind ? text.current[kind] : '';
      // Hiện lại từ đầu để luôn nằm trên hộp thoại vừa mở.
      if (element.matches(':popover-open')) element.hidePopover();
      element.textContent = line;
      if (isActive && line) element.showPopover();
    };

    /** Xem lớp đang nhận điều khiển có đổi không, và chọn sẵn một mục cho lớp mới. */
    const sync = (): void => {
      const next = findLayer();
      if (next !== layer) {
        layer = next;
        openedAt = performance.now();
        isHeld = true;
        const current = document.activeElement;
        const isChosen = isElement(current) && layer?.contains(current) && current.matches(FOCUSABLE) && !current.matches('.dialog-close');
        if (layer && !layer.matches(CAREFUL) && !layer.matches('.dialogue-layer, .prologue') && !isChosen) {
          const first = listItems(layer).find((item) => item.matches(PRIMARY)) ?? firstOf(layer);
          first?.focus();
        }
        showHint();
      }
      mark();
    };

    const setActive = (value: boolean): void => {
      if (isActive === value) return;
      isActive = value;
      root.toggleAttribute('data-pad-ui', value);
      window.clearInterval(timer);
      if (value) {
        layer = null;
        timer = window.setInterval(() => {
          const before = layer;
          sync();
          if (!before && !layer) showHint();
        }, SYNC_MS);
        sync();
        showHint();
      } else showHint();
    };

    const move = (direction: PadDirection): void => {
      if (!layer) return;
      const current = document.activeElement;
      const items = listItems(layer);
      if (!isElement(current) || !layer.contains(current) || !current.matches(FOCUSABLE)) {
        const first = items.find((item) => item.matches(PRIMARY) && !layer?.matches(CAREFUL)) ?? firstOf(layer);
        if (first) focus(first);
        return;
      }
      const step = direction === 'right' || direction === 'down' ? 1 : -1;
      const isAcross = direction === 'left' || direction === 'right';
      if (isAcross && current instanceof HTMLInputElement && current.type === 'range') {
        if (step > 0) current.stepUp();
        else current.stepDown();
        current.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      if (isAcross && current instanceof HTMLSelectElement) {
        current.selectedIndex = Math.max(0, Math.min(current.options.length - 1, current.selectedIndex + step));
        current.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
      const next = nearest(current, items, direction);
      if (next) {
        focus(next);
        if (next.matches(SHOW_ON_FOCUS)) next.click();
      }
      else if (!isAcross) scrollable(current, layer)?.scrollBy({ top: step * SCROLL_STEP });
    };

    const confirm = (): void => {
      if (!layer) return;
      const current = document.activeElement;
      if (isElement(current) && current !== layer && layer.contains(current) && current.matches(FOCUSABLE)) {
        // Hình SVG không có `click()`, nên phát sự kiện.
        if (!(current instanceof HTMLSelectElement)) current.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return;
      }
      // Thoại và phim: bấm vào đâu cũng là sang câu. Rương: phím Enter của nó nghe ở window.
      if (layer.matches('.dialogue-layer, .prologue')) layer.click();
      else if (layer.matches('.chest')) pressKey('Enter');
    };

    const back = (): void => {
      if (layer instanceof HTMLDialogElement) layer.dispatchEvent(new Event('cancel', { cancelable: true }));
      else if (layer?.matches('.dialogue-layer, .pause-card')) pressKey('Escape');
    };

    const offUi = bus.on('gamepad:ui', ({ button, isRepeat }) => {
      setActive(true);
      sync();
      // Hướng đang giữ từ trước khi bảng mở thì không được kéo lựa chọn đi.
      if (isRepeat && isHeld) return;
      isHeld = false;
      const isSettled = performance.now() - openedAt >= SETTLE;
      if (button === 'up' || button === 'down' || button === 'left' || button === 'right') move(button);
      else if (button === 'lb' || button === 'rb') switchTab(layer, button === 'rb' ? 1 : -1);
      else if (!layer) {
        const selector = button === 'x' ? '.village-talk' : button === 'y' ? '.village-bag' : button === 'view' ? '.village-character' : null;
        if (selector) document.querySelector<HTMLElement>(selector)?.click();
      } else if (isSettled) {
        if (button === 'a') confirm();
        else if (button === 'b') back();
        else if (button === 'x' && !layer.matches(CAREFUL)) listItems(layer).find((item) => item.matches(PRIMARY))?.click();
      }
      mark();
    });

    // Đụng chuột hay bàn phím thì cất khung chọn và gợi ý.
    const release = (event: Event): void => {
      if (event.isTrusted) setActive(false);
    };
    window.addEventListener('pointermove', release, { signal: abort.signal });
    window.addEventListener('pointerdown', release, { signal: abort.signal });
    window.addEventListener('keydown', release, { signal: abort.signal, capture: true });

    return () => {
      offUi();
      abort.abort();
      setActive(false);
    };
  }, [bus]);

  return <div ref={hint} className="pad-hint" popover="manual" aria-hidden="true" />;
}

const isShown = (element: Element): boolean => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';

function findLayer(): HTMLElement | null {
  const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
  if (dialogs.length > 0) return dialogs[dialogs.length - 1];
  for (const selector of LAYERS) {
    const element = document.querySelector<HTMLElement>(selector);
    if (element && isShown(element)) return element;
  }
  return null;
}

/** Mục focus được: thẻ HTML, hoặc hình SVG (huyệt trên thân người ở trang Thể Tu). */
const isElement = (element: Element | null): element is HTMLElement => element instanceof HTMLElement || element instanceof SVGElement;

/** Mục chọn được trong lớp, bỏ khung cuộn đang bao các mục khác. */
function listItems(layer: HTMLElement): HTMLElement[] {
  return [...layer.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (item) => !item.matches(':disabled') && isShown(item) && !item.querySelector(FOCUSABLE),
  );
}

/** Mục đầu tiên đáng chọn: nút đóng và nút lui để sau cùng. */
function firstOf(layer: HTMLElement): HTMLElement | undefined {
  const items = listItems(layer);
  return items.find((item) => !item.matches('.dialog-close, .dialog-back')) ?? items[0];
}

/** Mục gần nhất về một phía: ưu tiên khoảng cách theo hướng bấm, lệch ngang bị tính nặng hơn. */
function nearest(from: HTMLElement, items: readonly HTMLElement[], direction: PadDirection): HTMLElement | null {
  const a = from.getBoundingClientRect();
  const isAcross = direction === 'left' || direction === 'right';
  const sign = direction === 'right' || direction === 'down' ? 1 : -1;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const item of items) {
    if (item === from) continue;
    const b = item.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const along = (isAcross ? dx : dy) * sign;
    if (along <= 4) continue;
    const gap = isAcross ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
    const score = along + gap * 2 + Math.abs(isAcross ? dy : dx) * 0.3;
    if (score < bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return best;
}

/** Khung cuộn được gần nhất: tổ tiên của mục đang chọn, không có thì khung đầu tiên trong lớp. */
function scrollable(from: HTMLElement, layer: HTMLElement): HTMLElement | undefined {
  const canScroll = (element: HTMLElement): boolean =>
    element.scrollHeight > element.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(element).overflowY);
  for (let element: HTMLElement | null = from; element && layer.contains(element); element = element.parentElement) {
    if (canScroll(element)) return element;
  }
  return [layer, ...layer.querySelectorAll<HTMLElement>('*')].find(canScroll);
}

function switchTab(layer: HTMLElement | null, step: number): void {
  const tabs = [...(layer?.querySelectorAll<HTMLElement>('[role="tablist"] [role="tab"]') ?? [])];
  const index = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
  if (index < 0) return;
  const next = tabs[(index + step + tabs.length) % tabs.length];
  next.click();
  next.focus();
}

function pressKey(code: 'Enter' | 'Escape'): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }));
}
