/**
 * @file Panel kiểm tra animation: tốc độ thời gian, số vòng rồng xoay, kích hoạt từng trạng thái, bật tắt bầy quái, hình nộm và hiệu ứng sprite sheet.
 * Nằm trong `DebugPanel`. Mọi nút đều gửi lệnh `cmd:*` cho `SandboxEngine`.
 */
import { useEffect, useState, type ChangeEvent } from 'react';
import { TIME_SCALE, type TriggerAction } from '../data/characterConfig';
import { DRAGON_PALM, DRAGON_TURNS } from '../data/dragonPalm';
import { HORDE } from '../data/enemies';
import { DEFAULT_SPRITE_EFFECTS_ENABLED, SPRITE_EFFECT_IDS } from '../data/spriteEffects';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { keepGameFocus } from './GameHUD';

interface AnimationInspectorProps {
  bus: EventBus;
  strings: Strings;
}

const ACTIONS: readonly TriggerAction[] = ['IDLE', 'MOVE', 'ATTACK', 'BLOCK', 'BLOCK_IMPACT', 'HIT', 'CAST_SKILL'];

/** Trả bàn phím về cho game sau khi bật tắt, nếu không phím Space sẽ bật tắt lại ô này thay vì tung chiêu. */
const releaseFocus = (event: ChangeEvent<HTMLInputElement>): void => event.currentTarget.blur();

export function AnimationInspector({ bus, strings }: AnimationInspectorProps) {
  const [timeScale, setTimeScale] = useState<number>(TIME_SCALE.default);
  const [dragonTurns, setDragonTurns] = useState<number>(DRAGON_PALM.orbit.turns);
  const [dummy, setDummy] = useState({ isActive: false, isAttackEnabled: true });
  const [isHordeEnabled, setIsHordeEnabled] = useState(true);
  const [isSpriteEnabled, setIsSpriteEnabled] = useState(DEFAULT_SPRITE_EFFECTS_ENABLED);

  useEffect(() => bus.on('timescale:change', ({ value }) => setTimeScale(value), { replay: true }), [bus]);

  useEffect(() => bus.on('dragon-turns:change', ({ turns }) => setDragonTurns(turns), { replay: true }), [bus]);

  useEffect(() => bus.on('dummy:change', setDummy, { replay: true }), [bus]);

  useEffect(() => bus.on('horde:change', (event) => setIsHordeEnabled(event.isEnabled), { replay: true }), [bus]);

  useEffect(() => bus.on('sprite-effects:change', (event) => setIsSpriteEnabled(event.isEnabled), { replay: true }), [bus]);

  return (
    <details className="panel inspector" open>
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
      <label className="meter-label" htmlFor="dragon-turns">
        <span>{strings.dragonTurns}</span>
        <output htmlFor="dragon-turns">{dragonTurns.toFixed(1)}</output>
      </label>
      <input
        id="dragon-turns"
        type="range"
        min={DRAGON_TURNS.min}
        max={DRAGON_TURNS.max}
        step={DRAGON_TURNS.step}
        value={dragonTurns}
        onChange={(e) => bus.emit('cmd:dragon-turns', { turns: Number(e.target.value) })}
        onPointerUp={(e) => e.currentTarget.blur()}
      />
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
      <h2>{strings.opponents}</h2>
      <button type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:level-up', {})}>
        {strings.addLevel}
      </button>
      <label className="toggle" onMouseDown={keepGameFocus}>
        <input
          type="checkbox"
          checked={isHordeEnabled}
          onChange={(e) => {
            bus.emit('cmd:horde', { isEnabled: e.target.checked });
            releaseFocus(e);
          }}
        />
        {strings.horde}
      </label>
      <button
        type="button"
        disabled={!isHordeEnabled}
        onMouseDown={keepGameFocus}
        onClick={() => bus.emit('cmd:horde-burst', { count: HORDE.burst })}
      >
        {strings.hordeBurst} {HORDE.burst}
      </button>
      <label className="toggle" onMouseDown={keepGameFocus}>
        <input
          type="checkbox"
          checked={dummy.isActive}
          onChange={(e) => {
            bus.emit('cmd:dummy', { isActive: e.target.checked });
            releaseFocus(e);
          }}
        />
        {strings.dummy}
      </label>
      {dummy.isActive && (
        <label className="toggle" onMouseDown={keepGameFocus}>
          <input
            type="checkbox"
            checked={dummy.isAttackEnabled}
            onChange={(e) => {
              bus.emit('cmd:dummy', { isAttackEnabled: e.target.checked });
              releaseFocus(e);
            }}
          />
          {strings.dummyAttacks}
        </label>
      )}
      <h2>{strings.spriteEffects}</h2>
      <label className="toggle" onMouseDown={keepGameFocus}>
        <input
          type="checkbox"
          checked={isSpriteEnabled}
          onChange={(e) => {
            bus.emit('cmd:sprite-effects', { isEnabled: e.target.checked });
            releaseFocus(e);
          }}
        />
        {strings.spriteToggle}
      </label>
      <div className="trigger-grid">
        {SPRITE_EFFECT_IDS.map((id) => (
          <button key={id} type="button" onMouseDown={keepGameFocus} onClick={() => bus.emit('cmd:sprite-preview', { id })}>
            {strings.spritePreview[id]}
          </button>
        ))}
      </div>
    </details>
  );
}
