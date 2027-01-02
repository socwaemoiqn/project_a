// Đánh dấu icon nào đã có ảnh, icon nào còn thiếu: đọc danh sách kỹ năng, chiêu, thẻ và vật phẩm từ src/data/,
// so với public/assets/icons/ rồi ghi bảng docs/icons.md. Chạy bằng `npm run check:icons`; còn thiếu thì thoát với mã lỗi.
// Loại nội dung mới có icon thì thêm một nhóm vào GROUPS bên dưới.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const root = new URL('../', import.meta.url);
const load = async (path) => (await runnerImport(fileURLToPath(new URL(path, root)), { root: fileURLToPath(root), logLevel: 'silent' })).module;

const [{ LOCALES }, { SKILLS, SKILL_IDS, SPECIAL_SKILL_IDS }, { PASSIVE_IDS, PACT_IDS }, { BOON_IDS }, { ITEM_IDS }, { HERB_GRADES }, { Q_ICONS }, { MATERIAL_IDS, PILL_IDS }] = await Promise.all(
  ['src/data/locale.ts', 'src/data/skills.ts', 'src/data/upgrades.ts', 'src/data/boons.ts', 'src/data/items.ts', 'src/data/herbs.ts', 'src/data/icons.ts', 'src/data/alchemy.ts'].map(load),
);
const t = LOCALES.vi;
const qNames = { slam: t.slam, fiveFist: t.nguHanhQuyen, banner: t.honPhien, fiveBanner: t.nguHanhPhien, frostSword: t.huyenBangKiem, fiveSword: t.nguHanhKiem };
const gear = [['phap_kiem', 'Pháp Kiếm'], ['dao_bao', 'Đạo Bào'], ['ngoc_boi', 'Ngọc Bội']];
const gradeNames = { pham: 'Phàm', linh: 'Linh', thuong: 'Thượng', tien: 'Tiên' };

/** Mỗi dòng là [tên file không đuôi, tên trong game]. */
const GROUPS = [
  ['Kỹ năng thường', SKILL_IDS.map((id) => [id, t.upgrades[id].name])],
  ['Kỹ năng tối thượng', SKILL_IDS.filter((id) => SKILLS[id].ultimate).map((id) => [`${id}_ultimate`, t.ultimates[id].name])],
  ['Đòn cơ bản', [['attack', 'Đòn chém'], ['block', 'Đỡ'], ['dash', t.dash]]],
  ['Chiêu Q và kỹ năng đặc biệt', [...new Set([...Object.values(Q_ICONS).flat(), ...SPECIAL_SKILL_IDS])].map((id) => [id, qNames[id] ?? t[id]])],
  ['Chiêu đã tiến hóa', ['sword', 'vines', 'iceSpikes', 'fireSnake', 'mountainSeal'].map((id) => [`${id}_evolved`, t.manuals.evolved[id]])],
  ['Tu vi', PASSIVE_IDS.map((id) => [id, t.upgrades[id].name])],
  ['Thẻ Nghịch Thiên', PACT_IDS.map((id) => [id, t.upgrades[id].name])],
  ['Thẻ Cơ Duyên', BOON_IDS.map((id) => [id, t.boons[id].name])],
  ['Vật phẩm rơi', ITEM_IDS.map((id) => [id, { dan_duoc: 'Đan Dược', tu_linh_phu: 'Tụ Linh Phù' }[id] ?? id])],
  ['Luyện đan', [...MATERIAL_IDS.map((id) => [`material_${id}`, t.alchemy.materials[id]]), ...PILL_IDS.map((id) => [`pill_${id}`, t.alchemy.pills[id]]), ['recipe_scroll', 'Đan phương'], ['material_yeu_hach', 'Yêu Hạch']]],
  ['Ấn', [['wanted_seal', 'Truy nã'], ['challenge_seal', 'Thử thách chưa đạt'], ['challenge_seal_done', 'Thử thách đã đạt']]],
  ['Linh dược, đan và tiền', [...HERB_GRADES.map((grade) => [`linh_duoc_${grade}`, t.herbs.names[grade]]), ['truc_co_dan', t.herbs.pill], ['linh_thach', 'Linh Thạch']]],
];
/** Ảnh đã vẽ sẵn nhưng game chưa hiện. Nối vào game thì chuyển lên GROUPS. */
const STORED = [
  ['ruong', 'Rương (rương trong game còn vẽ bằng SVG vì nắp phải bật)'],
  ...gear.flatMap(([id, name]) => HERB_GRADES.map((grade) => [`${id}_${grade}`, `${name} ${gradeNames[grade]} phẩm (Phase 9B)`])),
];

const folder = new URL('public/assets/icons/', root);
const has = (file) => existsSync(new URL(`${file}.webp`, folder));
const wanted = GROUPS.flatMap(([, rows]) => rows);
const missing = wanted.filter(([file]) => !has(file));
const known = new Set([...wanted, ...STORED].map(([file]) => `${file}.webp`));
const extra = readdirSync(folder).filter((name) => !known.has(name));

const table = (rows, mark) => ['| Trạng thái | File | Tên trong game |', '| --- | --- | --- |', ...rows.map(([file, name]) => `| ${mark(file)} | \`${file}.webp\` | ${name} |`)].join('\n');
const report = [
  '# Danh sách icon',
  '',
  'File này do `npm run check:icons` ghi ra, không sửa tay. Ảnh là webp 256x256 ở `public/assets/icons/`, tên file trùng mã trong code.',
  '',
  `**Đã có ${wanted.length - missing.length}/${wanted.length} icon đang dùng, còn thiếu ${missing.length}. Cất sẵn chưa dùng: ${STORED.filter(([file]) => has(file)).length}.**`,
  ...(missing.length ? ['', '## Còn thiếu', '', table(missing, () => '❌ Thiếu')] : []),
  ...GROUPS.flatMap(([title, rows]) => ['', `## ${title}`, '', table(rows, (file) => (has(file) ? '✅ Đã có' : '❌ Thiếu'))]),
  '',
  '## Cất sẵn, chưa dùng',
  '',
  table(STORED, (file) => (has(file) ? '📦 Cất sẵn' : '❌ Thiếu')),
  ...(extra.length ? ['', '## Ảnh không khớp mã nào', '', ...extra.map((name) => `- \`${name}\``)] : []),
  '',
].join('\n');
writeFileSync(new URL('docs/icons.md', root), report);

console.log(`Icon: đã có ${wanted.length - missing.length}/${wanted.length}, cất sẵn ${STORED.length}, không khớp mã ${extra.length}. Bảng ở docs/icons.md.`);
if (missing.length) {
  console.error(`Còn thiếu ${missing.length} icon:`);
  for (const [file, name] of missing) console.error(`  - ${file}.webp (${name})`);
  process.exitCode = 1;
}
