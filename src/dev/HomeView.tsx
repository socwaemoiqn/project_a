/**
 * @file Trang đầu của trang dev: bảng tra thông số theo nhóm, và kết quả tìm trong toàn dự án.
 * Danh sách thông số ở tuning-index.ts, giá trị đọc trực tiếp từ code qua source-index.ts. Nằm trong `DevPage`.
 */
import type { ReactNode } from 'react';
import { GUIDES } from './file-guides';
import { linkTo, search, searchable } from './links';
import { inline } from './Markdown';
import { displayName } from './names';
import * as parser from './source-index';
import { DOCUMENTS, SOURCES } from './sources';
import { TUNING, type TuningEntry } from './tuning-index';
import { Value } from './Value';

/** Số kết quả tối đa của mỗi loại, trừ thông số. */
const RESULT_LIMIT = 30;

interface Hit {
  file: string;
  line: number;
  name: string;
  value: string;
  doc: string;
}

/** Thông số kèm dòng và giá trị đọc từ code. Chỉ đọc một lần khi mở trang. */
const ROWS = TUNING.map((entry) => ({
  entry,
  symbols: entry.symbols.map((symbol) => ({ symbol, info: parser.findSymbol(SOURCES[entry.file] ?? '', symbol) })),
}));
type Row = (typeof ROWS)[number];

/** Giá trị dài hơn mức này thì chiếm cả dòng thay vì nằm trong một ô nhỏ. */
const TILE_VALUE_LENGTH = 24;

const GROUPS = [...new Set(TUNING.map((entry) => entry.group))];

const ROW_INDEX = ROWS.map((row) => {
  const { group, goal, file, symbols, note } = row.entry;
  return searchable(row, [group, goal, file, note, ...symbols].join(' '));
});
const FILE_INDEX = Object.keys(SOURCES).map((file) => searchable(file, `${file} ${GUIDES[file]?.summary ?? ''}`));
const SYMBOL_INDEX = Object.entries(SOURCES).flatMap(([file, source]) =>
  parser.listDeclarations(source).flatMap((item) =>
    [item, ...item.keys.map((key) => ({ ...key, name: `${item.name}.${key.name}` }))].map(({ name, line, value, doc }) =>
      searchable<Hit>({ file, line, name, value, doc }, `${name} ${value} ${doc}`),
    ),
  ),
);
const DOCUMENT_INDEX = Object.entries(DOCUMENTS).flatMap(([file, text]) =>
  text.split('\n').flatMap((row, index) => (row.trim() ? [searchable({ file, line: index + 1, text: row }, row)] : [])),
);

/** Nhóm hiện sẵn khi mở trang. */
export const FIRST_GROUP: string = GROUPS[0];

interface GroupListProps {
  /** Nhóm đang xem. `null` là tất cả, `undefined` là không nhóm nào vì đang xem kết quả tìm kiếm. */
  current: string | null | undefined;
  onSelect: (group: string | null) => void;
}

/** Danh sách nhóm thông số ở cột bên trái. */
export function GroupList({ current, onSelect }: GroupListProps) {
  return [...GROUPS, null].map((group) => (
    <button key={group} type="button" aria-pressed={group === current} onClick={() => onSelect(group)}>
      <span>{group ?? 'Tất cả'}</span>
      <small>{group ? TUNING.filter((entry) => entry.group === group).length : TUNING.length}</small>
    </button>
  ));
}

interface HomeViewProps {
  query: string;
  group: string | null;
}

/** Một ký tự khớp gần như cả dự án và làm trang khựng, nên chỉ tìm từ chừng này ký tự. */
const MIN_QUERY_LENGTH = 2;

export const isSearching = (query: string): boolean => query.trim().length >= MIN_QUERY_LENGTH;

/** Trang đầu: tra thông số theo nhóm, hoặc kết quả tìm trong toàn dự án khi ô tìm kiếm đủ chữ. */
export function HomeView({ query, group }: HomeViewProps) {
  if (isSearching(query)) return <Results query={query} />;
  return (
    <>
      <h1>Muốn chỉnh gì?</h1>
      <p className="dev-lead">Chọn một nhóm, rồi bấm vào con số để mở đúng dòng cần sửa.</p>
      <TuningGroups rows={group ? ROWS.filter((row) => row.entry.group === group) : ROWS} />
    </>
  );
}

function Results({ query }: { query: string }) {
  const rows = search(ROW_INDEX, query);
  const symbols = search(SYMBOL_INDEX, query);
  const files = search(FILE_INDEX, query);
  const passages = search(DOCUMENT_INDEX, query);
  return (
    <>
      <h1>Kết quả cho “{query.trim()}”</h1>
      {rows.length + symbols.length + files.length + passages.length === 0 && <p>Không có gì khớp. Thử ít từ hơn, hoặc từ khác.</p>}
      <TuningGroups rows={rows} />
      <ResultList title="Hằng số và hàm" items={symbols}>
        {(hit) => (
          <>
            <a href={linkTo(hit.file, hit.line)}>{hit.name}</a> {hit.value && <Value text={hit.value} />}
            <small>{hit.file}:{hit.line}</small>
            {hit.doc && <p>{inline(hit.doc, hit.file)}</p>}
          </>
        )}
      </ResultList>
      <ResultList title="File" items={files}>
        {(file) => (
          <>
            <a href={linkTo(file)}>{file}</a>
            <p>{GUIDES[file]?.summary}</p>
          </>
        )}
      </ResultList>
      <ResultList title="Kế hoạch và nhật ký" items={passages}>
        {(passage) => (
          <>
            <a href={linkTo(passage.file, passage.line)}>{passage.text.replace(/^[-#>|\s]+(?:\[[ x]\] )?|\*\*|`/gi, '')}</a>
            <small>{passage.file}:{passage.line}</small>
          </>
        )}
      </ResultList>
    </>
  );
}

function ResultList<T>({ title, items, children }: { title: string; items: readonly T[]; children: (item: T) => ReactNode }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2>{title} ({items.length})</h2>
      <ul className="dev-results dev-card">
        {items.slice(0, RESULT_LIMIT).map((item, index) => <li key={index}>{children(item)}</li>)}
      </ul>
      {items.length > RESULT_LIMIT && <p>Còn {items.length - RESULT_LIMIT} kết quả nữa. Gõ thêm từ để thu hẹp.</p>}
    </section>
  );
}

function TuningGroups({ rows }: { rows: readonly Row[] }) {
  return GROUPS.map((group) => {
    const members = rows.filter((row) => row.entry.group === group);
    return members.length > 0 && (
      <section key={group}>
        <h2>{group}</h2>
        {members.map((row) => <TuningRow key={row.entry.goal} row={row} />)}
      </section>
    );
  });
}

function TuningRow({ row: { entry, symbols } }: { row: Row }) {
  const { pattern, labels } = shorten(entry);
  return (
    <article className="dev-card">
      <h3>{entry.goal}</h3>
      {entry.note && <p>{entry.note}</p>}
      <ul className="dev-tiles">
        {symbols.map(({ symbol, info }, index) => (
          <li key={symbol} className={info?.doc || (info?.value.length ?? 0) > TILE_VALUE_LENGTH ? 'dev-wide' : undefined}>
            <a href={linkTo(entry.file, info?.line)} title={`${symbol}, dòng ${info?.line ?? '?'}`}>
              <span>{displayName(labels[index])}</span>
              {info?.value && <Value text={info.value} />}
            </a>
            {info?.doc && <p>{inline(info.doc, entry.file)}</p>}
          </li>
        ))}
      </ul>
      <p className="dev-origin">
        <a href={linkTo(entry.file)}>{entry.file}</a>
        {pattern && <code>{pattern}</code>}
      </p>
    </article>
  );
}

/**
 * Rút phần giống nhau ở đầu và cuối của các ký hiệu, để `CHARACTER_PRESETS.phamNhan.maxHp` chỉ còn
 * `phamNhan` bên cạnh mẫu `CHARACTER_PRESETS.*.maxHp`.
 */
function shorten({ symbols }: TuningEntry): { pattern: string; labels: readonly string[] } {
  const paths = symbols.map((symbol) => symbol.split('.'));
  const shortest = Math.min(...paths.map((path) => path.length));
  let head = 0;
  while (head < shortest - 1 && paths.every((path) => path[head] === paths[0][head])) head++;
  let tail = 0;
  while (tail < shortest - 1 - head && paths.every((path) => path.at(-1 - tail) === paths[0].at(-1 - tail))) tail++;
  if (symbols.length < 2 || head + tail === 0) return { pattern: '', labels: symbols };
  return {
    pattern: [...paths[0].slice(0, head), '*', ...paths[0].slice(paths[0].length - tail)].join('.'),
    labels: paths.map((path) => path.slice(head, path.length - tail).join('.')),
  };
}
