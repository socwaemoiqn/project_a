/**
 * @file Khung của trang dev `#/dev`: thanh đầu trang có ô tìm kiếm, cây file, danh sách tài liệu và phần nội dung.
 * Nạp từ src/main.tsx. Nội dung do `HomeView` hoặc `FileView` vẽ; lỗi tài liệu lấy từ check-docs.ts.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseChangelog } from '../schema/changelog';
import { checkDocs } from './check-docs';
import './dev.css';
import { FileView } from './FileView';
import { GUIDES } from './file-guides';
import { FIRST_GROUP, GroupList, HomeView, isSearching } from './HomeView';
import { CHANGELOG, HOME, linkTo, PLAN, readLocation } from './links';
import * as parser from './source-index';
import { DOCUMENTS, SOURCES } from './sources';
import { TUNING } from './tuning-index';
import { useScrollMemory } from './useScrollMemory';

/** Tên dễ hiểu của từng thư mục, cũng là thứ tự trong cây file. Thư mục chưa có tên thì hiện đường dẫn ở cuối. */
const FOLDER_NAMES: Readonly<Record<string, string>> = {
  'src/data': 'Số liệu và câu chữ',
  'src/schema': 'Kiểm tra số liệu',
  'src/engine/character': 'Nhân vật',
  'src/engine/entities': 'Quái, đạn và Linh Thạch',
  'src/engine/systems': 'Luật chơi',
  'src/engine/sandbox': 'Sân đấu và hiệu ứng',
  'src/engine/core': 'Nền của engine',
  'src/components': 'Giao diện game',
  'src/styles': 'Kiểu dáng',
  src: 'Khởi động',
  'src/dev': 'Trang dev',
  scripts: 'Lệnh hỗ trợ',
};

const folderRank = (folder: string): number => {
  const rank = Object.keys(FOLDER_NAMES).indexOf(folder);
  return rank < 0 ? Infinity : rank;
};

const folderOf = (file: string): string => file.slice(0, file.lastIndexOf('/'));

const FOLDERS = [...new Set(Object.keys(SOURCES).map(folderOf))].map((folder) => ({
  folder,
  files: Object.keys(SOURCES).filter((file) => folderOf(file) === folder),
})).sort((a, b) => (folderRank(a.folder) < folderRank(b.folder) ? -1 : 1));

/** Mục lục trước, rồi các phase theo thứ tự, rồi các tài liệu khác. */
const documentRank = (file: string): number => (file === PLAN ? 0 : file.includes('/phase-') ? 1 : 2);

const DOCUMENT_LIST = Object.entries(DOCUMENTS)
  .map(([file, text]) => ({
    file,
    title: /^# (.+)/m.exec(text)?.[1] ?? file,
    done: text.match(/^- \[x\]/gim)?.length ?? 0,
    total: text.match(/^- \[[ x]\]/gim)?.length ?? 0,
  }))
  .sort((a, b) => documentRank(a.file) - documentRank(b.file));

/** Trang dev `#/dev`: tra thông số, tìm trong toàn dự án, đọc kế hoạch và nhật ký. Có cả trên host. */
export function DevPage() {
  const [location, setLocation] = useState(readLocation);
  const [query, setQuery] = useState('');
  // Nằm ở đây để vẫn giữ nhóm đang lọc khi mở một file rồi quay lại.
  const [group, setGroup] = useState<string | null>(FIRST_GROUP);
  const page = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLElement>(null);
  const problems = useMemo(() => checkDocs({ sources: SOURCES, guides: GUIDES, tuning: TUNING, parser, changelog: { text: DOCUMENTS[CHANGELOG], parse: parseChangelog } }), []);
  const { file, line } = location;
  const isDocument = file !== null && DOCUMENTS[file] !== undefined;

  useEffect(() => {
    document.title = 'Trang dev';
    const updateLocation = (): void => setLocation(readLocation());
    const focusSearch = (event: KeyboardEvent): void => {
      if (event.key !== '/' || event.target === input.current) return;
      event.preventDefault();
      input.current?.select();
    };
    window.addEventListener('hashchange', updateLocation);
    window.addEventListener('keydown', focusSearch);
    return () => {
      window.removeEventListener('hashchange', updateLocation);
      window.removeEventListener('keydown', focusSearch);
    };
  }, []);

  useScrollMemory(location, page, main);

  const changeQuery = (value: string): void => {
    setQuery(value);
    // Kết quả luôn hiện ở trang đầu; nút Back đưa về file đang đọc.
    if (file && isSearching(value)) window.location.hash = HOME;
  };

  const selectGroup = (value: string | null): void => {
    setQuery('');
    setGroup(value);
    main.current?.scrollTo(0, 0);
  };

  return (
    <div className="dev-page" ref={page}>
      <header className="dev-header">
        <nav aria-label="Trang">
          <a href={HOME} aria-current={file && isDocument ? undefined : 'page'} onClick={() => setQuery('')}>Thông số</a>
          <a href={linkTo(PLAN)} aria-current={isDocument && file !== CHANGELOG ? 'page' : undefined}>Kế hoạch</a>
          <a href={linkTo(CHANGELOG)} aria-current={file === CHANGELOG ? 'page' : undefined}>Nhật ký</a>
        </nav>
        <input
          ref={input}
          type="search"
          aria-label="Tìm trong toàn dự án"
          placeholder="Tìm thông số, hằng số, file, kế hoạch (phím /)"
          value={query}
          onChange={(event) => changeQuery(event.target.value)}
        />
        <button type="button" className="dev-jump" onClick={() => list.current?.scrollIntoView()}>
          {isDocument ? 'Tài liệu' : 'File'} ↓
        </button>
        <a href="#/">Về game</a>
      </header>
      <div className="dev-side">
        {!file && (
          <nav className="dev-groups" aria-label="Nhóm thông số">
            <GroupList current={isSearching(query) ? undefined : group} onSelect={selectGroup} />
          </nav>
        )}
        <nav ref={list} className="dev-nav" aria-label={isDocument ? 'Danh sách tài liệu' : 'Danh sách file'}>
          <h2>{isDocument ? 'Tài liệu' : 'File trong dự án'}</h2>
          {isDocument ? <DocumentList current={file} /> : <FileTree current={file} />}
        </nav>
      </div>
      <main ref={main} className="dev-main">
        {problems.length > 0 && (
          <div className="dev-problems" role="alert">
            <strong>Tài liệu không khớp với code ({problems.length})</strong>
            <ul>{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
          </div>
        )}
        {file ? <FileView file={file} line={line} /> : <HomeView query={query} group={group} />}
      </main>
    </div>
  );
}

function FileTree({ current }: { current: string | null }) {
  const currentFolder = current && folderOf(current);
  return FOLDERS.map(({ folder, files }) => (
    <details key={folder} open={folder === currentFolder}>
      <summary title={folder}>{FOLDER_NAMES[folder] ?? folder} <small>{files.length}</small></summary>
      <ul>
        {files.map((file) => (
          <li key={file}>
            <a href={linkTo(file)} title={GUIDES[file]?.summary} aria-current={file === current ? 'page' : undefined}>
              {file.slice(folder.length + 1)}
            </a>
          </li>
        ))}
      </ul>
    </details>
  ));
}

function DocumentList({ current }: { current: string }) {
  return (
    <ul>
      {DOCUMENT_LIST.map(({ file, title, done, total }) => (
        <li key={file}>
          <a href={linkTo(file)} aria-current={file === current ? 'page' : undefined}>
            <span>{title}</span>
            {total > 0 && <small title={`Xong ${done} trên ${total} mục`}>{done}/{total}</small>}
          </a>
        </li>
      ))}
    </ul>
  );
}
