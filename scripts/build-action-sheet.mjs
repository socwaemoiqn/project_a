// Ghép các động tác vẽ riêng của một nhân vật thành sprite sheet, rồi trỏ từng trạng thái tới khung của nó.
//   npm run sprites:actions -- vuong_lam_pham_nhan --run-height 191 --stand-height 210 --guard-height 194
// Đọc ba ảnh trong raw_sprites/, đều nền xanh lá, 4 cột x 2 hàng. Hai ảnh sau có thể thiếu:
//   <nhân vật>_chay.png            8 khung chạy                                   .prompt/create-run-8-frames.md
//   <nhân vật>_dung_chem.png       ô 1 đứng, ô 2-8 chém                           .prompt/create-idle-slash.md
//   <nhân vật>_do_trung_chieu.png  ô 1 đỡ, ô 2-3 trúng đòn, ô 4-7 niệm chiêu       .prompt/create-guard-hit-cast.md
// Các chiều cao là của người ở ô 1 trong ô 256 px, chọn sao cho đầu to bằng nhau giữa các động tác. Chạy lại vẫn ra cùng kết quả.
// Hình có món rời khỏi người hoặc vũ khí lấn sang ô bên thì thêm --loose. Tâm người khác mẫu thì khai --run-center, --stand-center,
// --guard-center (tỉ lệ theo bề ngang ô của ảnh gốc). Mọi tuỳ chọn được ghi vào mục `actions` để chạy lại cho đúng.
// Thêm --figure thì ô đứng được cắt sát người thành figure.webp, hình đứng lớn cho trang Chỉ số (trường `figure` của preset).
// Ảnh chạy vẽ hàng dưới trùng hàng trên (chân không đổi bên) thì khai đa giác hai chân của khung 5-8 ở scripts/run-leg-shading.json:
// chân trong `darken` bị làm tối thành chân xa, chân trong `lighten` sáng lên thành chân gần. Vẽ lại ảnh đúng thì xoá mục đó.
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
const hasStandPicture = () => existsSync(fileURLToPath(new URL(`../raw_sprites/${character}_dung_chem.png`, import.meta.url)));
const runHeight = option('--run-height', 191);
const standHeight = option('--stand-height', 210);
const guardHeight = option('--guard-height', 194);
const isLoose = rest.includes('--loose');
const hasFigure = rest.includes('--figure') && hasStandPicture();
const centers = {
  run: option('--run-center', CENTER.run), stand: option('--stand-center', CENTER.stand), guard: option('--guard-center', CENTER.guard),
};

const folder = new URL(`../public/assets/characters/${character}/`, import.meta.url);
const sheetFile = new URL('spritesheet.png', folder);
const dataFile = new URL('spritesheet.json', folder);
const raw = (suffix) => new URL(`../raw_sprites/${character}_${suffix}.png`, import.meta.url);
const data = JSON.parse(await readFile(dataFile, 'utf8'));
if (data.cols !== COLS) throw new Error(`Expected a sheet with ${COLS} columns, got ${data.cols}`);
const toUrl = async (file) => `data:image/png;base64,${(await readFile(file)).toString('base64')}`;

const legShading = JSON.parse(await readFile(new URL('run-leg-shading.json', import.meta.url), 'utf8'))[character] ?? null;

const has = (suffix) => existsSync(fileURLToPath(raw(suffix)));
const hasStand = has('dung_chem');
const hasGuard = hasStand && has('do_trung_chieu');
const all = COLS * ROWS;
const pictures = [{ image: await toUrl(raw('chay')), height: runHeight, center: centers.run, count: all, breath: null }];
if (hasStand) pictures.push({ image: await toUrl(raw('dung_chem')), height: standHeight, center: centers.stand, count: all, breath: IDLE });
// Ô 8 không dùng: Gemini đóng dấu mờ lên đúng ô đó.
if (hasGuard) pictures.push({ image: await toUrl(raw('do_trung_chieu')), height: guardHeight, center: centers.guard, count: all - 1, breath: GUARD });
const baseRows = hasGuard ? 0 : OLD_ROWS;

const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  await page.evaluate(installFigureArt);
  const { url, anchors, rows, figureUrl } = await page.evaluate(appendActions, {
    sheet: await toUrl(sheetFile), pictures, cell: data.frameWidth, cols: COLS, rows: ROWS, baseRows, ground: GROUND, isLoose, figureAt: hasFigure ? 1 : -1, legShading,
  });
  await writeFile(sheetFile, Buffer.from(url.split(',')[1], 'base64'));
  if (figureUrl) await writeFile(new URL('figure.webp', folder), Buffer.from(figureUrl.split(',')[1], 'base64'));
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
  data.actions = {
    runHeight, ...(hasStand && { standHeight }), ...(hasGuard && { guardHeight }),
    ...(isLoose && { isLoose }), ...(hasFigure && { hasFigure }), ...(Object.keys(CENTER).some((key) => centers[key] !== CENTER[key]) && { centers }),
  };
  // Mảng số viết trên một dòng cho gọn.
  const text = JSON.stringify(data, null, 2).replace(/\[[\s\d.,nul]*\]/g, (list) => list.replace(/\s+/g, ' '));
  await writeFile(dataFile, `${text}\n`);
  console.log(`Đã ghép ${pictures.length} ảnh vào ${character}: ${COLS} cột x ${rows} hàng`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. Mọi ô của một ảnh dùng chung tỉ lệ và mặt đất, nên độ nhấp nhô vẽ trong ảnh được giữ nguyên. */
async function appendActions({ sheet, pictures, cell, cols, rows, baseRows, ground, isLoose, figureAt, legShading }) {
  const { load, createCanvas, cutFigures, cutLooseFigures, breathe } = window.figureArt;
  /** Các khung mới theo thứ tự, mỗi khung ghi sẵn chỗ đặt trong ô. */
  const frames = [];
  let figureUrl = null;
  for (const [pictureIndex, { image, height, center, count, breath }] of pictures.entries()) {
    const figures = (isLoose ? cutLooseFigures : cutFigures)(await load(image), cols, rows, count);
    if (pictureIndex === 0 && legShading) figures.forEach((figure, index) => shadeLegs(figure, legShading[index + 1]));
    if (pictureIndex === figureAt) {
      const { canvas, box } = figures[0];
      const hero = createCanvas(box.right - box.left, box.bottom - box.top);
      hero.ctx.drawImage(canvas, -box.left, -box.top);
      figureUrl = hero.canvas.toDataURL('image/webp', 0.92);
    }
    const bottom = Math.max(...figures.map(({ box }) => box.bottom));
    const scale = height / (figures[0].box.bottom - figures[0].box.top);
    // Vừa ô thì cả ảnh dùng chung một chỗ đặt; vung kiếm rộng hơn ô thì canh giữa từng khung, và `anchor` giữ người đứng yên.
    const left = Math.min(...figures.map(({ box }) => box.left));
    const right = Math.max(...figures.map(({ box }) => box.right));
    const isShared = (right - left) * scale <= cell - 4;
    figures.forEach((figure, index) => {
      const { box, canvas, pad = 0, cellWidth = canvas.width } = figure;
      const middle = isShared ? (left + right) / 2 : (box.left + box.right) / 2;
      if ((box.right - box.left) * scale > cell - 4 || (bottom - box.top) * scale > ground - 2) throw new Error(`Cell ${index + 1} does not fit, lower the height`);
      const x = cell / 2 - middle * scale;
      const place = { x, y: ground - bottom * scale, w: canvas.width * scale, h: canvas.height * scale, anchor: (x + (pad + center * cellWidth) * scale) / cell };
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
  return { url: out.canvas.toDataURL('image/png'), anchors, rows: total, figureUrl };

  /** Đổi sáng tối hai chân của một khung. Đa giác tính theo ô của ảnh gốc; chỉ điểm của người bị đổi, nét viền tối gần như giữ nguyên. */
  function shadeLegs({ canvas, pad = 0 }, spec) {
    if (!spec) return;
    const ctx = canvas.getContext('2d');
    const paint = (polygons, red, green, blue) => {
      const mask = createCanvas(canvas.width, canvas.height).ctx;
      mask.filter = 'blur(2px)';
      for (const polygon of polygons) {
        mask.beginPath();
        for (const [x, y] of polygon) mask.lineTo(x + pad, y);
        mask.fill();
      }
      const weights = mask.getImageData(0, 0, canvas.width, canvas.height).data;
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const rgba = image.data;
      for (let i = 0; i < rgba.length; i += 4) {
        const weight = weights[i + 3] / 255;
        // Vạt áo đỏ sẫm nằm đè lên chân thì để yên.
        if (weight === 0 || rgba[i] > rgba[i + 1] * 1.75) continue;
        [red, green, blue].forEach((factor, c) => { rgba[i + c] *= 1 + (factor - 1) * weight; });
      }
      ctx.putImageData(image, 0, 0);
    };
    paint(spec.darken, 0.66, 0.68, 0.76);
    paint(spec.lighten, 1.16, 1.15, 1.12);
  }
}
