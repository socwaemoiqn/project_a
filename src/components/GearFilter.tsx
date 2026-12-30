/**
 * @file Lọc theo phẩm và sắp xếp trang bị: hàng nút, thứ tự của từng cách sắp, và lực chiến khi mặc thử một món.
 * Túi đồ (`InventoryDialog`, `GearBag`) và trang Trang bị của bảng Nhân vật (`GearSheet`) dùng. Lựa chọn lưu trong cài đặt (`gearFilter`, `gearSort`).
 */
import { GEAR_FILTERS, GEAR_GRADES, GEAR_SETS, GEAR_SLOTS, GEAR_SORTS, slotOf, type GearBag, type GearFilterId, type GearItem, type GearSort } from '../data/gear';
import type { Strings } from '../data/locale';
import { combatPower } from '../data/power';
import type { StatId } from '../data/stats';
import type { EventBus } from '../engine/core/EventBus';
import { gearModifiers, setTiers } from '../engine/systems/Gear';
import { gearRank } from './GearIcon';
import { gradeProps } from './gradeProps';

type Values = Readonly<Record<StatId, number>>;

/** Lực chiến nếu mặc `item` thay món đang ở ô đó. Bỏ qua các hệ số nhân nên chỉ để so sánh. */
export function powerWith(bag: GearBag, values: Values, item: GearItem): number {
  const next = { ...values };
  for (const { stat, add = 0 } of gearModifiers(bag)) next[stat] -= add;
  const swapped = { ...bag, equipped: { ...bag.equipped, [slotOf(item.id)]: item.uid } };
  for (const { stat, add = 0 } of gearModifiers(swapped)) next[stat] += add;
  return combatPower(next, setTiers(swapped));
}

const gradeOrder = (item: GearItem): number => GEAR_GRADES.indexOf(item.grade);
const slotOrder = (item: GearItem): number => GEAR_SLOTS.indexOf(slotOf(item.id));
const byGrade = (a: GearItem, b: GearItem): number => gradeOrder(b) - gradeOrder(a) || b.uid - a.uid;

/** Các món qua được bộ lọc, theo cách sắp đang chọn. Chưa biết chỉ số thì sắp theo lực chiến tạm như theo phẩm. */
export function viewGear(bag: GearBag, items: readonly GearItem[], filter: GearFilterId, sort: GearSort, values: Values | null): GearItem[] {
  const shown = items.filter((item) => filter === 'all' || item.grade === filter);
  if (sort === 'power' && values) {
    const power = new Map(shown.map((item) => [item.uid, powerWith(bag, values, item)]));
    return shown.sort((a, b) => power.get(b.uid)! - power.get(a.uid)! || byGrade(a, b));
  }
  if (sort === 'newest') return shown.sort((a, b) => b.uid - a.uid);
  if (sort === 'slot') return shown.sort((a, b) => slotOrder(a) - slotOrder(b) || byGrade(a, b));
  if (sort === 'set') return shown.sort((a, b) => GEAR_SETS.indexOf(a.set) - GEAR_SETS.indexOf(b.set) || slotOrder(a) - slotOrder(b) || byGrade(a, b));
  return shown.sort(byGrade);
}

interface GearFilterProps {
  bus: EventBus;
  strings: Strings;
  /** Các món mà bộ lọc áp vào, để đếm số món mỗi phẩm. */
  items: readonly GearItem[];
  filter: GearFilterId;
  sort: GearSort;
}

export function GearFilter({ bus, strings, items, filter, sort }: GearFilterProps) {
  const text = strings.gear;
  return (
    <div className="gear-filter" role="group" aria-label={text.filter}>
      {GEAR_FILTERS.map((id) => (
        <button key={id} type="button" data-filter={id} aria-pressed={filter === id} {...gradeProps(id === 'all' ? undefined : gearRank(id))} onClick={() => bus.emit('cmd:settings', { gearFilter: id })}>
          {id === 'all' ? text.all : text.grades[id]} <small>{id === 'all' ? items.length : items.filter((item) => item.grade === id).length}</small>
        </button>
      ))}
      <button type="button" className="gear-sort" onClick={() => bus.emit('cmd:settings', { gearSort: GEAR_SORTS[(GEAR_SORTS.indexOf(sort) + 1) % GEAR_SORTS.length] })}>
        <span aria-hidden="true">⇅</span> {text.sortLabel}: {text.sorts[sort]}
      </button>
    </div>
  );
}
