/**
 * @file Nạp mã nguồn, kế hoạch trong docs/ và CHANGELOG.md dưới dạng chuỗi cho trang dev.
 * Dùng bởi `DevPage`, `FileView` và `HomeView`. Phạm vi file phải giống scripts/check-dev-docs.mjs.
 */
import self from './sources.ts?raw';

// Giữ hai mẫu này giống với scripts/check-dev-docs.mjs.
const modules = import.meta.glob<string>(['/src/**/*.{ts,tsx,css,json}', '/scripts/**/*.{mjs,ts}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const documents = import.meta.glob<string>(['/docs/**/*.md', '/CHANGELOG.md'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const byPath = (entries: readonly (readonly [string, string])[]): Readonly<Record<string, string>> =>
  Object.fromEntries(
    entries
      .map(([path, source]) => [path.slice(1), source.replaceAll('\r\n', '\n')] as const)
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );

// import.meta.glob bỏ qua chính file gọi nó, nên phải tự thêm file này.
/** Mã nguồn của dự án, key là đường dẫn từ gốc dự án. Chỉ được nạp khi mở trang dev. */
export const SOURCES = byPath([...Object.entries(modules), ['/src/dev/sources.ts', self]]);

/** Kế hoạch trong `docs/` và `CHANGELOG.md`. Để riêng vì chúng không cần mô tả trong `GUIDES`. */
export const DOCUMENTS = byPath(Object.entries(documents));
