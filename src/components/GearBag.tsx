/**
 * @file Vùng trang bị trong Túi đồ: sáu ô đang mặc ở trên, hàng lọc theo phẩm và nút sắp xếp, lưới các món trong túi ở dưới, chế độ Bán nhiều (tích chọn nhiều món), và các nút mặc, tháo, khoá, bán, ghép của món đang chọn.
 * `InventoryDialog` hiện ở tab Trang bị. Gửi `cmd:gear-*`; luật ở src/engine/systems/Gear.ts.
 */
import { useState } from 'react';
import { canWear, GEAR_AUTO_GRADES, GEAR_BAG_SIZE, GEAR_BAG_WARN, GEAR_FUSE, GEAR_GRADES, GEAR_SLOTS, slotOf, type GearFilterId, type GearGrade, type GearSort, type GearBag as Bag, type GearItem } from '../data/gear';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { fuseMaterials, isSellable } from '../engine/systems/Gear';
import { formatNumber } from './formatNumber';
import { GearFilter } from './GearFilter';
import { GearIcon, gearRank } from './GearIcon';
import { GoodsSlot } from './GoodsScreen';
import { gradeProps } from './gradeProps';

/** Lưới luôn đủ ít nhất chừng này ô, thiếu món thì bày ô trống mờ. */
const GRID_SLOTS = 24;
const GRID_COLUMNS = 8;

interface GearGridProps {
  bus: EventBus;
  strings: Strings;
  bag: Bag;
  /** Các món trong túi (không tính món đang mặc) và phần còn lại sau khi lọc, sắp. */
  stored: readonly GearItem[];
  shown: readonly GearItem[];
  filter: GearFilterId;
  sort: GearSort;
  picked: number | undefined;
  onPick: (uid: number) => void;
  /** Các món đang tích để bán; `null` là không ở chế độ Bán nhiều. */
  selling: ReadonlySet<number> | null;
  onSelling: (next: ReadonlySet<number> | null) => void;
}

export function GearGrid({ bus, strings, bag, stored, shown, filter, sort, picked, onPick, selling, onSelling }: GearGridProps) {
  const text = strings.gear;
  const items = bag.items;
  const sellable = stored.filter((item) => isSellable(bag, item));
  /** Tích thêm mọi món bán được thuộc các phẩm này, kể cả món đang bị bộ lọc giấu. */
  const pickGrades = (grades: readonly GearGrade[]) => onSelling(new Set([...selling ?? [], ...sellable.filter((item) => grades.includes(item.grade)).map((item) => item.uid)]));
  /** Ô trong lưới lúc Bán nhiều: bấm là tích hoặc bỏ tích. */
  const sellSlot = (item: GearItem) => {
    const isOn = selling!.has(item.uid);
    const canPick = isSellable(bag, item);
    return (
      <GoodsSlot
        key={item.uid} label={`${text.names[item.id]} (${text.grades[item.grade]})`} icon={<GearIcon id={item.id} grade={item.grade} level={item.level} />}
        rank={gearRank(item.grade)} isActive={isOn} isDisabled={!canPick}
        onPick={() => {
          if (!canPick) return;
          const next = new Set(selling);
          if (!next.delete(item.uid)) next.add(item.uid);
          onSelling(next);
        }}
      >
        {item.locked && <i className="gear-mark" aria-hidden="true">🔒</i>}
        {isOn && <i className="gear-check" aria-hidden="true">✓</i>}
      </GoodsSlot>
    );
  };
  const slot = (item: GearItem) => (
    <GoodsSlot
      key={item.uid} label={`${text.names[item.id]} (${text.grades[item.grade]})`} icon={<GearIcon id={item.id} grade={item.grade} level={item.level} />}
      rank={gearRank(item.grade)} isActive={item.uid === picked} onPick={() => onPick(item.uid)}
      onUse={bag.equipped[slotOf(item.id)] === item.uid ? undefined : () => { onPick(item.uid); bus.emit('cmd:gear-equip', { uid: item.uid }); }}
    >
      {item.locked && <i className="gear-mark" aria-hidden="true">🔒</i>}
    </GoodsSlot>
  );
  return (
    <>
      {!selling && <div className="gear-worn">
        {GEAR_SLOTS.map((id) => {
          const item = bag.items.find((each) => each.uid === bag.equipped[id]);
          return (
            <figure key={id}>
              {item ? slot(item) : <span className="goods-empty"><GearIcon slot={id} /></span>}
              <figcaption>{text.slots[id]}</figcaption>
            </figure>
          );
        })}
      </div>}
      {selling && <p className="goods-note">{text.sellHint}</p>}
      <p className="goods-note">{text.count.replace('{count}', String(items.length)).replace('{max}', String(GEAR_BAG_SIZE))}</p>
      {!selling && items.length >= GEAR_BAG_WARN && <p className="gear-bag-note" data-warn>{text.nearFull.replace('{count}', String(items.length)).replace('{max}', String(GEAR_BAG_SIZE))}</p>}
      {bag.overflow.length > 0 && <p className="gear-bag-note" data-warn>{text.waiting.replace('{count}', String(bag.overflow.length))}</p>}
      {selling && (
        <div className="gear-sell-bar">
          <button type="button" className="screen-jump" onClick={() => pickGrades(GEAR_AUTO_GRADES)}>{text.sellPickAll}</button>
          {GEAR_AUTO_GRADES.map((grade) => (
            <button key={grade} type="button" className="screen-jump" onClick={() => pickGrades([grade])}>{text.sellPickGrade.replace('{grade}', text.grades[grade])}</button>
          ))}
          <button type="button" className="screen-jump" onClick={() => onSelling(new Set())}>{text.sellClear}</button>
        </div>
      )}
      <GearFilter bus={bus} strings={strings} items={stored} filter={filter} sort={sort} />
      <div id="bag-slots" role="tabpanel" className={selling ? 'goods-grid gear-selling' : 'goods-grid'}>
        {shown.map(selling ? sellSlot : slot)}
        {Array.from({ length: Math.max(GRID_SLOTS, Math.ceil(shown.length / GRID_COLUMNS) * GRID_COLUMNS) - shown.length }, (_, index) => <span key={index} className="goods-empty" aria-hidden="true" />)}
      </div>
      {items.length === 0 && <p className="goods-note">{text.empty}</p>}
      {items.length > 0 && filter !== 'all' && shown.length === 0 && <p className="goods-note">{text.noneOfGrade.replace('{grade}', text.grades[filter])}</p>}
    </>
  );
}

/** @param canSell trang Trang bị của bảng Nhân vật không bán và không ghép, chỉ Túi đồ mới làm hai việc đó. */
export function GearActions({ bus, strings, bag, item, isFoundation, canSell = true, stones = 0, onCraft, onSellMany }: { bus: EventBus; strings: Strings; bag: Bag; item: GearItem; isFoundation: boolean; canSell?: boolean; stones?: number; onCraft?: () => void; onSellMany?: () => void }) {
  const text = strings.gear;
  const slot = slotOf(item.id);
  const isWorn = bag.equipped[slot] === item.uid;
  const isBarred = !isWorn && !canWear(item.realm, isFoundation);
  /** Món đang hỏi xác nhận ghép. Đổi món khác thì câu hỏi tự mất. */
  const [asking, setAsking] = useState<number>();
  const hasSellable = bag.items.some((each) => isSellable(bag, each));
  const materials = canSell ? fuseMaterials(bag, item.uid) : [];
  const cost = GEAR_FUSE.cost[item.grade];
  const canFuse = materials.length === GEAR_FUSE.count && cost !== undefined && stones >= cost;
  if (asking === item.uid && canFuse) {
    return (
      <div className="gear-actions gear-confirm" role="group">
        <p>{text.fuseAsk.replace('{cost}', formatNumber(cost, strings)).replace('{grade}', text.grades[GEAR_GRADES[GEAR_GRADES.indexOf(item.grade) + 1]])}</p>
        <ul>
          {materials.map((uid) => {
            const used = bag.items.find((each) => each.uid === uid)!;
            return <li key={uid} {...gradeProps(gearRank(used.grade))}><span className="grade-text">{text.names[used.id]}</span></li>;
          })}
        </ul>
        <button type="button" className="stage-enter gear-main" onClick={() => { setAsking(undefined); bus.emit('cmd:gear-fuse', { uids: materials }); }}>{text.fuseYes}</button>
        <button type="button" onClick={() => setAsking(undefined)}>{text.fuseNo}</button>
      </div>
    );
  }
  return (
    <div className="gear-actions">
      <button type="button" className={`stage-enter ${isWorn ? 'gear-off' : 'gear-main'}`} aria-disabled={isBarred} onClick={() => (isWorn ? bus.emit('cmd:gear-unequip', { slot }) : bus.emit('cmd:gear-equip', { uid: item.uid }))}>
        {isWorn ? text.unequip : isBarred ? text.needFoundation : text.equip}
      </button>
      <button type="button" aria-pressed={item.locked} onClick={() => bus.emit('cmd:gear-lock', { uid: item.uid })}>{item.locked ? text.unlock : text.lock}</button>
      {/* `aria-disabled` chứ không `disabled`: nút tắt hẳn thì mất focus và phím B không đóng được bảng. Cửa giao dịch tự từ chối. */}
      {onCraft && <button type="button" className="gear-craft" onClick={onCraft}>{strings.craft.tabs.enhance}</button>}
      {canSell && item.level > 0 && <p className="gear-bag-note">{strings.craft.locked}</p>}
      {canSell && (
        <button type="button" aria-disabled={isWorn || item.locked || item.level > 0} onClick={() => bus.emit('cmd:gear-sell', { uid: item.uid })}>
          {text.sell.replace('{price}', formatNumber(item.price, strings))}
        </button>
      )}
      {onSellMany && <button type="button" aria-disabled={!hasSellable} onClick={() => hasSellable && onSellMany()}>{text.sellMany}</button>}
      {canSell && cost !== undefined && !isWorn && !item.locked && item.level === 0 && (
        <button type="button" className="gear-fuse" aria-disabled={!canFuse} onClick={() => canFuse && setAsking(item.uid)}>
          {text.fuse.replace('{have}', String(materials.length)).replace('{count}', String(GEAR_FUSE.count)).replace('{cost}', formatNumber(cost, strings))}
        </button>
      )}
    </div>
  );
}
