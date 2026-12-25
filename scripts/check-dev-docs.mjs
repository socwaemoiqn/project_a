// Kiểm tra tài liệu trang dev (#/dev) có khớp với code không, và version có khớp CHANGELOG.md không. Chạy bằng `npm run check:docs`.
// Phép so nằm ở src/dev/check-docs.ts; mô tả file ở src/dev/file-guides.ts, bảng thông số ở src/dev/tuning-index.ts.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseChangelog } from '../src/schema/changelog.ts';
import { checkDocs } from '../src/dev/check-docs.ts';
import { GUIDES } from '../src/dev/file-guides.ts';
import * as parser from '../src/dev/source-index.ts';
import { TUNING } from '../src/dev/tuning-index.ts';

const root = new URL('../', import.meta.url);
// Giữ hai mẫu này giống với src/dev/sources.ts.
const files = globSync(['src/**/*.{ts,tsx,css,json}', 'scripts/**/*.{mjs,ts}'], { cwd: fileURLToPath(root) });
const sources = Object.fromEntries(
  files.map((file) => {
    const path = file.replaceAll('\\', '/');
    return [path, readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n')];
  }),
);

const changelog = readFileSync(new URL('CHANGELOG.md', root), 'utf8');
const problems = checkDocs({ sources, guides: GUIDES, tuning: TUNING, parser, changelog: { text: changelog, parse: parseChangelog } });
const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const latest = /^## (\d+\.\d+\.\d+)/m.exec(changelog)?.[1];
if (latest !== version) problems.push(`package.json là ${version} nhưng mục đầu của CHANGELOG.md là ${latest}`);
if (problems.length > 0) {
  console.error(`Tài liệu trang dev không khớp với code (${problems.length} lỗi):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
} else {
  console.log(`Tài liệu trang dev khớp với code: ${files.length} file, ${TUNING.length} mục chỉnh.`);
}
