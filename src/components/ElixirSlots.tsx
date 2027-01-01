/**
 * @file Ba ô đan mang theo trên thanh đáy trong trận: hình viên đan, phím 1 tới 3, số giây buff còn lại. Đã uống thì xám.
 * `BattleBar` gắn vào. Nghe `elixir:change` do `ElixirSystem` phát, bấm thì gửi `cmd:elixir`. Dáng ở `.elixirs` trong global.css.
 */
import { useEffect, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { ElixirIcon } from './AlchemyIcons';

export function ElixirSlots({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [slots, setSlots] = useState<EngineEvents['elixir:change']['slots']>([]);
  useEffect(() => bus.on('elixir:change', (next) => setSlots(next.slots), { replay: true }), [bus]);
  if (slots.every((slot) => !slot)) return null;
  const text = strings.alchemy;
  return (
    <ul className="elixirs" aria-label={text.battle}>
      {slots.map((slot, index) => {
        if (!slot) return <li key={index} className="elixir-none" aria-hidden="true"><kbd>{index + 1}</kbd></li>;
        const { id, isUsed, seconds } = slot;
        return (
        <li key={id}>
          <button
            type="button" data-used={isUsed || undefined} data-on={seconds > 0 || undefined} aria-disabled={isUsed}
            aria-label={`${text.pills[id]} (${index + 1})`} title={`${text.pills[id]}: ${text.effects[id]}`}
            onMouseDown={(event) => event.preventDefault()} onClick={() => !isUsed && bus.emit('cmd:elixir', { slot: index })}
          >
            <ElixirIcon id={id} />
            {seconds > 0 && <b aria-hidden="true">{seconds}</b>}
            <kbd>{index + 1}</kbd>
          </button>
        </li>
        );
      })}
    </ul>
  );
}
