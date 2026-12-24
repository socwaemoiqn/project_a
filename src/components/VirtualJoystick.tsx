/**
 * @file Cần điều khiển ảo để di chuyển, cho màn hình cảm ứng.
 * Ghi thẳng vào `InputManager.setVirtualMove` và dời núm qua ref để không re-render. Đi cùng `ActionPad`.
 */
import { useEffect, useRef, type PointerEvent } from 'react';
import type { InputManager } from '../engine/core/InputManager';

interface VirtualJoystickProps {
  input: InputManager | null;
  label: string;
}

/** Quãng kéo tối đa của núm, tính bằng pixel. */
const TRAVEL = 46;
const DEAD_ZONE = 0.18;

/**
 * Joystick cho cảm ứng và chuột. Ghi thẳng vào `InputManager`, và di chuyển núm qua ref nên kéo
 * không gây re-render.
 */
export function VirtualJoystick({ input, label }: VirtualJoystickProps) {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const activePointer = useRef<number | null>(null);

  useEffect(() => {
    // Cửa sổ mất focus thì InputManager tự nhả; ở đây chỉ cần đưa núm về giữa.
    const reset = (): void => {
      activePointer.current = null;
      if (knob.current) knob.current.style.transform = '';
      input?.setVirtualMove(0, 0);
    };
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('blur', reset);
      reset();
    };
  }, [input]);

  const move = (event: PointerEvent): void => {
    if (activePointer.current !== event.pointerId || !base.current || !knob.current) return;
    const rect = base.current.getBoundingClientRect();
    let x = (event.clientX - rect.left - rect.width / 2) / TRAVEL;
    let y = (event.clientY - rect.top - rect.height / 2) / TRAVEL;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    knob.current.style.transform = `translate(${x * TRAVEL}px, ${y * TRAVEL}px)`;
    const isActive = length > DEAD_ZONE;
    input?.setVirtualMove(isActive ? x : 0, isActive ? y : 0);
  };

  const release = (event: PointerEvent): void => {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    if (knob.current) knob.current.style.transform = '';
    input?.setVirtualMove(0, 0);
  };

  return (
    <div
      ref={base}
      className="joystick"
      role="img"
      aria-label={label}
      onPointerDown={(event) => {
        if (activePointer.current !== null) return;
        activePointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div ref={knob} className="joystick-knob" />
    </div>
  );
}
