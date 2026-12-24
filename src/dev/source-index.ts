/**
 * @file Đọc mã nguồn dạng chuỗi để tìm số dòng, giá trị và JSDoc của một ký hiệu.
 * Dùng chung cho trang dev và scripts/check-dev-docs.mjs, nên file này không được import gì lúc chạy.
 */

export interface SymbolInfo {
  /** Dòng khai báo, đếm từ 1. */
  line: number;
  /** Giá trị rút gọn trên một dòng. Rỗng nếu không phải giá trị đơn giản. */
  value: string;
  /** Nội dung JSDoc ngay phía trên. */
  doc: string;
}

export interface NamedSymbol extends SymbolInfo {
  name: string;
}

export interface Declaration extends NamedSymbol {
  kind: string;
  /** Các khoá cấp ngoài cùng nếu đây là một object literal, ví dụ từng loại quái trong `ENEMIES`. */
  keys: NamedSymbol[];
}

interface ObjectEntry {
  key: string;
  start: number;
  valueStart: number;
}

const DECLARATION = /^(?:export )?(const|class|interface|type|function) ([A-Za-z_$][\w$]*)/gm;
const MAX_VALUE_LENGTH = 90;

/** File JSON là một object duy nhất, không có khai báo nào. */
const isJson = (source: string): boolean => source.startsWith('{');

/** Mọi khai báo cấp cao nhất của một file, theo thứ tự xuất hiện. Với JSON là các key ngoài cùng. */
export function listDeclarations(source: string): Declaration[] {
  if (isJson(source)) {
    return [...objectEntries(source, 0)].map(({ key, start, valueStart }) => ({
      name: key, kind: 'json', keys: listKeys(source, valueStart), ...describe(source, start, valueStart),
    }));
  }
  return [...source.matchAll(DECLARATION)].map((match) => {
    const [, kind, name] = match;
    const valueStart = kind === 'const' ? constValueStart(source, match.index) : -1;
    return { name, kind, keys: listKeys(source, valueStart), ...describe(source, match.index, valueStart) };
  });
}

const listKeys = (source: string, open: number): NamedSymbol[] =>
  [...objectEntries(source, open)].map(({ key, start, valueStart }) => ({ name: key, ...describe(source, start, valueStart) }));

/**
 * Tìm ký hiệu theo đường dẫn: `HIT_STOP_SCALE`, `TRAINING_DUMMY.slash.damage`, `AudioSFX.play`
 * (thành viên của class hoặc interface), `--accent` (biến CSS), hoặc `skills.ngu_kiem` (key trong JSON).
 */
export function findSymbol(source: string, path: string): SymbolInfo | null {
  if (path.startsWith('--')) {
    const match = new RegExp(`^[ \\t]*${path}:`, 'm').exec(source);
    return match && describe(source, match.index + match[0].indexOf('--'), match.index + match[0].length);
  }

  if (isJson(source)) return findKey(source, path.split('.'), 0, 0);

  const [name, ...keys] = path.split('.');
  const declaration = [...source.matchAll(DECLARATION)].find((match) => match[2] === name);
  if (!declaration) return null;
  if (declaration[1] !== 'const') return keys.length > 1 ? null : findMember(source, declaration.index, keys[0]);

  return findKey(source, keys, declaration.index, constValueStart(source, declaration.index));
}

/** Đi theo từng key vào trong object bắt đầu tại `valueStart`. */
function findKey(source: string, keys: readonly string[], start: number, valueStart: number): SymbolInfo | null {
  for (const key of keys) {
    const entry = [...objectEntries(source, valueStart)].find((item) => item.key === key);
    if (!entry) return null;
    ({ start, valueStart } = entry);
  }
  return describe(source, start, valueStart);
}

function findMember(source: string, start: number, member: string | undefined): SymbolInfo | null {
  if (!member) return describe(source, start, -1);
  const end = source.indexOf('\n}', start);
  const body = source.slice(start, end);
  const pattern = new RegExp(`^  (?:(?:private|protected|public|readonly|static|async|get|set) )*${member}\\b`, 'm');
  const match = pattern.exec(body);
  return match && describe(source, start + match.index + 2, -1);
}

function constValueStart(source: string, start: number): number {
  // `(?!>)` để không nhầm với mũi tên trong kiểu hàm.
  const match = /=(?!>)\s*/g;
  match.lastIndex = start;
  return match.exec(source) ? match.lastIndex : -1;
}

/** Các cặp `key: value` ở cấp ngoài cùng của object literal bắt đầu tại `open`. Rỗng nếu ở đó không phải object. */
function* objectEntries(source: string, open: number): Generator<ObjectEntry> {
  if (source[open] !== '{') return;
  // Key trong JSON có dấu nháy kép.
  const property = /"?([\w$]+)"?\s*:\s*/y;
  let isKeyExpected = true;
  let i = open + 1;
  while (i < source.length) {
    property.lastIndex = i;
    const match = isKeyExpected ? property.exec(source) : null;
    if (match) {
      const valueStart = property.lastIndex;
      yield { key: match[1], start: i, valueStart };
      i = valueStart;
      isKeyExpected = false;
      continue;
    }
    const next = skipToken(source, i);
    if (next > i) {
      i = next;
      continue;
    }
    if (source[i] === '}') return;
    if (source[i] === ',') isKeyExpected = true;
    i = '{[('.includes(source[i]) ? skipBrackets(source, i) : i + 1;
  }
}

/** Bỏ qua chuỗi hoặc comment bắt đầu tại `i`. Trả về `i` nếu ở đó là thứ khác. */
function skipToken(source: string, i: number): number {
  const token = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\/\/[^\n]*|\/\*[\s\S]*?\*\//y;
  token.lastIndex = i;
  return token.exec(source) ? token.lastIndex : i;
}

/** Trả về vị trí ngay sau dấu đóng tương ứng với dấu mở tại `open`. */
function skipBrackets(source: string, open: number): number {
  let depth = 0;
  let i = open;
  while (i < source.length) {
    const next = skipToken(source, i);
    if (next > i) {
      i = next;
      continue;
    }
    if ('{[('.includes(source[i])) depth++;
    if ('}])'.includes(source[i])) depth--;
    i++;
    if (depth === 0) return i;
  }
  return i;
}

function describe(source: string, start: number, valueStart: number): SymbolInfo {
  return {
    line: source.slice(0, start).split('\n').length,
    value: valueStart < 0 ? '' : readValue(source, valueStart),
    doc: readDoc(source, start),
  };
}

function readValue(source: string, start: number): string {
  let i = start;
  while (i < source.length && !',;}'.includes(source[i])) {
    const next = skipToken(source, i);
    if (next > i) i = next;
    else i = '{[('.includes(source[i]) ? skipBrackets(source, i) : i + 1;
  }
  const text = source
    .slice(start, i)
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ as const$/, '')
    .trim();
  if (text.length <= MAX_VALUE_LENGTH) return text;
  return text.startsWith('{') ? '{ … }' : text.startsWith('[') ? '[ … ]' : '';
}

function readDoc(source: string, start: number): string {
  // Chỉ nhận comment sát ngay phía trên; có dòng trống ở giữa thì đó là mô tả của cả file.
  const before = source.slice(0, Math.max(0, source.lastIndexOf('\n', start)));
  if (!before.endsWith('*/')) return '';
  const open = before.lastIndexOf('/*');
  if (!before.startsWith('/**', open)) return '';
  return before
    .slice(open + 3, -2)
    .replace(/^\s*\* ?/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}
