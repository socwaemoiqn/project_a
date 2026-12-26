// Ghép các động tác vẽ riêng của một nhân vật thành sprite sheet, rồi trỏ từng trạng thái tới khung của nó.
//   npm run sprites:actions -- vuong_lam_pham_nhan --run-height 191 --stand-height 210 --guard-height 194
// Đọc ba ảnh trong raw_sprites/, đều nền xanh lá, 4 cột x 2 hàng. Hai ảnh sau có thể thiếu:
//   <nhân vật>_chay.png            8 khung chạy                                   .prompt/create-run-8-frames.md
//   <nhân vật>_dung_chem.png       ô 1 đứng, ô 2-8 chém                           .prompt/create-idle-slash.md
//   <nhân vật>_do_trung_chieu.png  ô 1 đỡ, ô 2-3 trúng đòn, ô 4-7 niệm chiêu       .prompt/create-guard-hit-cast.md
// Các chiều cao là của người ở ô 1 trong ô 256 px, chọn sao cho đầu to bằng nhau giữa các động tác. Chạy lại vẫn ra cùng kết quả.
// Thiếu ảnh nào thì trạng thái đó dùng hình cũ, nên bốn hàng đầu của build_spritesheet.py được giữ lại. Đủ ba ảnh thì bỏ bốn hàng đó.
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';
import { installFigureArt } from './figure-art.mjs';

/** Lưới của ảnh gốc, số hàng của sheet 4x4 cũ, và mặt đất tính bằng pixel từ mép trên của ô (trùng với build_spritesheet.py). */
const COLS = 4;
const ROWS = 2;
const OLD_ROWS = 4;
const GROUND = 244;
/** Tâm người theo bề ngang của ô trong ảnh gốc, theo mẫu dáng trong .prompt/. Hình được neo ở đây nên người không trượt khi đổi khung. */
const CENTER = { run: 0.49, stand: 0.458, guard: 0.44 };
/** Tốc độ khung. Chạy chỉnh theo moveSpeed để chân không trượt. Chém, trúng đòn và tung chiêu thật ra đi theo ANIMATION_TIMING. */
const FPS = { MOVE: 14, IDLE: 4, ATTACK: 20, BLOCK: 5, HIT: 6, CAST_SKILL: 10 };
/**
 * Nhịp thở của dáng đứng và dáng đỡ, mỗi dáng uốn từ một hình. Mọi số là tỉ lệ theo khung bao của người, tính từ góc trên bên trái:
 * từ `chest` trở lên nhấp nhô hết cỡ `breath`, từ `hem` trở xuống đứng yên, dải băng đầu bên trái `tail.x` lay theo `tail.sway`.
 */
const IDLE = { frames: 8, chest: 0.326, hem: 0.663, breath: 0.007, tail: { x: 0.459, length: 0.134, top: 0.135, bottom: 0.326, sway: [0.011, 0.015] } };
const GUARD = { ...IDLE, breath: 0.005, tail: { ...IDLE.tail, x: 0.5, top: 0.175, bottom: 0.33 } };
/** Khung chém dùng lại làm lúc nện chiêu xuống: ô 6 của ảnh đứng và chém, kiếm ở điểm thấp nhất. */
const RELEASE_CELL = 6;

const [character, ...rest] = process.argv.slice(2);
if (!character) throw new Error('Usage: npm run sprites:actions -- <character folder> [--run-height 191] [--stand-height 210] [--guard-height 194]');
const option = (name, fallback) => {
  const value = rest.includes(name) ? Number(rest[rest.indexOf(name) + 1]) : fallback;
  if (!(value > 0)) throw new Error(`${name} must be a positive number`);
  return value;
};
const runHeight = option('--run-height', 191);
const standHeight = option('--stand-height', 210);
const guardHeight = option('--guard-height', 194);

const folder = new URL(`../public/assets/characters/${character}/`, import.meta.url);
const sheetFile = new URL('spritesheet.png', folder);
const dataFile = new URL('spritesheet.json', folder);
const raw = (suffix) => new URL(`../raw_sprites/${character}_${suffix}.png`, import.meta.url);
const data = JSON.parse(await readFile(dataFile, 'utf8'));
if (data.cols !== COLS) throw new Error(`Expected a sheet with ${COLS} columns, got ${data.cols}`);
const toUrl = async (file) => `data:image/png;base64,${(await readFile(file)).toString('base64')}`;

const has = (suffix) => existsSync(fileURLToPath(raw(suffix)));
const hasStand = has('dung_chem');
const hasGuard = hasStand && has('do_trung_chieu');
const all = COLS * ROWS;
const pictures = [{ image: await toUrl(raw('chay')), height: runHeight, center: CENTER.run, count: all, breath: null }];
if (hasStand) pictures.push({ image: await toUrl(raw('dung_chem')), height: standHeight, center: CENTER.stand, count: all, breath: IDLE });
// Ô 8 không dùng: Gemini đóng dấu mờ lên đúng ô đó.
if (hasGuard) pictures.push({ image: await toUrl(raw('do_trung_chieu')), height: guardHeight, center: CENTER.guard, count: all - 1, breath: GUARD });
const baseRows = hasGuard ? 0 : OLD_ROWS;

const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  await page.evaluate(installFigureArt);
  const { url, anchors, rows } = await page.evaluate(appendActions, {
    sheet: await toUrl(sheetFile), pictures, cell: data.frameWidth, cols: COLS, rows: ROWS, baseRows, ground: GROUND,
  });
  await writeFile(sheetFile, Buffer.from(url.split(',')[1], 'base64'));
  // Mỗi lần gọi lấy tiếp các khung theo đúng thứ tự đã ghép.
  let next = baseRows * COLS;
  const clip = (state, length, loop, extra = []) => {
    const frames = [...Array.from({ length }, (_, i) => next + i), ...extra];
    next += length;
    data.animations[state] = { frames, fps: FPS[state], loop };
    return frames;
  };
  clip('MOVE', all, true);
  if (hasStand) {
    clip('IDLE', IDLE.frames, true);
    const slash = clip('ATTACK', all - 1, false);
    if (hasGuard) {
      clip('BLOCK', GUARD.frames, true);
      clip('HIT', 2, false);
      clip('CAST_SKILL', 4, false, [slash[RELEASE_CELL - 2]]);
    }
  }
  data.rows = rows;
  data.anchors = anchors;
  delete data.run;
  data.actions = { runHeight, ...(hasStand && { standHeight }), ...(hasGuard && { guardHeight }) };
  // Mảng số viết trên một dòng cho gọn.
  const text = JSON.stringify(data, null, 2).replace(/\[[\s\d.,nul]*\]/g, (list) => list.replace(/\s+/g, ' '));
  await writeFile(dataFile, `${text}\n`);
  console.log(`Đã ghép ${pictures.length} ảnh vào ${character}: ${COLS} cột x ${rows} hàng`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. Mọi ô của một ảnh dùng chung tỉ lệ và mặt đất, nên độ nhấp nhô vẽ trong ảnh được giữ nguyên. */
async function appendActions({ sheet, pictures, cell, cols, rows, baseRows, ground }) {
  const { load, createCanvas, cutFigures, breathe } = window.figureArt;
  /** Các khung mới theo thứ tự, mỗi khung ghi sẵn chỗ đặt trong ô. */
  const frames = [];
  for (const { image, height, center, count, breath } of pictures) {
    const figures = cutFigures(await load(image), cols, rows, count);
    const bottom = Math.max(...figures.map(({ box }) => box.bottom));
    const scale = height / (figures[0].box.bottom - figures[0].box.top);
    // Vừa ô thì cả ảnh dùng chung một chỗ đặt; vung kiếm rộng hơn ô thì canh giữa từng khung, và `anchor` giữ người đứng yên.
    const left = Math.min(...figures.map(({ box }) => box.left));
    const right = Math.max(...figures.map(({ box }) => box.right));
    const isShared = (right - left) * scale <= cell - 4;
    figures.forEach((figure, index) => {
      const { box, canvas } = figure;
      const middle = isShared ? (left + right) / 2 : (box.left + box.right) / 2;
      if ((box.right - box.left) * scale > cell - 4 || (bottom - box.top) * scale > ground - 2) throw new Error(`Cell ${index + 1} does not fit, lower the height`);
      const x = cell / 2 - middle * scale;
      const place = { x, y: ground - bottom * scale, w: canvas.width * scale, h: canvas.height * scale, anchor: (x + center * canvas.width * scale) / cell };
      const drawings = breath && index === 0 ? breathe(figure, breath) : [canvas];
      drawings.forEach((drawing) => frames.push({ ...place, drawing }));
    });
  }

  const total = baseRows + Math.ceil(frames.length / cols);
  const out = createCanvas(cols * cell, total * cell);
  const baseHeight = baseRows * cell;
  if (baseHeight > 0) out.ctx.drawImage(await load(sheet), 0, 0, cols * cell, baseHeight, 0, 0, cols * cell, baseHeight);
  out.ctx.imageSmoothingQuality = 'high';
  frames.forEach(({ drawing, x, y, w, h }, index) => {
    out.ctx.drawImage(drawing, (index % cols) * cell + x, (baseRows + Math.floor(index / cols)) * cell + y, w, h);
  });
  const anchors = [...Array(baseRows * cols).fill(null), ...frames.map(({ anchor }) => Number(anchor.toFixed(4)))];
  return { url: out.canvas.toDataURL('image/png'), anchors, rows: total };
}
