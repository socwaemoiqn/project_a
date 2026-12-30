/**
 * @file Trang bị nhận được trong bảng tổng kết, và phần đổi món khi túi đầy: chọn một món trong túi để bán, lấy món đang chờ. Rời bảng thì món còn chờ tự bán.
 * `SummaryRewards` đặt trong khối chiến lợi phẩm. Nghe `save:change`, gửi `cmd:gear-swap`.
 */
import { useEffect, useState } from 'react';
import { GEAR_BAG_SIZE, GEAR_BAG_WARN, lineValue } from '../data/gear';
import type { Strings } from '../data/locale';
import type { EventBus, RunSummary } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import type { GearDrop } from '../engine/systems/Gear';
import { formatNumber } from './formatNumber';
import { GearIcon, gearRank } from './GearIcon';
import { formatGearValue, GearStat } from './GearStat';
import { gradeProps } from './gradeProps';

export function GearLoot({ bus, strings, drops, autoFuse }: { bus: EventBus; strings: Strings; drops: readonly GearDrop[]; autoFuse: RunSummary['autoFuse'] }) {
  const text = strings.gear;
  const [save, setSave] = useState<SaveData | null>(null);
  useEffect(() => bus.on('save:change', ({ slot, slots }) => setSave(slots[slot]), { replay: true }), [bus]);
  if (drops.length === 0) return null;
  const bag = save?.gear;
  const sellable = bag?.items.filter((item) => !item.locked && !Object.values(bag.equipped).includes(item.uid)) ?? [];
  return (
    <>
      <ul className="loot gear-loot">
        {drops.map((item, index) => (
          <li key={index} tabIndex={0} {...gradeProps(gearRank(item.grade))}>
            <GearIcon id={item.id} grade={item.grade} />
            <span className="grade-text">{text.names[item.id]}</span>
            <span className="hint" role="note">
              {text.grades[item.grade]}
              {item.lines.map((line) => (
                <span key={line[0]} className="gear-hint-line" data-gear-stat={line[0]}><GearStat strings={strings} stat={line[0]} /><b {...gradeProps(gearRank(line[2]))}>{formatGearValue(line[0], lineValue(line), strings)}</b></span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {autoFuse.fused.length > 0 && (
        <p className="gear-bag-note">
          {text.autoFused.replace('{count}', String(autoFuse.fused.length)).replace('{cost}', formatNumber(autoFuse.cost, strings))}{': '}
          {autoFuse.fused.map((item, index) => <span key={index} {...gradeProps(gearRank(item.grade))}>{index > 0 && ', '}<span className="grade-text">{text.names[item.id]}</span></span>)}
        </p>
      )}
      {bag && bag.items.length >= GEAR_BAG_WARN && bag.overflow.length === 0 && (
        <p className="gear-bag-note" data-warn>{text.nearFull.replace('{count}', String(bag.items.length)).replace('{max}', String(GEAR_BAG_SIZE))}</p>
      )}
      {bag && bag.overflow.length > 0 && (
        <div className="gear-overflow">
          <p><b>{text.bagFull.replace('{max}', String(GEAR_BAG_SIZE))}</b></p>
          {bag.overflow.map((item) => (
            <label key={item.uid} {...gradeProps(gearRank(item.grade))}>
              <span className="grade-text">{text.names[item.id]}</span>
              <select value="" onChange={(event) => bus.emit('cmd:gear-swap', { take: item.uid, sell: Number(event.currentTarget.value) })}>
                <option value="" disabled>{text.swap}</option>
                {sellable.map((old) => (
                  <option key={old.uid} value={old.uid}>{`${text.names[old.id]} (${text.grades[old.grade]}, +${formatNumber(old.price, strings)})`}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
    </>
  );
}
