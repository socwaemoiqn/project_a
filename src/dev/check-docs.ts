/**
 * @file So mô tả file, bảng thông số và nhật ký với code thật để tìm chỗ thiếu hoặc trỏ sai.
 * Dùng chung cho `DevPage` và scripts/check-dev-docs.mjs, nên chỉ import kiểu; dữ liệu do bên gọi đưa vào.
 */
import type { parseChangelog } from '../schema/changelog';
import type { FileGuide } from './file-guides';
import type { findSymbol, listDeclarations } from './source-index';
import type { TuningEntry } from './tuning-index';

interface DocsInput {
  /** Nội dung từng file, key là đường dẫn từ gốc dự án. */
  sources: Readonly<Record<string, string>>;
  guides: Readonly<Record<string, FileGuide>>;
  tuning: readonly TuningEntry[];
  changelog: { text: string; parse: typeof parseChangelog };
  /** Truyền vào thay vì import, để file này chạy được cả trong Vite lẫn Node. */
  parser: { findSymbol: typeof findSymbol; listDeclarations: typeof listDeclarations };
}

/** So tài liệu trang dev với code. Trả về danh sách lỗi, rỗng nếu khớp. */
export function checkDocs({ sources, guides, tuning, parser, changelog }: DocsInput): string[] {
  const problems: string[] = [...changelog.parse(changelog.text).problems];
  const documented = new Set<string>();

  for (const file of Object.keys(sources)) {
    if (!guides[file]) problems.push(`${file}: chưa có mô tả trong GUIDES`);
  }
  for (const [file, guide] of Object.entries(guides)) {
    if (sources[file] === undefined) problems.push(`${file}: có mô tả trong GUIDES nhưng file không tồn tại`);
    if (file.startsWith('src/data/') && !guide.tweaks) problems.push(`${file}: file dữ liệu phải có "tweaks"`);
    for (const related of guide.related ?? []) {
      if (sources[related] === undefined) problems.push(`${file}: "related" trỏ tới file không tồn tại ${related}`);
    }
  }
  for (const { goal, file, symbols } of tuning) {
    const source = sources[file];
    if (source === undefined) {
      problems.push(`TUNING "${goal}": file không tồn tại ${file}`);
      continue;
    }
    for (const symbol of symbols) {
      documented.add(`${file}#${symbol.split('.')[0]}`);
      if (!parser.findSymbol(source, symbol)) problems.push(`TUNING "${goal}": không tìm thấy ${symbol} trong ${file}`);
    }
  }
  // Hằng số cân bằng mới phải tra được trên trang dev.
  for (const [file, source] of Object.entries(sources)) {
    if (!file.startsWith('src/data/')) continue;
    for (const { name, kind, line } of parser.listDeclarations(source)) {
      const isExported = source.split('\n')[line - 1].startsWith('export ');
      if (kind === 'const' && isExported && !documented.has(`${file}#${name}`)) {
        problems.push(`${file}: hằng số ${name} chưa có trong TUNING`);
      }
    }
  }
  return problems;
}
