/**
 * @file Cầu nối giữa React và engine: tạo `SandboxEngine` trên thẻ canvas và dispose nó khi unmount.
 * Trả `InputManager` ra cho `App`, và hiện thông báo lỗi khi máy không chạy được WebGL.
 */
import { useEffect, useRef, useState } from 'react';
import type { EventBus } from '../engine/core/EventBus';
import type { InputManager } from '../engine/core/InputManager';
import { SandboxEngine } from '../engine/sandbox/SandboxEngine';

interface GameCanvasProps {
  bus: EventBus;
  label: string;
  errorText: string;
  /** Nhận `InputManager` cho điều khiển cảm ứng, và null khi engine bị huỷ. Phải ổn định giữa các lần render. */
  onInputChange: (input: InputManager | null) => void;
}

/** Gắn engine vào canvas. Mọi giao tiếp khác đều đi qua EventBus. */
export function GameCanvas({ bus, label, errorText, onInputChange }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    let engine: SandboxEngine;
    try {
      engine = new SandboxEngine(canvasRef.current, bus);
    } catch (error) {
      console.error(error);
      setHasFailed(true);
      bus.emit('load:change', null); // Không có engine thì không ai cất màn hình loading.
      return;
    }
    engine.start();
    onInputChange(engine.input);
    return () => {
      onInputChange(null);
      engine.dispose();
    };
  }, [bus, onInputChange]);

  return (
    <>
      <canvas ref={canvasRef} className="game-canvas" aria-label={label} />
      {hasFailed && <p className="webgl-error" role="alert">{errorText}</p>}
    </>
  );
}
