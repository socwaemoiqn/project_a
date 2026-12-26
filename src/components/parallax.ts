/**
 * @file Tranh nền của các màn hình lớn lệch nhẹ theo con trỏ chuột. Ghi thẳng vào DOM nên React không render lại theo chuột.
 * `WorldMap` và `CharacterDialog` dùng cho lớp `.world-layers`.
 */
import type { PointerEvent } from 'react';

/** Tranh lệch tối đa chừng này pixel. */
const REACH = 9;

/** Gọi từ `onPointerMove`. Cảm ứng và người dùng tắt chuyển động thì bỏ qua. */
export function shiftWithPointer(layers: HTMLElement | null, { pointerType, clientX, clientY }: PointerEvent): void {
  if (pointerType !== 'mouse' || !layers || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const x = (0.5 - clientX / window.innerWidth) * 2 * REACH;
  const y = (0.5 - clientY / window.innerHeight) * 2 * REACH;
  layers.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
}
