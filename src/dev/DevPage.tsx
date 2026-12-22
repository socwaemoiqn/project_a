import { useEffect, useMemo, useRef, useState } from 'react';
import { checkDocs } from './check-docs';
import './dev.css';
import { GUIDES } from './file-guides';
import * as parser from './source-index';
import { SOURCES } from './sources';
import { TUNING, type TuningEntry } from './tuning-index';

const FILES = Object.keys(SOURCES);
const COLOR = /^(?:0x|'?#)([0-9a-f]{6})'?$/i;

/** Bỏ dấu tiếng Việt để gõ "mau" vẫn tìm thấy "máu". */
const normalize = (text: string): string =>
  text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd');

/** Khớp đúng chuỗi đã gõ, hoặc khớp không dấu ở đầu một từ (để "rung" không ra "trúng"). */
const matches = (text: string, query: string): boolean =>
  text.toLowerCase().includes(query.toLowerCase()) || ` ${normalize(text)}`.includes(` ${normalize(query)}`);

const linkTo = (file: string, line?: number): string => `#/dev/${file}${line ? `:${line}` : ''}`;

interface Location {
  file: string | null;
  line: number;
}

function readLocation(): Location {
  const match = /^#\/dev\/(.+?)(?::(\d+))?$/.exec(decodeURI(window.location.hash));
  return { file: match?.[1] ?? null, line: Number(match?.[2] ?? 0) };
}

/** Trang dev `#/dev`: tra xem muốn chỉnh gì thì sửa ở file nào, dòng nào. Chỉ có trong dev server. */
export function DevPage() {
  const [location, setLocation] = useState(readLocation);
  const [query, setQuery] = useState('');
  const main = useRef<HTMLElement>(null);
  const problems = useMemo(() => checkDocs({ sources: SOURCES, guides: GUIDES, tuning: TUNING, parser }), []);

  useEffect(() => {
    document.title = 'Trang dev';
    const update = (): void => setLocation(readLocation());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    if (location.line) return;
    main.current?.scrollTo(0, 0);
    // Ở màn hình hẹp, cả trang cuộn chứ không phải riêng phần nội dung.
    main.current?.scrollIntoView();
  }, [location]);

  return (
    <div className="dev-page">
      <nav className="dev-nav" aria-label="Danh sách file">
        <a className="dev-home" href="#/dev" aria-current={location.file ? undefined : 'page'}>
          Tra thông số
        </a>
        <FileList current={location.file} />
        <a href="#/">Về game</a>
      </nav>
      <main ref={main} className="dev-main">
        {problems.length > 0 && (
          <div className="dev-problems" role="alert">
            <strong>Tài liệu không khớp với code ({problems.length})</strong>
            <ul>{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
          </div>
        )}
        {location.file ? (
          <FileView file={location.file} line={location.line} />
        ) : (
          <TuningView query={query} onQueryChange={setQuery} />
        )}
      </main>
    </div>
  );
}

function FileList({ current }: { current: string | null }) {
  const folders = useMemo(() => {
    const result = new Map<string, string[]>();
    for (const file of FILES) {
      const folder = file.slice(0, file.lastIndexOf('/'));
      result.set(folder, [...(result.get(folder) ?? []), file]);
    }
    return [...result];
  }, []);

  return folders.map(([folder, files]) => (
    <section key={folder}>
      <h2>{folder}</h2>
      <ul>
        {files.map((file) => (
          <li key={file}>
            <a href={linkTo(file)} aria-current={file === current ? 'page' : undefined}>
              {file.slice(folder.length + 1)}
            </a>
          </li>
        ))}
      </ul>
    </section>
  ));
}

interface TuningViewProps {
  query: string;
  onQueryChange: (query: string) => void;
}

function TuningView({ query, onQueryChange }: TuningViewProps) {
  const entries = TUNING.filter(({ group, goal, file, symbols, note }) =>
    matches([group, goal, file, note, ...symbols].join(' '), query.trim()),
  );
  const groups = [...new Set(entries.map((entry) => entry.group))];

  return (
    <>
      <h1>Muốn chỉnh gì?</h1>
      <input
        type="search"
        className="dev-search"
        aria-label="Tìm thông số"
        placeholder="Ví dụ: máu, tầm đánh, rung"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {groups.map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          {entries.filter((entry) => entry.group === group).map((entry) => <TuningRow key={entry.goal} entry={entry} />)}
        </section>
      ))}
      {entries.length === 0 && <p>Không có mục nào khớp. Thử từ khác, hoặc mở file ở danh sách bên cạnh.</p>}
    </>
  );
}

function TuningRow({ entry }: { entry: TuningEntry }) {
  return (
    <div className="dev-row">
      <div>
        <h3>{entry.goal}</h3>
        {entry.note && <p>{entry.note}</p>}
      </div>
      <ul>
        {entry.symbols.map((symbol) => {
          const info = parser.findSymbol(SOURCES[entry.file] ?? '', symbol);
          return (
            <li key={symbol}>
              <a href={linkTo(entry.file, info?.line)}>{symbol}</a>
              {info?.value && <Value text={info.value} />}
              {info?.doc && <p>{info.doc}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Value({ text }: { text: string }) {
  const color = COLOR.exec(text)?.[1];
  return (
    <code>
      {color && <span className="dev-swatch" style={{ background: `#${color}` }} />}
      {text}
    </code>
  );
}

function FileView({ file, line }: { file: string; line: number }) {
  const source = SOURCES[file];
  const target = useRef<HTMLLIElement>(null);

  useEffect(() => {
    target.current?.scrollIntoView({ block: 'center' });
  }, [file, line]);

  if (source === undefined) return <p>Không có file {file}. Có thể nó đã được đổi tên hoặc xoá.</p>;

  const guide = GUIDES[file];
  const declarations = parser.listDeclarations(source);
  return (
    <>
      <h1>{file}</h1>
      <p>{guide?.summary ?? 'File này chưa có mô tả.'}</p>
      <OpenInEditor file={file} line={line} />
      {guide?.tweaks && (
        <section>
          <h2>Muốn chỉnh gì</h2>
          <ul>{guide.tweaks.map((tweak) => <li key={tweak}>{tweak}</li>)}</ul>
        </section>
      )}
      {guide?.related && (
        <section>
          <h2>Thường sửa kèm</h2>
          <ul>{guide.related.map((related) => <li key={related}><a href={linkTo(related)}>{related}</a></li>)}</ul>
        </section>
      )}
      {declarations.length > 0 && (
        <section>
          <h2>Khai báo trong file</h2>
          <div className="dev-table">
            <table>
              <thead>
                <tr><th>Dòng</th><th>Tên</th><th>Giá trị</th><th>Ý nghĩa</th></tr>
              </thead>
              <tbody>
                {declarations.map((item) => (
                  <tr key={`${item.kind} ${item.name}`}>
                    <td>{item.line}</td>
                    <td><a href={linkTo(file, item.line)}>{item.name}</a></td>
                    <td>{item.value && <Value text={item.value} />}</td>
                    <td>{item.doc}</td>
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
          {source.trimEnd().split('\n').map((text, index) => (
            <li key={index} ref={index + 1 === line ? target : undefined} aria-current={index + 1 === line || undefined}>
              {text || ' '}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function OpenInEditor({ file, line }: { file: string; line: number }) {
  // Vite dev server có sẵn địa chỉ này; nó mở file trong editor đang chạy trên máy.
  const open = (): void => {
    void fetch(`/__open-in-editor?file=${encodeURIComponent(`${file}:${line || 1}`)}`);
  };
  return <button type="button" onClick={open}>Mở trong editor{line > 0 && ` ở dòng ${line}`}</button>;
}
