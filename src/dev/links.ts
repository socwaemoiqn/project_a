/**
 * @file Địa chỉ của từng trang trong `#/dev`, và cách khớp từ khoá khi tìm kiếm, kể cả gõ không dấu.
 * Dùng chung cho mọi phần của trang dev.
 */

export const HOME = '#/dev';
export const PLAN = 'docs/plan/README.md';
export const CHANGELOG = 'CHANGELOG.md';

export interface Location {
  file: string | null;
  line: number;
}

export const linkTo = (file: string, line?: number): string => `#/dev/${file}${line ? `:${line}` : ''}`;

/** Địa chỉ gõ tay có thể có dấu `%` lẻ làm `decodeURI` ném lỗi; khi đó giữ nguyên chuỗi. */
function decodeHash(hash: string): string {
  try {
    return decodeURI(hash);
  } catch {
    return hash;
  }
}

export function readLocation(): Location {
  const match = /^#\/dev\/(.+?)(?::(\d+))?$/.exec(decodeHash(window.location.hash));
  return { file: match?.[1] ?? null, line: Number(match?.[2] ?? 0) };
}

/** Bỏ dấu tiếng Việt để gõ "mau" vẫn tìm thấy "máu". */
const normalize = (text: string): string =>
  text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd');

export interface Searchable<T> {
  item: T;
  lower: string;
  plain: string;
}

/** Chuẩn bị sẵn chuỗi so khớp, để mỗi lần gõ phím không phải bỏ dấu lại toàn bộ dự án. */
export const searchable = <T>(item: T, text: string): Searchable<T> => ({
  item,
  lower: text.toLowerCase(),
  plain: ` ${normalize(text)}`,
});

/**
 * Lọc những mục có đủ mọi từ đã gõ, không cần đúng thứ tự. Mỗi từ khớp đúng chuỗi đã gõ, hoặc khớp
 * không dấu ở đầu một từ (để "rung" không ra "trúng").
 */
export function search<T>(items: readonly Searchable<T>[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).map((word) => ({ word, plain: ` ${normalize(word)}` }));
  return items
    .filter(({ lower, plain }) => words.every((w) => lower.includes(w.word) || plain.includes(w.plain)))
    .map(({ item }) => item);
}
