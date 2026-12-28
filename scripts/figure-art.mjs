// Xử lý hình cho các lệnh ghép sprite từ ảnh nền xanh lá: cắt ô, xoá nền, tạo nhịp thở từ một hình, ghép nửa trên của hình này với chân của hình kia.
// Dùng chung cho build-action-sheet.mjs và build-pose-sheet.mjs. Mã chạy trong trình duyệt, nên nạp bằng page.evaluate(installFigureArt)
// rồi gọi qua window.figureArt.

export function installFigureArt() {
  window.figureArt = { load, createCanvas, cutFigures, cutLooseFigures, breathe, graft };

  async function load(src) {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    return picture;
  }

  function createCanvas(w, h) {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }) };
  }

  /** Cắt từng ô, xoá nền và lấy khung bao của người. */
  function cutFigures(picture, cols, rows, count = cols * rows) {
    const w = Math.floor(picture.naturalWidth / cols);
    const h = Math.floor(picture.naturalHeight / rows);
    return Array.from({ length: count }, (_, index) => {
      const { canvas, ctx } = createCanvas(w, h);
      ctx.drawImage(picture, (index % cols) * w, Math.floor(index / cols) * h, w, h, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h);
      removeGreen(pixels.data);
      const box = keepLargest(pixels.data, w, h);
      if (box.left === 0 || box.top === 0 || box.right === w || box.bottom === h) throw new Error(`Cell ${index + 1} touches its edge`);
      ctx.putImageData(pixels, 0, 0);
      return { canvas, pixels, box };
    });
  }

  /**
   * Như `cutFigures`, cho hình có món rời khỏi người (viên châu lơ lửng) hoặc vũ khí lấn sang ô bên. Tìm các mảng liền trên cả ảnh,
   * mảng đủ to và đục thì thuộc về ô chứa tâm của nó. Dấu mờ trên nền không có điểm đục nên bị bỏ. Canvas mỗi ô có thêm lề `pad` hai bên.
   */
  function cutLooseFigures(picture, cols, rows, count = cols * rows) {
    const W = picture.naturalWidth;
    const H = picture.naturalHeight;
    const cellWidth = Math.floor(W / cols);
    const h = Math.floor(H / rows);
    const pad = Math.round(cellWidth / 4);
    const full = createCanvas(W, H).ctx;
    full.drawImage(picture, 0, 0);
    const rgba = full.getImageData(0, 0, W, H).data;
    removeGreen(rgba);
    const seen = new Uint8Array(W * H);
    const cells = Array.from({ length: cols * rows }, () => []);
    for (let start = 0; start < seen.length; start++) {
      if (seen[start] || rgba[start * 4 + 3] < 20) continue;
      const blob = [start];
      seen[start] = 1;
      let solid = 0;
      let sumX = 0;
      let sumY = 0;
      for (let i = 0; i < blob.length; i++) {
        const p = blob[i];
        const x = p % W;
        if (rgba[p * 4 + 3] >= 200) solid++;
        sumX += x;
        sumY += (p - x) / W;
        for (const next of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
          if (next < 0 || next >= seen.length || seen[next] || rgba[next * 4 + 3] < 20) continue;
          seen[next] = 1;
          blob.push(next);
        }
      }
      if (solid < 600) continue;
      const col = Math.min(cols - 1, Math.floor(sumX / blob.length / cellWidth));
      const row = Math.min(rows - 1, Math.floor(sumY / blob.length / h));
      cells[row * cols + col].push(blob);
    }
    return cells.slice(0, count).map((blobs, index) => {
      if (blobs.length === 0) throw new Error(`Cell ${index + 1} is empty`);
      const w = cellWidth + pad * 2;
      const { canvas, ctx } = createCanvas(w, h);
      const pixels = ctx.createImageData(w, h);
      const originX = (index % cols) * cellWidth - pad;
      const originY = Math.floor(index / cols) * h;
      const box = { left: w, top: h, right: 0, bottom: 0 };
      for (const blob of blobs) {
        for (const p of blob) {
          const x = (p % W) - originX;
          const y = Math.floor(p / W) - originY;
          if (x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1) throw new Error(`Cell ${index + 1} reaches too far outside its cell`);
          pixels.data.set(rgba.subarray(p * 4, p * 4 + 4), (y * w + x) * 4);
          if (rgba[p * 4 + 3] < 128) continue;
          box.left = Math.min(box.left, x);
          box.right = Math.max(box.right, x + 1);
          box.top = Math.min(box.top, y);
          box.bottom = Math.max(box.bottom, y + 1);
        }
      }
      ctx.putImageData(pixels, 0, 0);
      return { canvas, pixels, box, pad, cellWidth };
    });
  }

  /** Các khung thở của một hình đứng. Mỗi điểm lấy màu từ chỗ hơi lệch trong hình gốc, nên nét vẽ không rung giữa các khung. */
  function breathe({ pixels: { data: source, width: w, height: h }, box }, { frames: count, chest, hem, breath: depth, tail }) {
    const boxW = box.right - box.left;
    const boxH = box.bottom - box.top;
    const ease = (from, to, value) => {
      const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
      return t * t * (3 - 2 * t);
    };
    return Array.from({ length: count }, (_, frame) => {
      const phase = (frame / count) * Math.PI * 2;
      const { canvas, ctx } = createCanvas(w, h);
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h - 1; y++) {
        const v = (y - box.top) / boxH;
        const lift = depth * Math.sin(phase) * (1 - ease(chest, hem, v));
        for (let x = 0; x < w - 1; x++) {
          const u = (x - box.left) / boxW;
          const loose = v > tail.top && v < tail.bottom ? ease(0, tail.length, tail.x - u) * ease(tail.top, tail.top + 0.022, v) : 0;
          const fromX = x + loose * tail.sway[0] * Math.sin(phase - 1.1) * boxH;
          const fromY = y + (lift + loose * tail.sway[1] * Math.sin(phase - 0.7 - loose)) * boxH;
          blend(source, image.data, w, h, fromX, fromY, (y * w + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
      return canvas;
    });
  }

  /**
   * Lấy một phần của `top` đặt lên `base`, hai hình cùng dáng người. `side` là "above", "below" (trên, dưới đường cắt) hoặc "left" (bên trái).
   * Đường cắt chạy trong dải `band` (theo cạnh ô), tự lách qua những điểm hai hình giống nhau nhất nên không thấy mối nối.
   */
  function graft(base, top, { side, band }) {
    const { width: w, height: h } = base.pixels;
    const isLevel = side !== 'left';
    const across = isLevel ? w : h; // Đường cắt đi hết chiều này.
    const depth = isLevel ? h : w;
    const from = Math.round(band[0] * depth);
    const to = Math.round(band[1] * depth);
    const [dx, dy] = align(base.pixels, top.pixels, base.box);
    const at = (along, deep) => (isLevel ? [along, deep] : [deep, along]);
    const gap = (x, y) => {
      const sx = x - dx;
      const sy = y - dy;
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return 0;
      return difference(base.pixels.data, (y * w + x) * 4, top.pixels.data, (sy * w + sx) * 4);
    };
    // Quy hoạch động: đường rẻ nhất từ đầu này sang đầu kia, mỗi bước lệch tối đa REACH pixel.
    const REACH = 3;
    const size = to - from;
    let cost = new Float64Array(size);
    const back = [];
    for (let along = 0; along < across; along++) {
      const next = new Float64Array(size);
      const steps = new Int16Array(size);
      for (let i = 0; i < size; i++) {
        let best = i;
        for (let j = Math.max(0, i - REACH); j <= Math.min(size - 1, i + REACH); j++) if (cost[j] + Math.abs(j - i) < cost[best] + Math.abs(best - i)) best = j;
        next[i] = cost[best] + Math.abs(best - i) + gap(...at(along, from + i));
        steps[i] = best;
      }
      cost = next;
      back.push(steps);
    }
    let spot = cost.indexOf(Math.min(...cost));
    const { canvas, ctx } = createCanvas(w, h);
    const image = new ImageData(new Uint8ClampedArray(base.pixels.data), w, h);
    for (let along = across - 1; along >= 0; along--) {
      const edge = from + spot;
      for (let deep = side === 'below' ? edge : 0; deep < (side === 'below' ? depth : edge); deep++) {
        const [x, y] = at(along, deep);
        const target = (y * w + x) * 4;
        const isInside = x - dx >= 0 && y - dy >= 0 && x - dx < w && y - dy < h;
        const source = ((y - dy) * w + x - dx) * 4;
        for (let c = 0; c < 4; c++) image.data[target + c] = isInside ? top.pixels.data[source + c] : 0;
      }
      spot = back[along][spot];
    }
    ctx.putImageData(image, 0, 0);
    return { canvas, pixels: image, box: base.box };
  }

  /** Độ lệch làm thân trên của hai hình trùng nhau nhất. */
  function align({ data: a, width: w }, { data: b }, box) {
    const top = box.top + 100;
    const bottom = Math.round(box.top + (box.bottom - box.top) * 0.5);
    let best = { cost: Infinity, shift: [0, 0] };
    for (let dy = -8; dy <= 8; dy++) {
      for (let dx = -8; dx <= 8; dx++) {
        let cost = 0;
        for (let y = top; y < bottom; y += 3) {
          for (let x = box.left + 10; x < box.right - 10; x += 3) cost += difference(a, (y * w + x) * 4, b, ((y - dy) * w + x - dx) * 4);
        }
        if (cost < best.cost) best = { cost, shift: [dx, dy] };
      }
    }
    return best.shift;
  }

  function difference(a, i, b, j) {
    const p = a[i + 3] / 255;
    const q = b[j + 3] / 255;
    return Math.abs(a[i] * p - b[j] * q) + Math.abs(a[i + 1] * p - b[j + 1] * q) + Math.abs(a[i + 2] * p - b[j + 2] * q) + Math.abs(a[i + 3] - b[j + 3]);
  }

  /** Lấy màu ở một điểm lẻ, trộn bốn điểm quanh nó theo độ đục để viền không bị tối. */
  function blend(source, target, w, h, x, y, at) {
    const left = Math.floor(x);
    const top = Math.floor(y);
    if (left < 0 || top < 0 || left >= w - 1 || top >= h - 1) return;
    const fx = x - left;
    const fy = y - top;
    let red = 0;
    let green = 0;
    let blue = 0;
    let alpha = 0;
    for (let corner = 0; corner < 4; corner++) {
      const dx = corner & 1;
      const dy = corner >> 1;
      const p = ((top + dy) * w + left + dx) * 4;
      const weight = source[p + 3] * (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy);
      red += source[p] * weight;
      green += source[p + 1] * weight;
      blue += source[p + 2] * weight;
      alpha += weight;
    }
    if (alpha <= 0) return;
    target[at] = red / alpha;
    target[at + 1] = green / alpha;
    target[at + 2] = blue / alpha;
    target[at + 3] = alpha;
  }

  /** Cùng công thức với build-enemy-sheet.mjs: nền là phần xanh lá trội hơn đỏ và xanh dương, viền pha được trả lại màu. */
  function removeGreen(rgba) {
    for (let i = 0; i < rgba.length; i += 4) {
      const excess = rgba[i + 1] - Math.max(rgba[i], rgba[i + 2]);
      if (excess <= 0) continue;
      const alpha = 1 - Math.min(1, Math.max(0, (excess - 25) / 130));
      if (alpha > 0) {
        rgba[i] = Math.min(255, rgba[i] / alpha);
        rgba[i + 2] = Math.min(255, rgba[i + 2] / alpha);
      }
      rgba[i + 1] = Math.min(rgba[i + 1], Math.max(rgba[i], rgba[i + 2]));
      rgba[i + 3] = Math.round(alpha * 255);
    }
  }

  /** Chỉ giữ mảng liền lớn nhất, tức nhân vật, và trả về khung bao của nó. Vết lẻ trên nền bị xoá. */
  function keepLargest(rgba, width, rowCount) {
    const labels = new Int32Array(width * rowCount);
    const isInk = (p) => rgba[p * 4 + 3] >= 20;
    let count = 0;
    let best = { label: 0, size: 0 };
    for (let start = 0; start < labels.length; start++) {
      if (labels[start] || !isInk(start)) continue;
      const label = ++count;
      const stack = [start];
      labels[start] = label;
      let size = 0;
      while (stack.length > 0) {
        const p = stack.pop();
        size++;
        const x = p % width;
        for (const next of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
          if (next < 0 || next >= labels.length || labels[next] || !isInk(next)) continue;
          labels[next] = label;
          stack.push(next);
        }
      }
      if (size > best.size) best = { label, size };
    }
    if (best.size === 0) throw new Error('A cell is empty');
    const box = { left: width, top: rowCount, right: 0, bottom: 0 };
    for (let p = 0; p < labels.length; p++) {
      if (labels[p] !== best.label) {
        rgba[p * 4 + 3] = 0;
        continue;
      }
      if (rgba[p * 4 + 3] < 128) continue;
      const x = p % width;
      const y = (p - x) / width;
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x + 1);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y + 1);
    }
    return box;
  }
}
