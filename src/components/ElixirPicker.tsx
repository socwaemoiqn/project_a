/**
 * @file Ba ô đan mang vào trận ở bảng Nhân vật, tab Trang bị: hàng ô đánh số theo phím 1, 2, 3 và danh sách đan để bỏ vào ô đang chọn.
 * `GearSheet` ghép vào. Gửi `cmd:alchemy-slot`; luật ở src/engine/systems/Alchemy.ts.
 */
import { noCarried, PILL_IDS, PILLS } from '../data/alchemy';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { ElixirIcon } from './AlchemyIcons';

interface PickerProps {
  strings: Strings;
  save: SaveData | null;
  /** Ô đang mở, null là đang xem trang bị. */
  shown: number | null;
}

export function ElixirRow({ strings, save, shown, onShow }: PickerProps & { onShow: (slot: number) => void }) {
  const text = strings.alchemy;
  return (
    <div className="pill-slots" role="group" aria-label={text.battle}>
      {(save?.carried ?? noCarried()).map((id, index) => {
        const count = id ? save?.elixirs[id] ?? 0 : 0;
        return (
          <button
            key={index} type="button" aria-pressed={shown === index} data-empty={!id || count === 0 || undefined}
            aria-label={`${text.slot.replace('{key}', String(index + 1))}: ${id ? `${text.pills[id]} × ${count}` : text.emptySlot}`}
            title={id ? `${text.pills[id]}: ${text.effects[id]}` : text.emptySlot} onClick={() => onShow(index)}
          >
            {id ? <ElixirIcon id={id} /> : <span aria-hidden="true">＋</span>}
            <kbd>{index + 1}</kbd>
            {id && <b>{count}</b>}
          </button>
        );
      })}
    </div>
  );
}

export function ElixirChoices({ bus, strings, save, shown }: PickerProps & { bus: EventBus; shown: number }) {
  const text = strings.alchemy;
  const carried = save?.carried ?? noCarried();
  const current = carried[shown];
  return (
    <>
      <div className="stage-info goods-panel-body">
        <h3>{text.slot.replace('{key}', String(shown + 1))}</h3>
        <div className="pill-choices">
          {PILL_IDS.filter((id) => PILLS[id].use).map((id) => {
            const count = save?.elixirs[id] ?? 0;
            const at = carried.indexOf(id);
            // Hết đan thì không bỏ vào ô mới được; đang nằm ở ô nào đó thì vẫn chuyển được.
            const isOff = count === 0 && at < 0;
            return (
              <button key={id} type="button" aria-pressed={current === id} aria-disabled={isOff} onClick={() => !isOff && bus.emit('cmd:alchemy-slot', { slot: shown, id })}>
                <ElixirIcon id={id} />
                <strong>{text.pills[id]}</strong>
                <b>×{count}</b>
                <small>{text.effects[id]}{at >= 0 && at !== shown && ` (${text.slot.replace('{key}', String(at + 1))})`}</small>
              </button>
            );
          })}
        </div>
        <p className="craft-small">{text.slotNote}</p>
      </div>
      <button type="button" className="stage-enter" aria-disabled={!current} onClick={() => current && bus.emit('cmd:alchemy-slot', { slot: shown, id: null })}>{text.takeOut}</button>
    </>
  );
}
