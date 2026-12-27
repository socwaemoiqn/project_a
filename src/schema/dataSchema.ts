/**
 * @file Bộ kiểm tra cho các file JSON trong src/data/: đủ trường, đúng kiểu, đúng khoảng, đúng phiên bản.
 * skills.ts và enemies.ts ghép khuôn từ các hàm ở đây rồi gọi `loadData`; plugin trong vite.config.ts chạy lại lúc build.
 */

/** Đọc một giá trị chưa tin được, ghi mọi chỗ sai vào `problems` kèm đường dẫn, và trả về giá trị đúng kiểu. */
export type Field<T> = (value: unknown, path: string, problems: string[]) => T;

/** Mọi trường của `T`, không sót trường nào. Trường tuỳ chọn phải dùng `optional`. */
type Shape<T> = { readonly [K in keyof T]-?: Field<T[K]> };

function reject(value: unknown, path: string, expected: string, problems: string[]): never {
  problems.push(value === undefined ? `${path}: missing, expected ${expected}` : `${path}: expected ${expected}, got ${JSON.stringify(value)}`);
  // Giá trị này không bao giờ được dùng: có `problems` thì `loadData` ném lỗi.
  return undefined as never;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const numberWhere = (expected: string, isValid: (value: number) => boolean): Field<number> => (value, path, problems) =>
  typeof value === 'number' && Number.isFinite(value) && isValid(value) ? value : reject(value, path, expected, problems);

export const positive = numberWhere('a number above 0', (value) => value > 0);
export const atLeastZero = numberWhere('a number, 0 or more', (value) => value >= 0);
export const ratio = numberWhere('a number from 0 to 1', (value) => value >= 0 && value <= 1);
export const count = numberWhere('a whole number, 1 or more', (value) => Number.isInteger(value) && value >= 1);
export const wholeNumber = numberWhere('a whole number, 0 or more', (value) => Number.isInteger(value) && value >= 0);

export const flag: Field<boolean> = (value, path, problems) =>
  typeof value === 'boolean' ? value : reject(value, path, 'true or false', problems);

export const text: Field<string> = (value, path, problems) =>
  typeof value === 'string' && value.trim() !== '' ? value : reject(value, path, 'a text that is not empty', problems);

/** Màu viết `"#rrggbb"` trong JSON, đổi sang số cho Three.js. */
export const color: Field<number> = (value, path, problems) =>
  typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
    ? Number.parseInt(value.slice(1), 16)
    : reject(value, path, 'a color like "#5cecff"', problems);

export const oneOf = <const T extends string>(...choices: readonly T[]): Field<T> => (value, path, problems) =>
  choices.find((choice) => choice === value) ?? reject(value, path, `one of ${choices.join(', ')}`, problems);

/** Trường được phép vắng mặt. Có `fallback` thì dùng nó thay cho giá trị thiếu. */
export function optional<T>(field: Field<T>): Field<T | undefined>;
export function optional<T>(field: Field<T>, fallback: T): Field<T>;
export function optional<T>(field: Field<T>, fallback?: T): Field<T | undefined> {
  return (value, path, problems) => (value === undefined ? fallback : field(value, path, problems));
}

/** Danh sách có ít nhất một phần tử. */
export const listOf = <T>(field: Field<T>): Field<[T, ...T[]]> => (value, path, problems) => {
  if (!Array.isArray(value) || value.length === 0) return reject(value, path, 'a list with at least one entry', problems);
  return value.map((entry, index) => field(entry, `${path}[${index}]`, problems)) as [T, ...T[]];
};

/** Như `listOf` nhưng được phép rỗng, như đối thủ không thuộc hệ nào. */
export const anyListOf = <T>(field: Field<T>): Field<T[]> => (value, path, problems) => {
  if (!Array.isArray(value)) return reject(value, path, 'a list', problems);
  return value.map((entry, index) => field(entry, `${path}[${index}]`, problems));
};

/** Danh sách có trường số `key` giảm dần từ đầu tới cuối. */
export const descendingBy = <K extends string, T extends Record<K, number>>(key: K, field: Field<T>): Field<[T, ...T[]]> => {
  const list = listOf(field);
  return (value, path, problems) => {
    const before = problems.length;
    const entries = list(value, path, problems);
    if (problems.length > before) return entries;
    for (let i = 1; i < entries.length; i++) {
      if (entries[i][key] >= entries[i - 1][key]) problems.push(`${path}[${i}].${key}: expected less than ${entries[i - 1][key]}, the value of the entry before`);
    }
    return entries;
  };
};

/** Object có đúng các trường đã khai báo. Trường lạ cũng là lỗi, vì thường là gõ sai tên. */
export const object = <T extends object>(shape: Shape<T>): Field<T> => (value, path, problems) => {
  if (!isObject(value)) return reject(value, path, 'an object', problems);
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(shape, key)) problems.push(`${path}.${key}: unknown field, expected one of ${Object.keys(shape).join(', ')}`);
  }
  const result: Partial<T> = {};
  for (const key of Object.keys(shape) as (keyof T & string)[]) {
    const entry = shape[key](value[key], `${path}.${key}`, problems);
    // Trường vắng mặt thì không tạo key, để nơi liệt kê key không thấy trường rỗng.
    if (entry !== undefined) result[key] = entry;
  }
  return result as T;
};

/** Object có nhiều kiểu, phân biệt bằng trường `tag`. */
export const variants =
  <T extends object, K extends keyof T & string>(
    tag: K,
    fields: { readonly [V in T[K] & string]: Field<Extract<T, Record<K, V>>> },
  ): Field<T> =>
  (value, path, problems) => {
    if (!isObject(value)) return reject(value, path, 'an object', problems);
    const kinds = Object.keys(fields) as (T[K] & string)[];
    const kind = kinds.find((name) => name === value[tag]);
    if (!kind) return reject(value[tag], `${path}.${tag}`, `one of ${kinds.join(', ')}`, problems);
    return fields[kind](value, path, problems);
  };

/** Mã dùng làm key trong bảng và trong bản lưu. */
const ID = /^[a-z][a-z0-9_]*$/;

/**
 * Đọc bảng `{ version, [key]: { id: mục } }`. Sai bất cứ chỗ nào thì ném một lỗi liệt kê hết, không trả về dữ liệu hỏng.
 * `version` là phiên bản của khuôn: tăng nó, cả ở đây lẫn trong JSON, khi đổi tên, xoá hoặc đổi nghĩa một trường.
 */
export function loadData<Key extends string, Source extends Readonly<Record<Key, object>>, T>(
  file: string,
  source: Source,
  version: number,
  key: Key,
  field: Field<T>,
): Record<keyof Source[Key] & string, T> {
  // Kiểu của file JSON chỉ dùng để biết có những mã nào. Nội dung thì coi như chưa biết gì.
  const raw: unknown = source;
  const problems: string[] = [];
  const table: Record<string, T> = {};
  if (!isObject(raw)) reject(raw, file, 'an object', problems);
  else if (raw.version !== version) {
    // Khác phiên bản thì các lỗi còn lại chỉ gây nhiễu.
    problems.push(`version: this build reads version ${version}, the file has ${JSON.stringify(raw.version)}`);
  } else {
    for (const name of Object.keys(raw)) if (name !== 'version' && name !== key) problems.push(`${name}: unknown field`);
    const entries = raw[key];
    if (!isObject(entries) || Object.keys(entries).length === 0) reject(entries, key, 'a table with at least one entry', problems);
    else {
      for (const [id, entry] of Object.entries(entries)) {
        if (!ID.test(id)) problems.push(`${key}.${id}: ids use lowercase letters, digits and _`);
        table[id] = field(entry, `${key}.${id}`, problems);
      }
    }
  }
  if (problems.length > 0) throw new Error(`Invalid game data in ${file}:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
  return table as Record<keyof Source[Key] & string, T>;
}
