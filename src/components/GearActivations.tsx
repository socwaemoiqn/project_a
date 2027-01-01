/**
 * @file Ba dòng kích hoạt của một món (mở ở +4, +8, +10): dòng đã mở sáng màu chỉ số, dòng chưa mở mờ kèm mốc cần đạt.
 * `GearDetail` và màn Chế tạo (`CraftDialog`) dùng; số liệu ở `ACTIVATIONS` trong src/data/enhance.ts.
 */
import { activationsOf } from '../data/enhance';
import { slotOf, type GearItem } from '../data/gear';
import type { Strings } from '../data/locale';
import { formatGearValue, GearStat } from './GearStat';

/** @param next cấp sắp đập tới: dòng sẽ mở ở cấp đó được đánh dấu. */
export function GearActivations({ strings, item, next }: { strings: Strings; item: Pick<GearItem, 'id' | 'realm' | 'level'>; next?: number }) {
  return (
    <>
      <h3 className="gear-group">{strings.craft.activations}</h3>
      <ul className="gear-activations">
        {activationsOf(slotOf(item.id), item.realm, item.level).map(({ level, stat, value, isOn }) => (
          <li key={level} data-on={isOn || undefined} data-next={next === level || undefined} data-gear-stat={stat}>
            <b>{isOn ? '✦' : '🔒'} +{level}</b>
            <GearStat strings={strings} stat={stat} />
            <span>{formatGearValue(stat, value, strings)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
