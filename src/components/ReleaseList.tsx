/**
 * @file Danh sách phiên bản của nhật ký thay đổi: số version, ngày giờ, tiêu đề và từng thay đổi kèm thẻ màu.
 * Dùng chung cho hộp thoại "Có gì mới" (`ChangelogDialog`) và trang dev (`ChangelogView`). Kiểu gốc ở `.release` trong global.css.
 */
import type { ReactNode } from 'react';
import type { ChangeTag, Release } from '../schema/changelog';

/** Màu của từng thẻ, xem `.tag-*` trong global.css. */
export const TAG_CLASSES: Record<ChangeTag, string> = {
  'Tính năng': 'tag-feature',
  'Sửa lỗi': 'tag-fix',
  'Cân bằng': 'tag-balance',
  Save: 'tag-save',
  'Giao diện': 'tag-ui',
  'Công cụ dev': 'tag-dev',
  'Tài liệu': 'tag-docs',
};

/** `2026-12-24` thành `24/12/2026`; cắt chuỗi nên không bị đổi múi giờ. */
const formatDate = (date: string): string => date.split('-').reverse().join('/');

interface ReleaseListProps {
  releases: readonly Release[];
  /** Phiên bản được gắn nhãn `currentLabel`. */
  current: string | undefined;
  currentLabel: string;
  tagLabel: (tag: ChangeTag) => string;
  renderText: (text: string) => ReactNode;
  /** Class thêm cho khung của mỗi phiên bản. */
  cardClass?: string;
  /** Dòng trong CHANGELOG.md cần làm nổi, đếm từ 1. */
  line?: number;
}

/** Mỗi phiên bản một khối, theo đúng thứ tự được đưa vào. */
export function ReleaseList({ releases, current, currentLabel, tagLabel, renderText, cardClass = '', line }: ReleaseListProps) {
  return releases.map((release) => (
    <article key={release.version} className={`release ${cardClass}`} aria-current={release.line === line || undefined}>
      <header>
        <h2>v{release.version}</h2>
        {release.version === current && <span className="release-now">{currentLabel}</span>}
        <time dateTime={`${release.date}T${release.time}+07:00`}>{formatDate(release.date)} {release.time}</time>
        <h3>{release.title}</h3>
      </header>
      <ul>
        {release.changes.map((change) => (
          <li key={change.line} aria-current={change.line === line || undefined}>
            <span className={`change-tag ${TAG_CLASSES[change.tag]}`}>{tagLabel(change.tag)}</span>
            <span>{renderText(change.text)}</span>
          </li>
        ))}
      </ul>
    </article>
  ));
}
