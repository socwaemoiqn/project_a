// Đưa ảnh mặt đất vẽ tay (vd ảnh tạo bằng Gemini) vào sân: cắt vuông, làm liền mép để lặp được, và hoà vành nền đá cổ vào nền cỏ.
//   node scripts/build-ground-art.mjs <sân> tile <ảnh>        ghi public/assets/arenas/<sân>/tile.jpg (1024 px, phủ 11 đơn vị)
//   node scripts/build-ground-art.mjs <sân> medallion <ảnh>   ghi medallion.jpg (640 px), làm sau tile
// `arenaModel.ts` đọc hai ảnh này. Ảnh đúng chỉ số TILE ở đó và `medallionRadius` trong arenas.ts (hiện đúng cho rung_thon).
import { readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';

/** Một ô sàn phủ bao nhiêu đơn vị world (TILE_SIZE trong arenaModel.ts), và bán kính nền đá cổ của từng sân. */
const TILE_UNITS = 11;
const MEDALLION_RADIUS = { rung_thon: 3.4, dang_gia: 3.4, quyet_minh_coc: 3.6, phuong_thi: 3.4 };
/** Đường kính trận đồ chiếm bao nhiêu phần ảnh vẽ. Ảnh được cắt lại cho vành đá gần chạm mép. */
const DRAWN = { rung_thon: 0.96, dang_gia: 0.81, quyet_minh_coc: 0.9, phuong_thi: 0.85 };
/** Nhân vào màu ảnh vẽ (đỏ, lục, lam). Sân có nắng riêng nên ảnh phải tối hơn lúc vẽ, để nhân vật và vùng cảnh báo vẫn nổi. */
const GAIN = {
  rung_thon: { tile: [0.68, 0.76, 0.76], medallion: [0.7, 0.78, 0.8] },
  dang_gia: { tile: [0.98, 0.98, 1.06], medallion: [0.86, 0.86, 0.92] },
  quyet_minh_coc: { tile: [0.5, 0.55, 0.62], medallion: [0.56, 0.6, 0.68] },
  phuong_thi: { tile: [1.02, 1, 0.98], medallion: [1, 0.98, 0.96] },
};

const [arena, kind, input] = process.argv.slice(2);
if (!MEDALLION_RADIUS[arena] || !['tile', 'medallion'].includes(kind) || !input) {
  console.error('Cách dùng: node scripts/build-ground-art.mjs <rung_thon|dang_gia|quyet_minh_coc|phuong_thi> <tile|medallion> <ảnh>');
  process.exit(1);
}
const folder = new URL(`../public/assets/arenas/${arena}/`, import.meta.url);
const dataUrl = async (path) => `data:image/*;base64,${(await readFile(path)).toString('base64')}`;

const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  const url = await page.evaluate(build, {
    kind,
    source: await dataUrl(input),
    floor: kind === 'medallion' ? await dataUrl(new URL('tile.jpg', folder)) : null,
    span: (MEDALLION_RADIUS[arena] * 2) / TILE_UNITS,
    gain: GAIN[arena][kind],
    crop: kind === 'medallion' ? Math.min(1, DRAWN[arena] / 0.96) : 1,
  });
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  await writeFile(new URL(`${kind}.jpg`, folder), bytes);
  console.log(`Đã ghi ${arena}/${kind}.jpg, ${Math.round(bytes.length / 1024)} KB`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. */
async function build({ kind, source, floor, span, gain, crop: inner }) {
  const load = async (url) => createImageBitmap(await (await fetch(url)).blob());
  const size = kind === 'tile' ? 1024 : 640;
  const canvas = () => Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true });
  /** Vẽ phần vuông ở giữa ảnh. */
  const square = (ctx, image) => {
    const side = Math.min(image.width, image.height) * inner;
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
    return ctx.getImageData(0, 0, size, size);
  };
  const ctx = canvas();
  const result = square(ctx, await load(source));
  const pixels = result.data;
  for (let at = 0; at < pixels.length; at += 4) for (let c = 0; c < 3; c++) pixels[at + c] *= gain[c];
  const smooth = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
  if (kind === 'tile') {
    // Trộn với chính nó lệch nửa ô: gần mép thì lấy bản lệch (vốn liền mạch ở đó), ở giữa thì lấy bản gốc.
    const original = pixels.slice();
    const half = size / 2;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y) / size;
      const keep = smooth(edge / 0.16);
      const at = (y * size + x) * 4;
      const other = (((y + half) % size) * size + ((x + half) % size)) * 4;
      for (let c = 0; c < 3; c++) pixels[at + c] = original[at + c] * keep + original[other + c] * (1 - keep);
    }
  } else {
    // Tâm sân trùng tâm ô sàn, nên vành ngoài hoà vào đúng đám cỏ nằm dưới nó.
    const base = canvas();
    const tile = await load(floor);
    const crop = tile.width * span;
    base.drawImage(tile, (tile.width - crop) / 2, (tile.height - crop) / 2, crop, crop, 0, 0, size, size);
    const under = base.getImageData(0, 0, size, size).data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const radius = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const fade = smooth((radius - 0.91) / 0.07);
      const at = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) pixels[at + c] = pixels[at + c] * (1 - fade) + under[at + c] * fade;
    }
  }
  ctx.putImageData(result, 0, 0);
  return ctx.canvas.toDataURL('image/jpeg', 0.86);
}
