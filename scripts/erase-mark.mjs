// Xoá dấu sao mờ của công cụ tạo ảnh: chép mảng ảnh ngay bên trái đè lên chỗ có dấu, mép hoà mềm.
//   node scripts/erase-mark.mjs <ảnh vào> <ảnh ra .png> <x> <y>
// x, y là tâm dấu, tính theo phần bề ngang và bề cao (0..1). Chạy trước build-ground-art.mjs hoặc build-story-art.mjs.
import { readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';

const [input, output, x, y] = process.argv.slice(2);
if (!input || !output || !(Number(x) > 0) || !(Number(y) > 0)) {
  console.error('Cách dùng: node scripts/erase-mark.mjs <ảnh vào> <ảnh ra .png> <x 0..1> <y 0..1>');
  process.exit(1);
}
const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  const url = await page.evaluate(erase, { source: `data:image/png;base64,${(await readFile(input)).toString('base64')}`, x: Number(x), y: Number(y) });
  await writeFile(output, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`Đã ghi ${output}`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. */
async function erase({ source, x, y }) {
  const image = await createImageBitmap(await (await fetch(source)).blob());
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
  const ctx = make(image.width, image.height);
  ctx.drawImage(image, 0, 0);
  const radius = Math.round(Math.min(image.width, image.height) * 0.05);
  const [cx, cy] = [x * image.width, y * image.height];
  const patch = make(radius * 2, radius * 2);
  patch.drawImage(image, cx - radius * 3.2, cy - radius, radius * 2, radius * 2, 0, 0, radius * 2, radius * 2);
  const fade = patch.createRadialGradient(radius, radius, radius * 0.7, radius, radius, radius);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, '#0000');
  patch.globalCompositeOperation = 'destination-in';
  patch.fillStyle = fade;
  patch.fillRect(0, 0, radius * 2, radius * 2);
  ctx.drawImage(patch.canvas, cx - radius, cy - radius);
  return ctx.canvas.toDataURL('image/png');
}
