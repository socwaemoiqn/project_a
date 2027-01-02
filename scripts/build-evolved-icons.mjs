// Cắt tấm icon của năm chiêu đã tiến hóa (5 ô một hàng, khe màu magenta) thành `public/assets/icons/<mã>_evolved.webp` (256x256).
// Chạy `node scripts/build-evolved-icons.mjs` (đọc `raw_sprites/evolved_icons.png`). Lời nhắc vẽ ở `.prompt/create-evolved-icons.md`.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

/** Thứ tự ô trên tấm, từ trái sang. */
const ORDER = ['sword', 'vines', 'iceSpikes', 'fireSnake', 'mountainSeal'];
const root = new URL('../', import.meta.url);
const source = `data:image/png;base64,${readFileSync(new URL('raw_sprites/evolved_icons.png', root)).toString('base64')}`;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();
const icons = await page.evaluate(async ({ source, count }) => {
  const image = new Image();
  image.src = source;
  await image.decode();
  const sheet = document.createElement('canvas');
  sheet.width = image.width;
  sheet.height = image.height;
  const context = sheet.getContext('2d');
  context.drawImage(image, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, image.width, image.height);
  const isGutter = (x, y) => {
    const at = (y * width + x) * 4;
    return data[at] > 170 && data[at + 1] < 90 && data[at + 2] > 170;
  };
  // Dải cột, rồi dải hàng của từng ô: nơi phần lớn điểm ảnh không phải màu khe. Công cụ vẽ hay chia ô lệch nên phải dò.
  const runs = (length, isFilled) => {
    const found = [];
    for (let i = 0, from = -1; i <= length; i++) {
      const filled = i < length && isFilled(i);
      if (filled && from < 0) from = i;
      if (!filled && from >= 0) {
        if (i - from > height / 2) found.push([from, i - from]);
        from = -1;
      }
    }
    return found;
  };
  const columns = runs(width, (x) => {
    let filled = 0;
    for (let y = 0; y < height; y++) if (!isGutter(x, y)) filled++;
    return filled > height / 2;
  });
  if (columns.length !== count) throw new Error(`Expected ${count} cells, found ${columns.length}`);
  return columns.map(([x, w]) => {
    const [y, h] = runs(height, (row) => !isGutter(x + (w >> 1), row))[0];
    const cell = document.createElement('canvas');
    cell.width = cell.height = 256;
    // Cắt lẹm 2 px để không dính viền magenta.
    cell.getContext('2d').drawImage(sheet, x + 2, y + 2, w - 4, h - 4, 0, 0, 256, 256);
    return cell.toDataURL('image/webp', 0.92);
  });
}, { source, count: ORDER.length });
for (const [i, id] of ORDER.entries()) {
  writeFileSync(new URL(`public/assets/icons/${id}_evolved.webp`, root), Buffer.from(icons[i].split(',')[1], 'base64'));
}
await browser.close();
