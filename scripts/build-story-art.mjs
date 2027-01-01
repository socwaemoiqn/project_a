// Chuẩn bị ảnh cho phần cốt truyện: ảnh gốc PNG vào, webp ra.
//   node scripts/build-story-art.mjs scene <ảnh> <tên>            ảnh nền 16:9 của phim, ra public/assets/story/<tên>.webp
//   node scripts/build-story-art.mjs bounty <ảnh> <mã việc>            tranh đứng 3:4 của bia treo thưởng, ra public/assets/bounties/<mã>.webp
//   node scripts/build-story-art.mjs portrait <ảnh> <tên> <x,y,cạnh>  chân dung: xoá nền trắng, cắt ô vuông (0..1 theo bề ngang ảnh)
//   node scripts/build-story-art.mjs npc <ảnh> <mã>                   hình đứng của người ở nơi nghỉ, nền trắng: xoá nền, cắt sát người, ra public/assets/npcs/<mã>.webp
//   node scripts/build-story-art.mjs sheet <ảnh> <tên> <hàng,hàng>    bảng 4x4 nền trắng: xoá nền, chỉ giữ các hàng này
//   node scripts/build-story-art.mjs meditate <ảnh> dao_dai            dáng ngồi thiền nền xanh lá, cho đạo đài: xoá nền, bỏ đốm lẻ, cắt sát người, ra public/assets/story/dao_dai/meditate.webp
//   node scripts/build-story-art.mjs figure <ảnh> <thư mục>            hình đứng lớn của nhân vật nền trắng, cho bảng Nhân vật: xoá nền, cắt sát người, ra public/assets/characters/<thư mục>/figure.webp
// Chân dung và bảng dáng ra public/assets/npcs/. Bảng dáng khai báo ở NPCS trong src/data/story.ts. Chạy bằng Edge hoặc Chrome có sẵn.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';

const [kind, source, name, option = ''] = process.argv.slice(2);
if (!['scene', 'bounty', 'portrait', 'sheet', 'figure', 'meditate', 'npc'].includes(kind) || !name) throw new Error('Usage: build-story-art.mjs scene|portrait|sheet|figure <image> <name> [option]');

const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  const image = `data:image/png;base64,${(await readFile(source)).toString('base64')}`;
  const url = await page.evaluate(convert, { image, kind, numbers: option.split(',').map(Number) });
  const folder = new URL(`../public/assets/${kind === 'scene' ? 'story' : kind === 'bounty' ? 'bounties' : kind === 'meditate' ? `story/${name}` : kind === 'figure' ? `characters/${name}` : 'npcs'}/`, import.meta.url);
  await mkdir(folder, { recursive: true });
  const file = kind === 'figure' || kind === 'meditate' ? `${kind}.webp` : `${name}${kind === 'portrait' ? '-portrait' : ''}.webp`;
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  await writeFile(new URL(file, folder), bytes);
  console.log(`Đã ghi ${file}, ${Math.round(bytes.length / 1024)} KB`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. */
async function convert({ image, kind, numbers }) {
  const picture = new Image();
  picture.src = image;
  await picture.decode();
  const { naturalWidth: width, naturalHeight: height } = picture;
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const draw = (target, from, area, to) => {
    const brush = target.getContext('2d');
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(from, ...area, ...to);
  };
  if (kind === 'scene') {
    const output = make(1920, 1080);
    draw(output, picture, [0, 0, width, height], [0, 0, 1920, 1080]);
    return output.toDataURL('image/webp', 0.84);
  }
  if (kind === 'bounty') {
    const output = make(600, 800);
    draw(output, picture, [0, 0, width, height], [0, 0, 600, 800]);
    return output.toDataURL('image/webp', 0.82);
  }
  const canvas = make(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(picture, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height);
  if (kind === 'meditate') return cutGreen(pixels);
  clearWhite(pixels.data, width, height);
  ctx.putImageData(pixels, 0, 0);
  if (kind === 'portrait') {
    const [x, y, side] = numbers.map((value) => value * width);
    const output = make(512, 512);
    draw(output, canvas, [x, y, side, side], [0, 0, 512, 512]);
    return output.toDataURL('image/webp', 0.9);
  }
  if (kind === 'figure' || kind === 'npc') {
    const HEIGHT = kind === 'npc' ? 512 : 1200;
    const bounds = { left: width, top: height, right: 0, bottom: 0 };
    for (let i = 0; i < width * height; i++) {
      if (pixels.data[i * 4 + 3] < 128) continue;
      const x = i % width;
      const y = Math.floor(i / width);
      bounds.left = Math.min(bounds.left, x);
      bounds.right = Math.max(bounds.right, x + 1);
      bounds.top = Math.min(bounds.top, y);
      bounds.bottom = Math.max(bounds.bottom, y + 1);
    }
    const area = [bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top];
    const output = make(Math.round((area[2] / area[3]) * HEIGHT), HEIGHT);
    draw(output, canvas, area, [0, 0, output.width, HEIGHT]);
    return output.toDataURL('image/webp', 0.9);
  }
  const CELL = 384;
  const step = width / 4;
  const output = make(CELL * 4, CELL * numbers.length);
  numbers.forEach((row, index) => draw(output, canvas, [0, row * step, width, step], [0, index * CELL, CELL * 4, CELL]));
  return output.toDataURL('image/webp', 0.9);

  /** Xoá nền xanh lá, giữ mảng liền lớn nhất (bỏ dấu lấp lánh lẻ), cắt sát người và thu về cao 640. */
  function cutGreen(frame) {
    const data = frame.data;
    for (let i = 0; i < data.length; i += 4) {
      const spill = data[i + 1] - Math.max(data[i], data[i + 2]);
      if (spill <= 20) continue;
      data[i + 3] = Math.max(0, 255 - (spill - 20) * 2.6);
      data[i + 1] = Math.max(data[i], data[i + 2]);
    }
    const seen = new Uint8Array(width * height);
    let best = [];
    for (let start = 0; start < seen.length; start++) {
      if (seen[start] || data[start * 4 + 3] < 40) continue;
      seen[start] = 1;
      const region = [start];
      for (const i of region) {
        for (const next of [i % width ? i - 1 : -1, i % width < width - 1 ? i + 1 : -1, i - width, i + width]) {
          if (next < 0 || next >= seen.length || seen[next] || data[next * 4 + 3] < 40) continue;
          seen[next] = 1;
          region.push(next);
        }
      }
      if (region.length > best.length) best = region;
    }
    const keep = new Set(best);
    let [left, top, right, bottom] = [width, height, 0, 0];
    for (let i = 0; i < seen.length; i++) {
      if (!keep.has(i)) { data[i * 4 + 3] = 0; continue; }
      [left, top] = [Math.min(left, i % width), Math.min(top, Math.floor(i / width))];
      [right, bottom] = [Math.max(right, (i % width) + 1), Math.max(bottom, Math.floor(i / width) + 1)];
    }
    ctx.putImageData(frame, 0, 0);
    const output = make(Math.round(((right - left) / (bottom - top)) * 640), 640);
    draw(output, canvas, [left, top, right - left, bottom - top], [0, 0, output.width, 640]);
    return output.toDataURL('image/webp', 0.9);
  }

  /** Loang từ mép ảnh qua vùng gần trắng, rồi xoá cả những khe trắng đủ lớn bị nhân vật bao kín. Viền được trả lại độ trong. */
  function clearWhite(data, w, h) {
    const lightness = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    const state = new Uint8Array(w * h); // 1 là nền
    const flood = (starts, limit) => {
      const region = [...starts];
      for (const i of region) {
        const x = i % w;
        for (const next of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
          if (next < 0 || next >= w * h || state[next] || lightness(next) < limit) continue;
          state[next] = 1;
          region.push(next);
        }
      }
      return region;
    };
    const border = [];
    for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
    for (const i of border) state[i] = 1;
    flood(border, 232);
    // Hình đứng lớn thì tròng trắng của mắt cũng là khe trắng bị bao kín, nên chỉ xoá phần loang từ mép.
    const minimum = w * h * 0.000003;
    for (let i = 0; i < w * h && kind !== 'figure' && kind !== 'npc'; i++) {
      if (state[i] || lightness(i) < 248) continue;
      state[i] = 1;
      const region = flood([i], 240);
      if (region.length < minimum) for (const pixel of region) state[pixel] = 2;
    }
    for (let i = 0; i < w * h; i++) {
      if (state[i] === 1) data[i * 4 + 3] = 0;
    }
    // Hai lớp điểm ảnh sát nền là nét mực pha với trắng: tính lại độ trong từ độ sáng.
    const edge = new Set();
    for (let y = 2; y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        const i = y * w + x;
        if (state[i] !== 1 && [1, -1, w, -w, 2, -2, 2 * w, -2 * w].some((offset) => state[i + offset] === 1)) edge.add(i);
      }
    }
    for (const i of edge) {
      const alpha = Math.min(1, (255 - lightness(i)) / 170);
      for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.max(0, 255 - (255 - data[i * 4 + c]) / Math.max(alpha, 0.05));
      data[i * 4 + 3] = Math.round(alpha * 255);
    }
  }
}
