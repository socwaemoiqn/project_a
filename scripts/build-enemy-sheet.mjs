// Xoá nền xanh lá của bảng 4x4 vẽ quái và xuất ra public/assets/enemies/<tên ảnh>.webp.
//   npm run sprites:enemy -- raw_sprites/cuu_u_yeu_vuong.png --skip 15
// `--skip` để trống những ô không dùng, đếm từ 0. Dáng của từng ô khai báo ở src/data/enemySprites.ts.
// Prompt vẽ ảnh nằm trong .prompt/. Chạy bằng Edge hoặc Chrome có sẵn nên không cần cài thêm thư viện ảnh.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';

const GRID = 4;
/** Cạnh của một ô trong ảnh xuất ra, tính bằng pixel. */
const CELL = 384;

const [source, ...rest] = process.argv.slice(2);
if (!source) throw new Error('Usage: npm run sprites:enemy -- <image> [--skip 15]');
const skipAt = rest.indexOf('--skip');
const skip = skipAt < 0 ? [] : rest[skipAt + 1].split(',').map(Number);

const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  const { url, cells } = await page.evaluate(cutSheet, {
    image: `data:image/png;base64,${(await readFile(source)).toString('base64')}`, grid: GRID, cell: CELL, skip,
  });
  const folder = new URL('../public/assets/enemies/', import.meta.url);
  await mkdir(folder, { recursive: true });
  const target = new URL(`${basename(source, extname(source))}.webp`, folder);
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  await writeFile(target, bytes);
  for (const { index, touches, foot } of cells) {
    console.log(`ô ${index}: chân cách đáy ${foot}%${touches ? ', CHẠM MÉP Ô, nên vẽ lại' : ''}`);
  }
  console.log(`Đã ghi ${fileURLToPath(target)}, ${Math.round(bytes.length / 1024)} KB`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. Nền là phần xanh lá trội hơn hẳn đỏ và xanh dương, nên tóc trắng và sừng không bị xoá lẫn. */
async function cutSheet({ image, grid, cell, skip }) {
  const picture = new Image();
  picture.src = image;
  await picture.decode();
  const size = picture.naturalWidth;
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(picture, 0, 0);
  const pixels = ctx.getImageData(0, 0, size, size);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const other = Math.max(data[i], data[i + 2]);
    const excess = data[i + 1] - other;
    if (excess <= 0) continue;
    const alpha = 1 - Math.min(1, Math.max(0, (excess - 25) / 130));
    // Viền pha giữa hình và nền: trả lại màu gốc của hình, rồi bỏ phần ánh xanh còn sót.
    if (alpha > 0) {
      data[i] = Math.min(255, data[i] / alpha);
      data[i + 2] = Math.min(255, data[i + 2] / alpha);
    }
    data[i + 1] = Math.min(data[i + 1], Math.max(data[i], data[i + 2]));
    data[i + 3] = Math.round(alpha * 255);
  }
  ctx.putImageData(pixels, 0, 0);

  const step = size / grid;
  const cells = [];
  for (let index = 0; index < grid * grid; index++) {
    const left = Math.round((index % grid) * step);
    const top = Math.round(Math.floor(index / grid) * step);
    const side = Math.floor(step);
    if (skip.includes(index)) {
      ctx.clearRect(left, top, side + 1, side + 1);
      continue;
    }
    const area = ctx.getImageData(left, top, side, side).data;
    let bottom = 0;
    let touches = false;
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        if (area[(y * side + x) * 4 + 3] < 128) continue;
        bottom = y + 1;
        if (x < 2 || y < 2 || x > side - 3 || y > side - 3) touches = true;
      }
    }
    cells.push({ index, touches, foot: ((1 - bottom / side) * 100).toFixed(1) });
  }

  const output = Object.assign(document.createElement('canvas'), { width: grid * cell, height: grid * cell });
  const brush = output.getContext('2d');
  brush.imageSmoothingQuality = 'high';
  brush.drawImage(canvas, 0, 0, output.width, output.height);
  return { url: output.toDataURL('image/webp', 0.92), cells };
}
