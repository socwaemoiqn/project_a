import { useEffect, useState } from 'react';
import { TIME_SCALE, type TriggerAction } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { keepGameFocus } from './SandboxHUD';

interface AnimationInspectorProps {
  bus: EventBus;
  strings: Strings;
}

const ACTIONS: readonly TriggerAction[] = ['IDLE', 'MOVE', 'ATTACK', 'BLOCK', 'BLOCK_IMPACT', 'HIT', 'CAST_SKILL'];

export function AnimationInspector({ bus, strings }: AnimationInspectorProps) {
  const [timeScale, setTimeScale] = useState<number>(TIME_SCALE.default);
  const [isDummyActive, setIsDummyActive] = useState(true);
  const [isOpen, setIsOpen] = useState(() => window.innerWidth > 720 && window.innerHeight > 600);

  useEffect(() => bus.on('timescale:change', ({ value }) => setTimeScale(value), { replay: true }), [bus]);

  useEffect(() => bus.on('dummy:change', (event) => setIsDummyActive(event.isAttackEnabled), { replay: true }), [bus]);

  return (
    <details className="panel inspector" open={isOpen} onToggle={(e) => setIsOpen(e.currentTarget.open)}>
      <summary onMouseDown={keepGameFocus}>{strings.inspector}</summary>
      <label className="meter-label" htmlFor="time-scale">
        <span>{strings.timeScale}</span>
        <output htmlFor="time-scale">{timeScale.toFixed(2)}x</output>
      </label>
      <input
        id="time-scale"
        type="range"
        min={TIME_SCALE.min}
        max={TIME_SCALE.max}
        step={TIME_SCALE.step}
        value={timeScale}
        onChange={(e) => bus.emit('cmd:timescale', { value: Number(e.target.value) })}
        onPointerUp={(e) => e.currentTarget.blur()}
      />
      <button
        type="button"
        onMouseDown={keepGameFocus}
        onClick={() => bus.emit('cmd:timescale', { value: TIME_SCALE.default })}
      >
        {strings.reset}
      </button>
      <h2>{strings.trigger}</h2>
      <div className="trigger-grid">
        {ACTIONS.map((action) => (
          <button
            key={action}
            type="button"
            data-action={action}
            onMouseDown={keepGameFocus}
            onClick={() => bus.emit('cmd:trigger', { action })}
          >
            {strings.states[action]}
          </button>
        ))}
      </div>
      <label className="toggle" onMouseDown={keepGameFocus}>
        <input
          type="checkbox"
          checked={isDummyActive}
          onChange={(e) => bus.emit('cmd:dummy', { isAttackEnabled: e.target.checked })}
        />
        {strings.dummyAttacks}
      </label>
    </details>
  );
}
