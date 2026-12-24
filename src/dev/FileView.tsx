/**
 * @file Xem một file trong trang dev: mô tả, bảng khai báo và mã nguồn; tài liệu Markdown và nhật ký thì hiện dạng đọc.
 * Mô tả lấy từ file-guides.ts, mã nguồn từ sources.ts, khai báo từ source-index.ts.
 */
import { useMemo, useState } from 'react';
import { ChangelogView } from './ChangelogView';
import { GUIDES } from './file-guides';
import { highlight } from './highlight';
import { CHANGELOG, linkTo } from './links';
import { inline, Markdown } from './Markdown';
import * as parser from './source-index';
import { DOCUMENTS, SOURCES } from './sources';
import { Value } from './Value';

/** Nhiều khoá hơn mức này thì danh sách khoá được gập lại. */
const OPEN_KEYS = 12;

interface FileViewProps {
  file: string;
  line: number;
}

/** Một file code, một tài liệu Markdown hoặc nhật ký thay đổi. */
export function FileView({ file, line }: FileViewProps) {
  const document = DOCUMENTS[file];

  if (document === undefined && SOURCES[file] === undefined) {
    return <p>Không có file {file}. Có thể nó đã được đổi tên hoặc xoá.</p>;
  }
  return (
    <>
      <FileBar file={file} line={line} />
      <div>
        {document === undefined ? (
          <SourceFile file={file} line={line} />
        ) : file === CHANGELOG ? (
          <ChangelogView text={document} line={line} />
        ) : (
          <Markdown file={file} text={document} line={line} />
        )}
      </div>
    </>
  );
}

function FileBar({ file, line }: FileViewProps) {
  const path = line ? `${file}:${line}` : file;
  // Vite dev server có sẵn địa chỉ này; nó mở file trong editor đang chạy trên máy.
  const open = (): void => {
    void fetch(`/__open-in-editor?file=${encodeURIComponent(`${file}:${line || 1}`)}`);
  };
  return (
    <div className="dev-bar">
      <strong>{path}</strong>
      <CopyButton key={path} text={path} />
      {/* Chỉ dev server trên máy mới mở được editor; trên host thì ẩn. */}
      {import.meta.env.DEV && <button type="button" onClick={open}>Mở trong editor</button>}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState('Chép đường dẫn');
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setLabel('Đã chép');
    } catch {
      // Trình duyệt chỉ cho chép trên localhost hoặc https.
      setLabel('Không chép được');
    }
  };
  return <button type="button" onClick={() => void copy()}>{label}</button>;
}

function SourceFile({ file, line }: FileViewProps) {
  const source = SOURCES[file];
  const guide = GUIDES[file];
  const declarations = useMemo(() => parser.listDeclarations(source), [source]);
  const lines = useMemo(() => highlight(source.trimEnd()), [source]);
  return (
    <>
      <p className="dev-lead">{guide?.summary ?? 'File này chưa có mô tả.'}</p>
      {guide?.tweaks && (
        <section className="dev-card">
          <h2>Muốn chỉnh gì</h2>
          <ul>{guide.tweaks.map((tweak) => <li key={tweak}>{tweak}</li>)}</ul>
        </section>
      )}
      {guide?.related && (
        <section>
          <h2>Thường sửa kèm</h2>
          <ul className="dev-links">{guide.related.map((related) => <li key={related}><a href={linkTo(related)}>{related}</a></li>)}</ul>
        </section>
      )}
      {declarations.length > 0 && (
        <section>
          <h2>Khai báo trong file</h2>
          <div className="dev-table dev-card">
            <table>
              <thead>
                <tr><th>Dòng</th><th>Tên</th><th>Giá trị</th><th>Ý nghĩa</th></tr>
              </thead>
              <tbody>
                {declarations.map((item) => (
                  <tr key={`${item.kind} ${item.name}`}>
                    <td>{item.line}</td>
                    <td><a href={linkTo(file, item.line)}>{item.name}</a></td>
                    <td>{item.value === '{ … }' ? <Keys file={file} keys={item.keys} /> : item.value && <Value text={item.value} />}</td>
                    <td>{inline(item.doc, file)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section>
        <h2>Mã nguồn</h2>
        <ol className="dev-source">
          {lines.map((text, index) => (
            <li key={index} aria-current={index + 1 === line || undefined}>{text.length > 0 ? text : ' '}</li>
          ))}
        </ol>
      </section>
    </>
  );
}

/** Các mục bên trong một object, để nhảy thẳng tới một loại quái hay một nhân vật. */
function Keys({ file, keys }: { file: string; keys: readonly parser.NamedSymbol[] }) {
  if (keys.length === 0) return <code>{'{ … }'}</code>;
  return (
    <details className="dev-keys" open={keys.length <= OPEN_KEYS}>
      <summary>{keys.length} mục</summary>
      {keys.map((key) => <a key={key.name} href={linkTo(file, key.line)}>{key.name}</a>)}
    </details>
  );
}
