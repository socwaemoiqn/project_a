/**
 * @file Trang Nhật ký của trang dev: mỗi phiên bản một thẻ, lọc được theo loại thay đổi.
 * CHANGELOG.md được đọc bằng src/schema/changelog.ts, danh sách vẽ bằng `ReleaseList` dùng chung với game. Hiện bên trong `FileView`.
 */
import { useMemo, useState } from 'react';
import { ReleaseList, TAG_CLASSES } from '../components/ReleaseList';
import { CHANGE_TAGS, parseChangelog, type ChangeTag } from '../schema/changelog';
import { CHANGELOG } from './links';
import { inline, Markdown } from './Markdown';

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
      <ReleaseList
        releases={shown}
        current={releases[0]?.version}
        currentLabel="hiện tại"
        tagLabel={(tag) => tag}
        renderText={(change) => inline(change, CHANGELOG)}
        cardClass="dev-card"
        line={line}
      />
      {shown.length === 0 && <p>Chưa có thay đổi nào thuộc loại này.</p>}
    </>
  );
}
