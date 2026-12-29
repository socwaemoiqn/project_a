// Tách nền xanh lá của các ảnh vật trong trận Triệu Khôi (phi kiếm, cự kiếm, trấn phù), cắt sát và xuất webp.
//   node scripts/build-boss-props.mjs     raw_sprites/trieu_khoi_<tên>.png  ra public/assets/effects/trieu_khoi/<tên>.webp
// Game dùng các ảnh này ở SwordBatch.ts và BossSwordArt.ts, thiếu ảnh thì tự vẽ bằng canvas. Phần tách nền ở figure-art.mjs.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';
import { installFigureArt } from './figure-art.mjs';

/** Cạnh dài nhất của ảnh xuất ra, tính bằng pixel. */
const PROPS = { phi_kiem: 512, cu_kiem: 1024, tran_phu: 384 };
const out = new URL('../public/assets/effects/trieu_khoi/', import.meta.url);

await mkdir(out, { recursive: true });
const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  await page.evaluate(installFigureArt);
  for (const [name, side] of Object.entries(PROPS)) {
    const source = await readFile(new URL(`../raw_sprites/trieu_khoi_${name}.png`, import.meta.url));
    const url = await page.evaluate(async ({ image, side }) => {
      const { load, createCanvas, cutLooseFigures } = window.figureArt;
      const [{ canvas, box }] = cutLooseFigures(await load(image), 1, 1);
      const width = box.right - box.left;
      const height = box.bottom - box.top;
      const ratio = side / Math.max(width, height);
      const result = createCanvas(Math.round(width * ratio), Math.round(height * ratio));
      result.ctx.imageSmoothingQuality = 'high';
      result.ctx.drawImage(canvas, box.left, box.top, width, height, 0, 0, result.canvas.width, result.canvas.height);
      return result.canvas.toDataURL('image/webp', 0.92);
    }, { image: `data:image/png;base64,${source.toString('base64')}`, side });
    await writeFile(new URL(`${name}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
    console.log(`Đã ghi ${name}.webp`);
  }
} finally {
  await close();
}
