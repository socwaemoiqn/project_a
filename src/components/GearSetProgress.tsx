/**
 * @file Tiến độ kích hoạt của một bộ trang bị: tên bộ kèm số món đang mặc, sáu viên kim cương và hai mốc, mốc đạt thì sáng.
 * Trang Trang bị của bảng Nhân vật (`GearSheet`) và thẻ mô tả món (`GearDetail`) dùng chung. Dáng ở `.gear-sets` trong global.css.
 */
import { GEAR_SLOTS, SET_BONUS, type GearSetId } from '../data/gear';
import type { Strings } from '../data/locale';

export function GearSetProgress({ strings, set, count }: { strings: Strings; set: GearSetId; count: number }) {
  const text = strings.gear;
  return (
    <p data-set={set}>
      <b>{text.setLabel.replace('{set}', text.sets[set])} ({count}/{GEAR_SLOTS.length})</b>
      <span aria-hidden="true">{GEAR_SLOTS.map((slot, index) => <u key={slot} data-on={index < count || undefined} />)}</span>
      {text.setBonus[set].map((line, index) => <small key={line} data-on={count >= SET_BONUS.pieces[index] || undefined}>{line}</small>)}
    </p>
  );
}
