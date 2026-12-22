// Kiểm tra tài liệu trang dev (#/dev) có khớp với code không. Chạy bằng `npm run check:docs`.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkDocs } from '../src/dev/check-docs.ts';
import { GUIDES } from '../src/dev/file-guides.ts';
import * as parser from '../src/dev/source-index.ts';
import { TUNING } from '../src/dev/tuning-index.ts';

const root = new URL('../', import.meta.url);
// Giữ hai mẫu này giống với src/dev/sources.ts.
const files = globSync(['src/**/*.{ts,tsx,css}', 'scripts/**/*.mjs'], { cwd: fileURLToPath(root) });
const sources = Object.fromEntries(
  files.map((file) => {
    const path = file.replaceAll('\\', '/');
    return [path, readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n')];
  }),
);

const problems = checkDocs({ sources, guides: GUIDES, tuning: TUNING, parser });
if (problems.length > 0) {
  console.error(`Tài liệu trang dev không khớp với code (${problems.length} lỗi):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
} else {
  console.log(`Tài liệu trang dev khớp với code: ${files.length} file, ${TUNING.length} mục chỉnh.`);
}
