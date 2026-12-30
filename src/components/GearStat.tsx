/**
 * @file Tên một chỉ số của trang bị kèm icon, mỗi chỉ số một màu riêng (`[data-gear-stat]` trong global.css).
 * Thẻ mô tả món (`GearDetail`), trang Trang bị của bảng Nhân vật (`GearSheet`) và bảng tổng kết (`GearLoot`) dùng chung.
 */
import { HP_REGEN } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import type { StatId } from '../data/stats';
import { StatIcon } from './upgradeIcons';

/** Trang bị lưu số dương; hồi chiêu là bớt đi nên đổi dấu khi ghi ra. */
export const signedGearValue = (stat: StatId, value: number): number => (stat === 'cooldown' ? -value : value);

/** Phần trăm có dấu, viết theo ngôn ngữ đang chọn (tiếng Việt dùng dấu phẩy). Hồi máu cũng ghi phần trăm: vài điểm chỉ đáng vài phần nghìn máu mỗi giây. */
export const formatGearValue = (stat: StatId, value: number, strings: Strings): string =>
  `${(signedGearValue(stat, value) * 100).toLocaleString(strings.numberLocale, { maximumFractionDigits: 1, signDisplay: 'exceptZero' })}%`;

/** Số máu mỗi giây đủ ba chữ số, ghi kèm ở dòng tổng của hồi máu. */
export const formatGearRegen = (value: number, strings: Strings): string =>
  `+${(HP_REGEN * value).toLocaleString(strings.numberLocale, { maximumFractionDigits: 3 })}/s`;

export function GearStat({ strings, stat }: { strings: Strings; stat: StatId }) {
  return (
    <span className="gear-stat" data-gear-stat={stat}>
      <StatIcon id={stat} />
      {strings.passiveStats[stat]}
    </span>
  );
}
