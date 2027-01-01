/**
 * @file Bảng đan đang có tác dụng ở góc trên bên trái trong trận: mỗi viên một thẻ có hình, tên, tác dụng ngắn, số giây còn lại và vạch thời gian rút dần.
 * Nghe `elixir:change` do `ElixirSystem` phát. Năm giây cuối thẻ nhấp nháy. Dáng ở `.elixir-status` trong global.css.
 */
import { useEffect, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { ElixirIcon } from './AlchemyIcons';

export function ElixirStatus({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [slots, setSlots] = useState<EngineEvents['elixir:change']['slots']>([]);
  useEffect(() => bus.on('elixir:change', (next) => setSlots(next.slots), { replay: true }), [bus]);
  const active = slots.flatMap((slot) => (slot && slot.seconds > 0 ? [slot] : []));
  if (active.length === 0) return null;
  const text = strings.alchemy;
  return (
    <ul className="elixir-status" aria-label={text.battle}>
      {active.map(({ id, seconds, total }) => (
        <li key={id} data-ending={(seconds <= 5 && total > 5) || undefined}>
          <ElixirIcon id={id} />
          <strong>{text.pills[id]}</strong>
          <b>{seconds}s</b>
          <span>{text.status[id]}</span>
          <i aria-hidden="true"><i style={{ width: `${(seconds / total) * 100}%` }} /></i>
        </li>
      ))}
    </ul>
  );
}
