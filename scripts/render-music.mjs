// Tạo các file nhạc nền trong public/assets/music/ từ scripts/music/. Chạy bằng `npm run music` sau khi sửa bản nhạc hoặc nhạc cụ.
// Thêm tên bản để chỉ tạo bản đó, ví dụ `npm run music -- stage`. Cần Edge hoặc Chrome, vì trình duyệt lo phần tính và nén.
import { mkdirSync, writeFileSync } from 'node:fs';
import { openBrowser } from './browser.mjs';

const OUTPUT = new URL('../public/assets/music/', import.meta.url);
const names = process.argv.slice(2);
const ids = names.length > 0 ? names : ['menu', 'stage', 'boss'];

const { browser, address, close } = await openBrowser();
try {
  mkdirSync(OUTPUT, { recursive: true });
  await Promise.all(ids.map(async (id) => {
    const page = await browser.newPage();
    // Một trang trống cùng địa chỉ, để import được module mà không phải mở game.
    await page.goto(`${address}package.json`);
    const url = await page.evaluate(async (name) => (await import('/scripts/music/render.ts')).renderMusic(name), id);
    const bytes = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    writeFileSync(new URL(`${id}.aac`, OUTPUT), bytes);
    console.log(`${id}.aac: ${Math.round(bytes.length / 1024)} KB`);
  }));
} finally {
  await close();
}
