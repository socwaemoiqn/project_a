/**
 * @file Khung bên phải của chế độ Bán nhiều trong Túi đồ: số món và tiền theo từng phẩm, tổng thu về, nút bán và câu hỏi xác nhận.
 * `InventoryDialog` hiện khi đang bán nhiều; lưới tích chọn ở `GearBag`. Bán bằng `cmd:gear-sell-many`, luật ở src/engine/systems/Gear.ts.
 */
import { GEAR_AUTO_GRADES, GEAR_GRADES, type GearItem } from '../data/gear';
import type { Strings } from '../data/locale';
import { formatNumber } from './formatNumber';
import { gearRank } from './GearIcon';
import { gradeProps } from './gradeProps';
import { StoneIcon } from './TitleAssets';

const totalOf = (items: readonly GearItem[]): number => items.reduce((total, item) => total + item.price, 0);

export function GearSellSummary({ strings, items }: { strings: Strings; items: readonly GearItem[] }) {
  const text = strings.gear;
  return (
    <>
      <h2>{text.sellMany}</h2>
      {items.length === 0 && <p className="craft-small">{text.sellNone}</p>}
      <ul className="gear-sell-list">
        {GEAR_GRADES.map((grade) => {
          const ofGrade = items.filter((item) => item.grade === grade);
          return ofGrade.length > 0 && (
            <li key={grade} {...gradeProps(gearRank(grade))}>
              <span className="grade-text">{text.grades[grade]} × {ofGrade.length}</span>
              <b>+{formatNumber(totalOf(ofGrade), strings)}</b>
            </li>
          );
        })}
      </ul>
      <p className="gear-sell-total">{text.sellTotal} <b><StoneIcon />{formatNumber(totalOf(items), strings)}</b></p>
    </>
  );
}

interface GearSellActionsProps {
  strings: Strings;
  items: readonly GearItem[];
  isAsking: boolean;
  onAsk: (isAsking: boolean) => void;
  onSell: () => void;
  onCancel: () => void;
}

export function GearSellActions({ strings, items, isAsking, onAsk, onSell, onCancel }: GearSellActionsProps) {
  const text = strings.gear;
  const count = String(items.length);
  const rare = items.filter((item) => !GEAR_AUTO_GRADES.includes(item.grade)).length;
  if (isAsking && items.length > 0) {
    return (
      <div key="ask" className="gear-actions gear-confirm" role="group">
        <p>{text.sellAsk.replace('{count}', count).replace('{total}', formatNumber(totalOf(items), strings))}</p>
        {rare > 0 && <p className="gear-bag-note" data-warn>{text.sellRare.replace('{count}', String(rare))}</p>}
        <button type="button" className="stage-enter gear-main" onClick={onSell}>{text.sellYes}</button>
        <button type="button" autoFocus onClick={() => onAsk(false)}>{text.sellBack}</button>
      </div>
    );
  }
  // `aria-disabled` chứ không `disabled`: nút tắt hẳn thì mất focus và phím B không đóng được bảng.
  return (
    <div className="gear-actions gear-sell-actions">
      <button type="button" className="stage-enter gear-main" aria-disabled={items.length === 0} onClick={() => items.length > 0 && onAsk(true)}>
        {text.sellButton.replace('{count}', count)}
      </button>
      <button type="button" onClick={onCancel}>{text.sellStop}</button>
    </div>
  );
}
