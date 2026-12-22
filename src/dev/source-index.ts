/**
 * Đọc mã nguồn dạng chuỗi để tìm số dòng, giá trị và JSDoc của một ký hiệu. Dùng chung cho trang dev
 * và `scripts/check-dev-docs.mjs`, nên file này không được import gì lúc chạy.
 */

export interface SymbolInfo {
  /** Dòng khai báo, đếm từ 1. */
  line: number;
  /** Giá trị rút gọn trên một dòng. Rỗng nếu không phải giá trị đơn giản. */
  value: string;
  /** Nội dung JSDoc ngay phía trên. */
  doc: string;
}

export interface Declaration extends SymbolInfo {
  name: string;
  kind: string;
}

const DECLARATION = /^(?:export )?(const|class|interface|type|function) ([A-Za-z_$][\w$]*)/gm;
const MAX_VALUE_LENGTH = 90;

/** Mọi khai báo cấp cao nhất của một file, theo thứ tự xuất hiện. */
export function listDeclarations(source: string): Declaration[] {
  return [...source.matchAll(DECLARATION)].map((match) => {
    const [, kind, name] = match;
    return { name, kind, ...describe(source, match.index, kind === 'const' ? constValueStart(source, match.index) : -1) };
  });
}

/**
 * Tìm ký hiệu theo đường dẫn: `HIT_STOP_SCALE`, `TRAINING_DUMMY.slash.damage`, `AudioSFX.play`
 * (thành viên của class hoặc interface), hoặc `--accent` (biến CSS).
 */
export function findSymbol(source: string, path: string): SymbolInfo | null {
  if (path.startsWith('--')) {
    const match = new RegExp(`^[ \\t]*${path}:`, 'm').exec(source);
    return match && describe(source, match.index + match[0].indexOf('--'), match.index + match[0].length);
  }

  const [name, ...keys] = path.split('.');
  const declaration = [...source.matchAll(DECLARATION)].find((match) => match[2] === name);
  if (!declaration) return null;
  if (declaration[1] !== 'const') return keys.length > 1 ? null : findMember(source, declaration.index, keys[0]);

  let start = declaration.index;
  let valueStart = constValueStart(source, start);
  for (const key of keys) {
    const entry = findKey(source, valueStart, key);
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

/** Tìm `key: value` ở cấp ngoài cùng của object literal bắt đầu tại `open`. */
function findKey(source: string, open: number, key: string): { start: number; valueStart: number } | null {
  if (source[open] !== '{') return null;
  const property = /([\w$]+)\s*:\s*/y;
  let isKeyExpected = true;
  let i = open + 1;
  while (i < source.length) {
    const next = skipToken(source, i);
    if (next > i) {
      i = next;
      continue;
    }
    if (source[i] === '}') return null;
    property.lastIndex = i;
    const match = isKeyExpected ? property.exec(source) : null;
    if (match) {
      if (match[1] === key) return { start: i, valueStart: property.lastIndex };
      i = property.lastIndex;
      isKeyExpected = false;
      continue;
    }
    if (source[i] === ',') isKeyExpected = true;
    i = '{[('.includes(source[i]) ? skipBrackets(source, i) : i + 1;
  }
  return null;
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
