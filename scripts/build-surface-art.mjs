// Tạo các vân bề mặt lặp được (đá, gỗ, rơm, đất, cỏ, lá, vách đất, nước) thành một dải ảnh dọc: public/assets/surfaces.webp.
//   node scripts/build-surface-art.mjs
// Kênh đỏ và xanh lá là pháp tuyến, xanh dương là sáng tối (128 là giữ nguyên màu). Thứ tự ô theo SURFACES trong src/data/surfaces.ts,
// và `surfaceMaterial.ts` đọc ảnh này. Muốn đổi dáng vân thì sửa công thức trong `HEIGHTS` rồi chạy lại.
import { writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';

const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  const url = await page.evaluate(draw);
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  await writeFile(new URL('../public/assets/surfaces.webp', import.meta.url), bytes);
  console.log(`Đã ghi surfaces.webp, ${Math.round(bytes.length / 1024)} KB`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. */
function draw() {
  const SIZE = 512;
  const hash = (x, y, seed) => {
    const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const wrap = (value, period) => ((value % period) + period) % period;
  /** Nhiễu mềm 0..1, lặp lại sau `px` và `py` ô. */
  const noise = (u, v, px, py, seed) => {
    const x = u * px, y = v * py;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i, j) => hash(wrap(x0 + i, px), wrap(y0 + j, py), seed);
    return (at(0, 0) * (1 - sx) + at(1, 0) * sx) * (1 - sy) + (at(0, 1) * (1 - sx) + at(1, 1) * sx) * sy;
  };
  const layers = (u, v, px, py, seed, count = 5) => {
    let sum = 0, weight = 0.5, total = 0;
    for (let i = 0; i < count; i++) {
      sum += noise(u, v, px << i, py << i, seed + i) * weight;
      total += weight;
      weight /= 2;
    }
    return sum / total;
  };
  /** Khoảng cách tới hai điểm rải gần nhất, lặp được. */
  const cells = (u, v, count, seed) => {
    const x = u * count, y = v * count;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    let first = 9, second = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = wrap(x0 + i, count), cy = wrap(y0 + j, count);
      const d = Math.hypot(x0 + i + hash(cx, cy, seed) - x, y0 + j + hash(cx, cy, seed + 1) - y);
      if (d < first) { second = first; first = d; id = hash(cx, cy, seed + 2); } else if (d < second) second = d;
    }
    return { first, edge: second - first, id };
  };
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /** Mỗi vân trả về [độ cao, sáng tối quanh 0], thớ của gỗ và rơm chạy theo v. */
  const HEIGHTS = [
    // Đá: mặt sần, vài đường nứt
    [(u, v) => { const bend = layers(u, v, 4, 4, 1) * 0.12; const crack = step(0, 0.06, cells(u + bend, v + bend, 4, 5).edge); const n = layers(u, v, 6, 6, 2, 6); return [n * 0.8 + crack * 0.22, (n - 0.5) * 0.7 + (crack - 1) * 0.3]; }, 9],
    // Gỗ: thớ dài lượn nhẹ
    [(u, v) => { const bend = layers(u, v, 3, 2, 7, 3) * 0.1; const grain = layers(u + bend, v, 26, 2, 3, 4); const ring = Math.abs(Math.sin((u + bend) * Math.PI * 12)); return [grain * 0.7 + ring * 0.12, (grain - 0.5) * 0.8 + (ring - 0.6) * 0.14]; }, 7],
    // Rơm: sợi mảnh chồng lên nhau
    [(u, v) => { const a = noise(u + Math.sin(v * 6.283) * 0.012, v, 70, 3, 4); const b = noise(u - Math.sin(v * 6.283) * 0.02, v, 44, 5, 9); const n = Math.max(a, b * 0.95); return [n, (n - 0.62) * 0.8]; }, 6],
    // Đất: mịn, lẫn sỏi nhỏ
    [(u, v) => { const n = layers(u, v, 5, 5, 11, 6); const { first, id } = cells(u, v, 22, 13); const pebble = id > 0.72 ? step(0.34, 0.1, first) : 0; return [n * 0.7 + pebble * 0.3, (n - 0.5) * 0.55 + pebble * (id - 0.8) * 1.6]; }, 7],
    // Cỏ: đám lá ngắn
    [(u, v) => { const a = noise(u + layers(u, v, 8, 8, 21, 2) * 0.08, v, 64, 20, 22); const b = noise(u, v + layers(u, v, 8, 8, 23, 2) * 0.08, 22, 58, 24); const n = Math.max(a, b); const wide = layers(u, v, 3, 3, 25, 3); return [n, (n - 0.66) * 0.6 + (wide - 0.5) * 0.5]; }, 5],
    // Lá: từng chùm nhỏ
    [(u, v) => { const c = cells(u + layers(u, v, 6, 6, 31, 2) * 0.05, v, 12, 32); return [1 - c.first, (0.42 - c.first) * 0.75 + (c.id - 0.5) * 0.3]; }, 9],
    // Vách đất: gần phẳng, loang nhẹ
    [(u, v) => { const n = layers(u, v, 4, 4, 41, 6); return [n * 0.6, (n - 0.5) * 0.45]; }, 5],
    // Nước: gợn tròn mềm
    [(u, v) => { const n = layers(u + layers(u, v, 3, 3, 51, 2) * 0.15, v, 5, 7, 52, 3); return [n, n - 0.5]; }, 10],
  ];
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE * HEIGHTS.length });
  const ctx = canvas.getContext('2d');
  HEIGHTS.forEach(([height, strength], index) => {
    const heights = new Float32Array(SIZE * SIZE), tones = new Float32Array(SIZE * SIZE);
    let mean = 0;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const [h, tone] = height(x / SIZE, y / SIZE);
      heights[y * SIZE + x] = h;
      tones[y * SIZE + x] = tone;
      mean += tone / (SIZE * SIZE);
    }
    const pixels = ctx.createImageData(SIZE, SIZE);
    const at = (x, y) => heights[wrap(y, SIZE) * SIZE + wrap(x, SIZE)];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y - 1) - at(x, y + 1)) * strength;
      const length = Math.hypot(nx, ny, 1);
      // Trừ trung bình để vân không làm cả mặt sáng lên hay tối đi.
      const tone = tones[y * SIZE + x] - mean;
      pixels.data.set([127.5 + 127.5 * nx / length, 127.5 + 127.5 * ny / length, 128 + 127 * Math.max(-1, Math.min(1, tone * 2)), 255], (y * SIZE + x) * 4);
    }
    ctx.putImageData(pixels, 0, index * SIZE);
  });
  return canvas.toDataURL('image/webp', 0.9);
}
