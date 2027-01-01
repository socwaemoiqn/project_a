/**
 * @file Thẻ ở trang Trận này của bảng Tab: hình, tên và mọi thông số ở cấp đang có (số gốc → số sau buff), hiện sẵn không cần bấm, không kèm mô tả.
 * Rê chuột vào huy hiệu hệ hoặc focus vào thẻ thì hiện thêm hiệu ứng của hệ (cháy, độc, khắc chế). Số lấy từ `skillNumbers`; dáng ở `.stats-card` trong global.css.
 */
import type { ReactNode } from 'react';
import type { Strings } from '../data/locale';
import type { SkillId, SpecialSkillId } from '../data/skills';
import { ELEMENT_OF } from '../data/elements';
import { ElementBadge, ElementCounters, ElementEffect, ElementReaction, ElementResist } from './ElementBadge';
import { Highlighted } from './SkillInspector';
import type { SkillNumber } from './skillNumbers';

interface CardProps {
  /** Mã của thẻ, dạng `loại:mã`. */
  pick: string;
  icon: ReactNode;
  name: string;
  tag?: ReactNode;
  kind?: 'ultimate' | 'pact' | 'boon';
  isDim?: boolean;
  /** Nguồn sát thương, để hiện huy hiệu hệ và hiệu ứng khi rê chuột. */
  source?: SpecialSkillId | SkillId;
  numbers?: readonly SkillNumber[];
  strings: Strings;
  children?: ReactNode;
}

export function Card({ pick, icon, name, tag, kind, isDim, source, numbers, strings, children }: CardProps) {
  const hasElement = source !== undefined && ELEMENT_OF[source] !== undefined;
  return (
    <article className="stats-card" data-pick={pick} data-kind={kind} data-locked={isDim || undefined} tabIndex={hasElement ? 0 : undefined}>
      <header>
        {icon}
        <div>
          <h3>{name}</h3>
          {tag && <small>{tag}</small>}
        </div>
        {source && <ElementBadge source={source} strings={strings} />}
      </header>
      {numbers && (
        <dl className="stats-numbers">
          {numbers.map(({ label, base, now }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{now ? <><i>{base} → </i><b>{now}</b></> : <b>{base}</b>}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
      {hasElement && (
        <div className="stats-more">
          <ElementEffect source={source} strings={strings} render={(text) => <Highlighted text={text} />} />
          <ElementReaction source={source} strings={strings} />
          <ElementResist source={source} strings={strings} />
          <ElementCounters source={source} strings={strings} />
        </div>
      )}
    </article>
  );
}
