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
  const load = async (src) => {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    return picture;
  };
  const createCanvas = (w, h) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }) };
  };
  /** Các khung mới theo thứ tự, mỗi khung ghi sẵn chỗ đặt trong ô. */
  const frames = [];
  for (const { image, height, center, count, breath } of pictures) {
    const figures = cutFigures(await load(image), count);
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

  /** Cắt từng ô, xoá nền và lấy khung bao của người. */
  function cutFigures(picture, count) {
    const w = Math.floor(picture.naturalWidth / cols);
    const h = Math.floor(picture.naturalHeight / rows);
    return Array.from({ length: count }, (_, index) => {
      const { canvas, ctx } = createCanvas(w, h);
      ctx.drawImage(picture, (index % cols) * w, Math.floor(index / cols) * h, w, h, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h);
      removeGreen(pixels.data);
      const box = keepLargest(pixels.data, w, h);
      if (box.left === 0 || box.top === 0 || box.right === w || box.bottom === h) throw new Error(`Cell ${index + 1} touches its edge`);
      ctx.putImageData(pixels, 0, 0);
      return { canvas, pixels, box };
    });
  }

  /** Các khung thở của một hình đứng. Mỗi điểm lấy màu từ chỗ hơi lệch trong hình gốc, nên nét vẽ không rung giữa các khung. */
  function breathe({ pixels: { data: source, width: w, height: h }, box }, { frames: count, chest, hem, breath: depth, tail }) {
    const boxW = box.right - box.left;
    const boxH = box.bottom - box.top;
    const ease = (from, to, value) => {
      const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
      return t * t * (3 - 2 * t);
    };
    return Array.from({ length: count }, (_, frame) => {
      const phase = (frame / count) * Math.PI * 2;
      const { canvas, ctx } = createCanvas(w, h);
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h - 1; y++) {
        const v = (y - box.top) / boxH;
        const lift = depth * Math.sin(phase) * (1 - ease(chest, hem, v));
        for (let x = 0; x < w - 1; x++) {
          const u = (x - box.left) / boxW;
          const loose = v > tail.top && v < tail.bottom ? ease(0, tail.length, tail.x - u) * ease(tail.top, tail.top + 0.022, v) : 0;
          const fromX = x + loose * tail.sway[0] * Math.sin(phase - 1.1) * boxH;
          const fromY = y + (lift + loose * tail.sway[1] * Math.sin(phase - 0.7 - loose)) * boxH;
          blend(source, image.data, w, h, fromX, fromY, (y * w + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
      return canvas;
    });
  }

  /** Lấy màu ở một điểm lẻ, trộn bốn điểm quanh nó theo độ đục để viền không bị tối. */
  function blend(source, target, w, h, x, y, at) {
    const left = Math.floor(x);
    const top = Math.floor(y);
    if (left < 0 || top < 0 || left >= w - 1 || top >= h - 1) return;
    const fx = x - left;
    const fy = y - top;
    let red = 0;
    let green = 0;
    let blue = 0;
    let alpha = 0;
    for (let corner = 0; corner < 4; corner++) {
      const dx = corner & 1;
      const dy = corner >> 1;
      const p = ((top + dy) * w + left + dx) * 4;
      const weight = source[p + 3] * (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy);
      red += source[p] * weight;
      green += source[p + 1] * weight;
      blue += source[p + 2] * weight;
      alpha += weight;
    }
    if (alpha <= 0) return;
    target[at] = red / alpha;
    target[at + 1] = green / alpha;
    target[at + 2] = blue / alpha;
    target[at + 3] = alpha;
  }

  /** Cùng công thức với build-enemy-sheet.mjs: nền là phần xanh lá trội hơn đỏ và xanh dương, viền pha được trả lại màu. */
  function removeGreen(rgba) {
    for (let i = 0; i < rgba.length; i += 4) {
      const excess = rgba[i + 1] - Math.max(rgba[i], rgba[i + 2]);
      if (excess <= 0) continue;
      const alpha = 1 - Math.min(1, Math.max(0, (excess - 25) / 130));
      if (alpha > 0) {
        rgba[i] = Math.min(255, rgba[i] / alpha);
        rgba[i + 2] = Math.min(255, rgba[i + 2] / alpha);
      }
      rgba[i + 1] = Math.min(rgba[i + 1], Math.max(rgba[i], rgba[i + 2]));
      rgba[i + 3] = Math.round(alpha * 255);
    }
  }

  /** Chỉ giữ mảng liền lớn nhất, tức nhân vật, và trả về khung bao của nó. Vết lẻ trên nền bị xoá. */
  function keepLargest(rgba, width, rowCount) {
    const labels = new Int32Array(width * rowCount);
    const isInk = (p) => rgba[p * 4 + 3] >= 20;
    let count = 0;
    let best = { label: 0, size: 0 };
    for (let start = 0; start < labels.length; start++) {
      if (labels[start] || !isInk(start)) continue;
      const label = ++count;
      const stack = [start];
      labels[start] = label;
      let size = 0;
      while (stack.length > 0) {
        const p = stack.pop();
        size++;
        const x = p % width;
        for (const next of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
          if (next < 0 || next >= labels.length || labels[next] || !isInk(next)) continue;
          labels[next] = label;
          stack.push(next);
        }
      }
      if (size > best.size) best = { label, size };
    }
    if (best.size === 0) throw new Error('A cell is empty');
    const box = { left: width, top: rowCount, right: 0, bottom: 0 };
    for (let p = 0; p < labels.length; p++) {
      if (labels[p] !== best.label) {
        rgba[p * 4 + 3] = 0;
        continue;
      }
      if (rgba[p * 4 + 3] < 128) continue;
      const x = p % width;
      const y = (p - x) / width;
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x + 1);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y + 1);
    }
    return box;
  }
}
