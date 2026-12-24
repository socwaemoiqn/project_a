/**
 * @file Trang Nhật ký của trang dev: mỗi phiên bản một thẻ, lọc được theo loại thay đổi.
 * CHANGELOG.md được đọc bằng changelog.ts. Hiện bên trong `FileView`.
 */
import { useMemo, useState } from 'react';
import { CHANGE_TAGS, parseChangelog, type ChangeTag } from './changelog';
import { CHANGELOG } from './links';
import { inline, Markdown } from './Markdown';

/** Màu của từng thẻ, xem `.dev-tag` trong dev.css. */
const TAG_CLASSES: Record<ChangeTag, string> = {
  'Tính năng': 'dev-tag-feature',
  'Sửa lỗi': 'dev-tag-fix',
  'Cân bằng': 'dev-tag-balance',
  Save: 'dev-tag-save',
  'Giao diện': 'dev-tag-ui',
  'Công cụ dev': 'dev-tag-dev',
  'Tài liệu': 'dev-tag-docs',
};

/** `2026-12-24` thành `24/12/2026`; cắt chuỗi nên không bị đổi múi giờ. */
const formatDate = (date: string): string => date.split('-').reverse().join('/');

/** Nhật ký thay đổi: mỗi phiên bản một thẻ, lọc được theo loại thay đổi. */
export function ChangelogView({ text, line }: { text: string; line: number }) {
  const [only, setOnly] = useState<ChangeTag | null>(null);
  const { releases } = useMemo(() => parseChangelog(text), [text]);
  const shown = releases
    .map((release) => ({ ...release, changes: release.changes.filter((change) => !only || change.tag === only) }))
    .filter((release) => release.changes.length > 0);

  return (
    <>
      {/* Tiêu đề và phần mở đầu của file, để kết quả tìm kiếm trỏ vào đó vẫn thấy. */}
      <Markdown file={CHANGELOG} text={text.slice(0, text.indexOf('\n## '))} line={line} />
      <p className="dev-lead">
        Phiên bản hiện tại: <strong>v{releases[0]?.version}</strong>.
      </p>
      <div className="dev-filters" role="group" aria-label="Lọc theo loại thay đổi">
        <button type="button" aria-pressed={only === null} onClick={() => setOnly(null)}>Tất cả</button>
        {CHANGE_TAGS.map((tag) => (
          <button key={tag} type="button" className={TAG_CLASSES[tag]} aria-pressed={only === tag} onClick={() => setOnly(only === tag ? null : tag)}>
            {tag}
          </button>
        ))}
      </div>
      {shown.map((release) => (
        <article key={release.version} className="dev-card dev-release" aria-current={release.line === line || undefined}>
          <header>
            <h2>v{release.version}</h2>
            {release.version === releases[0].version && <span className="dev-now">hiện tại</span>}
            <time dateTime={`${release.date}T${release.time}+07:00`}>{formatDate(release.date)} {release.time}</time>
            <h3>{release.title}</h3>
          </header>
          <ul>
            {release.changes.map((change) => (
              <li key={change.line} aria-current={change.line === line || undefined}>
                <span className={`dev-tag ${TAG_CLASSES[change.tag]}`}>{change.tag}</span>
                <span>{inline(change.text, CHANGELOG)}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
      {shown.length === 0 && <p>Chưa có thay đổi nào thuộc loại này.</p>}
    </>
  );
}
