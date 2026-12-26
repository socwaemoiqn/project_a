// Cắt ảnh Thanh Mộc Giao Long thành các phần rời: thân và vây trải thẳng để lặp lại được, đầu, chân, mây, Long Châu.
//   node scripts/build-dragon-art.mjs
// Đọc raw_sprites/thanh_moc_giao_long.png (nền trắng, thân vẽ cong) và ghi vào public/assets/enemies/thanh_moc_giao_long/.
// Các toạ độ bên dưới đo tay trên đúng ảnh đó, tính bằng pixel. Có ảnh vẽ riêng từng phần thì thay script này.
// `src/engine/entities/SerpentDragon.ts` ghép các phần lại; số đo của từng phần nằm trong src/data/serpentDragon.ts.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';

/** Ảnh xuất ra nhỏ hơn ảnh gốc chừng này lần. Thân dày 215 px trong ảnh gốc. */
const SCALE = 0.55;

const LAYOUT = {
  scale: SCALE,
  /** Đường lưng và đường bụng của khúc thân, từ đầu bên trái (phía đầu rồng) sang phải. */
  back: [[998, 306], [1050, 298], [1100, 291], [1200, 281], [1300, 277], [1350, 279], [1400, 291], [1500, 325], [1596, 364]],
  belly: [[1022, 516], [1100, 509], [1200, 496], [1270, 494], [1330, 500], [1400, 519], [1500, 556], [1552, 578]],
  thickness: 215,
  length: 583,
  fin: 78,
  head: { box: [0, 40, 840, 680], erase: [
    [60, 322], [182, 318], [155, 372], [212, 332], [292, 312], [300, 332], [258, 342], [325, 362], [206, 400], [292, 410], [258, 452],
    [332, 482], [348, 490], [318, 545], [140, 560], [60, 500],
  ] },
  leg: { box: [400, 1080, 400, 420], keep: [
    [112, 78], [125, 56], [160, 45], [190, 52], [207, 76], [224, 106], [247, 146], [270, 184], [308, 170], [302, 194], [324, 212], [296, 236],
    [286, 262], [250, 264], [200, 296], [198, 366], [140, 396], [55, 392], [18, 342], [38, 246], [90, 212], [146, 172], [150, 160], [124, 130], [111, 100],
  ] },
  cloud: { box: [30, 1750, 840, 350] },
  orb: { box: [1040, 1620, 520, 620], ball: [1295, 1971, 128] },
};

const source = await readFile(new URL('../raw_sprites/thanh_moc_giao_long.png', import.meta.url));
const folder = new URL('../public/assets/enemies/thanh_moc_giao_long/', import.meta.url);
const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  const parts = await page.evaluate(cutParts, { image: `data:image/png;base64,${source.toString('base64')}`, layout: LAYOUT });
  await mkdir(folder, { recursive: true });
  for (const [name, { url, width, height }] of Object.entries(parts)) {
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    await writeFile(new URL(`${name}.webp`, folder), bytes);
    console.log(`${name}.webp: ${width} x ${height}, ${Math.round(bytes.length / 1024)} KB`);
  }
} finally {
  await close();
}

/** Chạy trong trình duyệt. */
async function cutParts({ image, layout }) {
  const picture = new Image();
  picture.src = image;
  await picture.decode();
  const createCanvas = (width, height) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width), height: Math.round(height) });
    return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }) };
  };
  const finish = (canvas) => {
    const out = createCanvas(canvas.width * layout.scale, canvas.height * layout.scale);
    out.ctx.imageSmoothingQuality = 'high';
    out.ctx.drawImage(canvas, 0, 0, out.canvas.width, out.canvas.height);
    return { url: out.canvas.toDataURL('image/webp', 0.92), width: out.canvas.width, height: out.canvas.height };
  };
  const crop = ([x, y, width, height]) => {
    const part = createCanvas(width, height);
    part.ctx.drawImage(picture, -x, -y);
    return part;
  };
  const trace = (ctx, points) => {
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
  };
  /** Xoá nền trắng loang từ mép ảnh vào, nên bờm trắng có viền tối bao quanh vẫn còn. */
  const clearBackground = ({ canvas: { width, height }, ctx }, isGlobal = false) => {
    const pixels = ctx.getImageData(0, 0, width, height);
    const { data } = pixels;
    const isPale = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 205;
    const seen = new Uint8Array(width * height);
    const stack = [];
    for (let i = 0; i < width * height; i++) {
      const x = i % width;
      if (x === 0 || x === width - 1 || i < width || i >= width * (height - 1) || (isGlobal && data[i * 4] > 246)) stack.push(i);
    }
    while (stack.length > 0) {
      const i = stack.pop();
      if (seen[i] || !isPale(i)) continue;
      seen[i] = 1;
      data[i * 4 + 3] = 0;
      const x = i % width;
      if (x > 0) stack.push(i - 1);
      if (x < width - 1) stack.push(i + 1);
      if (i >= width) stack.push(i - width);
      if (i < width * (height - 1)) stack.push(i + width);
    }
    ctx.putImageData(pixels, 0, 0);
  };

  const head = crop(layout.head.box);
  clearBackground(head);
  head.ctx.globalCompositeOperation = 'destination-out';
  trace(head.ctx, layout.head.erase);
  head.ctx.fill();

  const leg = crop(layout.leg.box);
  clearBackground(leg, true);
  leg.ctx.globalCompositeOperation = 'destination-in';
  trace(leg.ctx, layout.leg.keep);
  leg.ctx.fill();

  const cloud = crop(layout.cloud.box);
  clearBackground(cloud);

  // Quầng sáng pha với nền trắng: tách lại độ trong suốt từ kênh tối nhất, riêng lòng viên châu thì giữ đặc.
  const orb = crop(layout.orb.box);
  const [ballX, ballY, ballRadius] = layout.orb.ball;
  const glow = orb.ctx.getImageData(0, 0, orb.canvas.width, orb.canvas.height);
  for (let i = 0; i < glow.data.length; i += 4) {
    const at = i / 4;
    const x = (at % orb.canvas.width) + layout.orb.box[0] - ballX;
    const y = Math.floor(at / orb.canvas.width) + layout.orb.box[1] - ballY;
    if (Math.hypot(x, y) < ballRadius) continue;
    const alpha = 1 - Math.min(glow.data[i], glow.data[i + 1], glow.data[i + 2]) / 255;
    for (let c = 0; c < 3 && alpha > 0; c++) glow.data[i + c] = Math.max(0, (glow.data[i + c] - 255 * (1 - alpha)) / alpha);
    glow.data[i + 3] = alpha < 0.04 ? 0 : alpha * 255;
  }
  orb.ctx.putImageData(glow, 0, 0);

  // Thân: lấy mẫu dọc theo các đường nối lưng với bụng, để khúc cong thành dải thẳng.
  const whole = crop([0, 0, picture.naturalWidth, picture.naturalHeight]);
  clearBackground(whole);
  const { data } = whole.ctx.getImageData(0, 0, whole.canvas.width, whole.canvas.height);
  const along = (points, t) => {
    const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    let rest = t * lengths.reduce((sum, length) => sum + length, 0);
    let i = 0;
    while (i < lengths.length - 1 && rest > lengths[i]) rest -= lengths[i++];
    const share = rest / lengths[i];
    return [0, 1].map((axis) => points[i][axis] + (points[i + 1][axis] - points[i][axis]) * share);
  };
  const { thickness, length, fin } = layout;
  const strip = createCanvas(length, fin + thickness);
  const straight = strip.ctx.createImageData(length, fin + thickness);
  for (let x = 0; x < length; x++) {
    const top = along(layout.back, x / (length - 1));
    const bottom = along(layout.belly, x / (length - 1));
    for (let y = 0; y < fin + thickness; y++) {
      const v = (y - fin) / (thickness - 1);
      const px = top[0] + (bottom[0] - top[0]) * v;
      const py = top[1] + (bottom[1] - top[1]) * v;
      const x0 = Math.floor(px);
      const y0 = Math.floor(py);
      const out = (y * length + x) * 4;
      const sum = [0, 0, 0, 0];
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const weight = (dx ? px - x0 : 1 - px + x0) * (dy ? py - y0 : 1 - py + y0);
        const from = ((y0 + dy) * whole.canvas.width + x0 + dx) * 4;
        const alpha = data[from + 3] * weight;
        for (let c = 0; c < 3; c++) sum[c] += data[from + c] * alpha;
        sum[3] += alpha;
      }
      for (let c = 0; c < 3; c++) straight.data[out + c] = sum[3] > 0 ? sum[c] / sum[3] : 0;
      straight.data[out + 3] = sum[3];
    }
  }
  // Tìm chỗ cắt hai đầu giống nhau nhất, rồi hoà một quãng ngắn để lặp lại không thấy đường nối.
  const BLEND = 26;
  let best = { score: Infinity, from: 0, to: length };
  for (let from = 0; from < 110; from += 2) {
    for (let to = length - BLEND - 110; to < length - BLEND; to += 2) {
      let score = 0;
      for (let y = 20; y < fin + thickness; y += 3) {
        for (let x = 0; x < BLEND; x += 2) {
          const a = (y * length + from + x) * 4;
          const b = (y * length + to + x) * 4;
          for (let c = 0; c < 4; c++) score += Math.abs(straight.data[a + c] - straight.data[b + c]);
        }
      }
      if (score < best.score) best = { score, from, to };
    }
  }
  const width = best.to - best.from;
  const tile = strip.ctx.createImageData(width, fin + thickness);
  for (let y = 0; y < fin + thickness; y++) {
    for (let x = 0; x < width; x++) {
      const out = (y * width + x) * 4;
      const a = (y * length + best.from + x) * 4;
      const b = (y * length + best.to + x) * 4;
      const share = x < BLEND ? x / BLEND : 1;
      for (let c = 0; c < 4; c++) tile.data[out + c] = straight.data[a + c] * share + (share < 1 ? straight.data[b + c] * (1 - share) : 0);
      if (y >= fin) tile.data[out + 3] = 255;
    }
  }
  const cut = (y, height) => {
    const part = createCanvas(width, height);
    part.ctx.putImageData(tile, 0, -y);
    return part.canvas;
  };
  return {
    body: finish(cut(fin, thickness)), fin: finish(cut(0, fin)), head: finish(head.canvas), leg: finish(leg.canvas),
    cloud: finish(cloud.canvas), orb: finish(orb.canvas),
  };
}
