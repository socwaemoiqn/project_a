import self from './sources.ts?raw';

// Giữ hai mẫu này giống với scripts/check-dev-docs.mjs.
const modules = import.meta.glob<string>(['/src/**/*.{ts,tsx,css}', '/scripts/**/*.mjs'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Mã nguồn của dự án, key là đường dẫn từ gốc dự án. Chỉ được nạp khi mở trang dev. */
export const SOURCES: Readonly<Record<string, string>> = Object.fromEntries(
  // import.meta.glob bỏ qua chính file gọi nó, nên phải tự thêm file này.
  [...Object.entries(modules), ['/src/dev/sources.ts', self] as const]
    .map(([path, source]) => [path.slice(1), source.replaceAll('\r\n', '\n')] as const)
    .sort(([a], [b]) => (a < b ? -1 : 1)),
);
