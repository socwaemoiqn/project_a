/**
 * @file Nút Debug và các công cụ thử: trạng thái, FPS, gọi boss và tinh anh, bất tử, rồng bay thử, đổi nhân vật.
 * Chứa `AnimationInspector` và `CameraPanel`. Gửi lệnh `cmd:*` cho engine; lệnh làm ván dễ đi thì ván đó không tính kỷ lục.
 */
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_PRESET, PRESET_IDS, type PresetId } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { AnimationInspector } from './AnimationInspector';
import { CameraPanel } from './CameraPanel';
import { keepGameFocus } from './GameHUD';

interface DebugPanelProps {
  bus: EventBus;
  strings: Strings;
}

/** Mọi công cụ thử nghiệm, thu gọn sau một nút. Đóng thì các panel con không được mount. */
export function DebugPanel({ bus, strings }: DebugPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="right-column">
      <button
        type="button"
        className="debug-toggle"
        aria-expanded={isOpen}
        onMouseDown={keepGameFocus}
        onClick={() => setIsOpen(!isOpen)}
      >
        {strings.debug}
      </button>
      {isOpen && (
        <>
          <RunTools bus={bus} strings={strings} />
          <AnimationInspector bus={bus} strings={strings} />
          <CameraPanel bus={bus} strings={strings} />
        </>
      )}
    </div>
  );
}

/** Trạng thái animation, số liệu của vòng lặp và các nút tua nhanh ván. */
function RunTools({ bus, strings }: DebugPanelProps) {
  const [status, setStatus] = useState<EngineEvents['state:change']>({ state: 'IDLE', subState: 'NONE', previous: 'IDLE' });
  const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
  const [isImmortal, setIsImmortal] = useState(false);
  const [isSerpentActive, setIsSerpentActive] = useState(false);
  const progressBar = useRef<HTMLDivElement>(null);
  const progressText = useRef<HTMLSpanElement>(null);
  const telemetryText = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const replay = { replay: true };
    const subscriptions = [
      bus.on('state:change', setStatus, replay),
      bus.on('preset:change', (event) => setPreset(event.preset), replay),
      bus.on('immortal:change', (event) => setIsImmortal(event.isImmortal), replay),
      bus.on('serpent:change', (event) => setIsSerpentActive(event.isActive), replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', ({ progress, fps, drawCalls, activeLoops }) => {
        if (progressBar.current) progressBar.current.style.transform = `scaleX(${progress.toFixed(3)})`;
        if (progressText.current) progressText.current.textContent = `${Math.round(progress * 100)}%`;
        if (telemetryText.current) {
          telemetryText.current.textContent = `${Math.round(fps)} FPS · ${drawCalls} draw calls · ${activeLoops} loop`;
        }
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  const shownState = status.subState === 'BLOCK_IMPACT' ? 'BLOCK_IMPACT' : status.state;
  return (
    <section className="panel">
      <span className="state-badge" data-state={shownState}>{strings.states[shownState]}</span>
      <div className="meter-label">
        <span>{strings.progress}</span>
        <span ref={progressText}>0%</span>
      </div>
      <div className="meter"><div ref={progressBar} className="meter-fill" data-state={shownState} /></div>
      <p ref={telemetryText} className="telemetry" />
      <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:boss', {})}>
        {strings.summonBoss}
      </button>
      <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:champion', {})}>
        {strings.summonChampion}
      </button>
      <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:pact', {})}>
        {strings.takePact}
      </button>
      <label className="toggle" onMouseDown={keepGameFocus}>
        <input
          type="checkbox"
          checked={isImmortal}
          onChange={(event) => {
            bus.emit('cmd:immortal', { isImmortal: event.target.checked });
            // Trả bàn phím về cho game, nếu không phím Space sẽ bật tắt lại ô này.
            event.currentTarget.blur();
          }}
        />
        {strings.immortal}
      </label>
      <label className="toggle" onMouseDown={keepGameFocus}>
        <input
          type="checkbox"
          checked={isSerpentActive}
          onChange={(event) => {
            bus.emit('cmd:serpent', { isActive: event.target.checked });
            event.currentTarget.blur();
          }}
        />
        {strings.serpentPreview}
      </label>
      <div className="row presets" role="group" aria-label={strings.character}>
        {PRESET_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={preset === id}
            onMouseDown={keepGameFocus}
            onClick={() => bus.emit('cmd:preset', { preset: id })}
          >
            {strings.presets[id]}
          </button>
        ))}
      </div>
    </section>
  );
}
