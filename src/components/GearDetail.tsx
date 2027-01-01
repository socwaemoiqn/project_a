/**
 * @file Thẻ mô tả một món trang bị: hình, tên, phẩm, ô, bộ, dòng chính và các dòng phụ tách riêng (chấm, thanh và số theo màu phẩm của dòng; thanh là điểm trên mức tối đa của phẩm) và tiến độ bộ ở cuối; có món đang mặc cùng ô thì ghi chênh lệch từng dòng.
 * Túi đồ (`InventoryDialog`) và bảng Nhân vật (`GearSheet`) dùng. Màu từng chỉ số ở `GearStat`; chênh lệch ghi ▲▼.
 */
import { enhanceScale } from '../data/enhance';
import { linePointsOf, lineValue, setOf, slotOf, type GearBag } from '../data/gear';
import type { Strings } from '../data/locale';
import type { StatId } from '../data/stats';
import { equippedItems, type GearDrop } from '../engine/systems/Gear';
import { GearActivations } from './GearActivations';
import { GearIcon, gearRank } from './GearIcon';
import { GearStars } from './GearStars';
import { gradeProps } from './gradeProps';
import { GearSetProgress } from './GearSetProgress';
import { formatGearValue, GearStat } from './GearStat';

export function GearDetail({ strings, item, worn, bag }: { strings: Strings; item: GearDrop; worn?: GearDrop; bag?: GearBag }) {
  const text = strings.gear;
  const own = new Map(item.lines.map((line) => [line[0], line]));
  const other = new Map(worn?.lines.map((line) => [line[0], line]));
  // Dòng đầu là dòng chính (cố định theo ô, nên món đang mặc cùng ô cũng vậy); còn lại là dòng phụ bốc ngẫu nhiên.
  const [main, ...subs] = [...new Set([...own.keys(), ...other.keys()])];
  const row = (stat: StatId) => {
    const line = own.get(stat);
    const before = other.get(stat);
    const scale = enhanceScale(item.level);
    const change = (line ? lineValue(line) * scale : 0) - (before ? lineValue(before) * enhanceScale(worn?.level ?? 0) : 0);
    const max = line ? linePointsOf(line[2], item.realm)[1] : 1;
    return (
      <div key={stat} data-gear-stat={stat}>
        <dt>
          <i className="gear-dot" {...(line && gradeProps(gearRank(line[2])))} title={line && text.grades[line[2]]} />
          <GearStat strings={strings} stat={stat} />
        </dt>
        <dd {...(line && gradeProps(gearRank(line[2])))}>
          {line && <small>{text.rolled.replace('{points}', String(line[1])).replace('{max}', String(max))}</small>}
          <b>{line ? formatGearValue(stat, lineValue(line) * scale, strings) : '—'}</b>
          {worn && Math.abs(change) > 0.0005 && (
            <small data-tone={change > 0 ? 'gain' : 'loss'}>{change > 0 ? '▲' : '▼'} {formatGearValue(stat, Math.abs(change), strings).replace(/^[+−-]/, '')}</small>
          )}
        </dd>
        {line && <span className="gear-roll" aria-hidden="true" {...gradeProps(gearRank(line[2]))}><u style={{ width: `${(100 * line[1]) / max}%` }} /></span>}
      </div>
    );
  };
  return (
    <div className="goods-graded" {...gradeProps(gearRank(item.grade))}>
      <div className="goods-hero"><GearIcon id={item.id} grade={item.grade} level={item.level} /></div>
      <h2>{text.names[item.id]}{item.level > 0 && ` +${item.level}`}</h2>
      <GearStars level={item.level} />
      <p className="gear-kind">
        <span className="grade-text">{text.grades[item.grade]}</span> · {text.slots[slotOf(item.id)]} · {text.setLabel.replace('{set}', text.sets[item.set])}
        {item.realm > 1 && ` · ${strings.foundation.realm}`}
      </p>
      <h3 className="gear-group">{text.mainLine}</h3>
      <dl className="gear-lines" data-main>{row(main)}</dl>
      <h3 className="gear-group">{text.subLines}</h3>
      <dl className="gear-lines">{subs.map(row)}</dl>
      <GearActivations strings={strings} item={item} />
      {bag && (
        <div className="gear-sets gear-set-block">
          <GearSetProgress strings={strings} set={setOf(item.id)} count={equippedItems(bag).filter((each) => each.set === setOf(item.id)).length} />
        </div>
      )}
    </div>
  );
}
