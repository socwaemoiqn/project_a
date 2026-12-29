/**
 * @file Danh sách mốc tu luyện đổi cách chơi: tầng, tên và (khi `isDetailed`) câu giải thích.
 * Dùng ở trang Tu luyện (`CultivationPanel`) và bảng báo mở mốc (`PerkNotice`). Kiểu `.perk-list` trong global.css.
 */
import { CULTIVATION } from '../data/cultivation';
import type { Strings } from '../data/locale';

interface PerkListProps {
  strings: Strings;
  perks?: readonly (typeof CULTIVATION.perks)[number][];
  /** Tầng đang ở, để đánh dấu mốc đã mở. Bỏ trống là mọi mốc trong danh sách đều đã mở. */
  layer?: number;
  isDetailed?: boolean;
}

export function PerkList({ strings, perks = CULTIVATION.perks, layer = Infinity, isDetailed = false }: PerkListProps) {
  const text = strings.perks;
  return (
    <ul className="perk-list">
      {perks.map((perk) => (
        <li key={perk.id} data-reached={layer >= perk.layer || undefined}>
          <i aria-hidden="true">{layer >= perk.layer ? '✓' : '◇'}</i>
          <small>{text.layer.replace('{layer}', String(perk.layer))}</small>
          <b>{text.names[perk.id]}</b>
          {isDetailed && <span>{text.texts[perk.id]}</span>}
        </li>
      ))}
    </ul>
  );
}
