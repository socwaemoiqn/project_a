// Tách nền xanh bàn tay và hồn phiên của Đằng Hoá Nguyên, cắt sát rồi ghi webp vào public/assets/effects/elder/.
//   node scripts/build-elder-art.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';

/** Ảnh ra: tên, ảnh gốc trong raw_sprites/, cỡ khung. Tỉ lệ khung phải khớp `ElderArt`. */
const PIECES = [
  { name: 'hand', source: 'dang_hoa_nguyen_tay', width: 640, height: 339 },
  { name: 'banner', source: 'dang_hoa_nguyen_phien', width: 768, height: 430 },
];

const out = new URL('../public/assets/effects/elder/', import.meta.url);
await mkdir(out, { recursive: true });
const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  for (const { name, source, width, height } of PIECES) {
    const bytes = await readFile(new URL(`../raw_sprites/${source}.png`, import.meta.url));
    const url = await page.evaluate(cut, { image: `data:image/png;base64,${bytes.toString('base64')}`, width, height });
    await writeFile(new URL(`${name}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
    console.log(`Đã ghi ${name}.webp`);
  }
} finally {
  await close();
}

/** Chạy trong trình duyệt. */
async function cut({ image, width, height }) {
  const bitmap = await createImageBitmap(await (await fetch(image)).blob());
  const full = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
  const ctx = full.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  // Dấu sao mờ của công cụ tạo ảnh nằm ở góc dưới bên phải.
  ctx.clearRect(full.width * 0.91, full.height * 0.87, full.width * 0.09, full.height * 0.13);
  const data = ctx.getImageData(0, 0, full.width, full.height);
  const p = data.data;
  let [left, top, right, bottom] = [full.width, full.height, 0, 0];
  for (let i = 0; i < p.length; i += 4) {
    const other = Math.max(p[i], p[i + 2]);
    const green = p[i + 1] - other;
    if (green > 40) p[i + 3] = Math.round(p[i + 3] * Math.max(0, 1 - (green - 40) / 60));
    // Khử ám xanh ở mép.
    if (green > 0) p[i + 1] = other;
    if (p[i + 3] > 40) {
      const x = (i / 4) % full.width;
      const y = Math.floor(i / 4 / full.width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  ctx.putImageData(data, 0, 0);
  const result = Object.assign(document.createElement('canvas'), { width, height });
  const paint = result.getContext('2d');
  paint.imageSmoothingQuality = 'high';
  const scale = Math.min(width / (right - left), height / (bottom - top));
  const [w, h] = [(right - left) * scale, (bottom - top) * scale];
  paint.drawImage(full, left, top, right - left, bottom - top, (width - w) / 2, (height - h) / 2, w, h);
  return result.toDataURL('image/webp', 0.9);
}
