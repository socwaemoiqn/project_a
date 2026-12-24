/**
 * @file Vẽ pixel art con rồng của Giáng Long Chưởng: đầu, đốt thân lặp lại, chân, đuôi và quầng sáng.
 * Chỉ tạo hình; `DragonSystem` ghép lại và cho rồng bay.
 */
import * as THREE from 'three';
import { configurePixelTexture } from '../core/AssetRegistry';

type Point = readonly [x: number, y: number];

const OUTLINE = '#06302f';
const DEEP = '#0b6a5c';
const JADE = '#17a583';
const LIGHT = '#5ff0be';
const BELLY = '#fff0b8';
const BELLY_SHADE = '#e0b45a';
const GOLD = '#ffc53d';
const GOLD_LIGHT = '#fff2a8';
const MANE = '#ff8a2b';
const WHITE = '#ffffff';
const MOUTH = '#a3202f';

/** Cỡ ảnh thân rồng: một đốt vảy lặp lại dọc thân, lưng ở trên và bụng ở dưới. */
const BODY = { width: 24, height: 22 } as const;

/** Vẽ hình khối theo từng pixel, không khử răng cưa, để ra nét pixel art. */
class PixelCanvas {
  readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D | null;

  constructor(private readonly width: number, private readonly height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');
  }

  dot(x: number, y: number, color: string): void {
    if (!this.ctx) return;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  polygon(points: readonly Point[], color: string): void {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) if (isInside(points, x + 0.5, y + 0.5)) this.dot(x, y, color);
    }
  }

  /** Đường gấp khúc dày một pixel, dùng cho râu. */
  line(points: readonly Point[], color: string): void {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1];
      const [bx, by] = points[i];
      const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)));
      for (let step = 0; step <= steps; step++) {
        this.dot(ax + ((bx - ax) * step) / steps, ay + ((by - ay) * step) / steps, color);
      }
    }
  }

  /** Viền tối quanh mọi thứ đã vẽ. Hình phải cách mép ảnh ít nhất một pixel. */
  outline(color: string): void {
    if (!this.ctx) return;
    const { data } = this.ctx.getImageData(0, 0, this.width, this.height);
    const isFilled = (x: number, y: number): boolean =>
      x >= 0 && y >= 0 && x < this.width && y < this.height && data[(y * this.width + x) * 4 + 3] > 0;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (isFilled(x, y)) continue;
        if (isFilled(x - 1, y) || isFilled(x + 1, y) || isFilled(x, y - 1) || isFilled(x, y + 1)) this.dot(x, y, color);
      }
    }
  }
}

function isInside(points: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Hình một bộ phận rồng, quay sang phải. Cổ nối vào thân tại `joint`, tính bằng pixel từ góc trên bên trái. */
export interface DragonPart {
  texture: THREE.Texture;
  width: number;
  height: number;
  joint: Point;
}

const toPart = ({ canvas }: PixelCanvas, joint: Point): DragonPart => ({
  texture: configurePixelTexture(new THREE.CanvasTexture(canvas)),
  width: canvas.width,
  height: canvas.height,
  joint,
});

/** Đầu rồng há miệng: bờm lửa, sừng hươu, râu dài và răng nanh. */
export function paintDragonHead(): DragonPart {
  const p = new PixelCanvas(66, 52);
  // Bờm bay ngược ra sau, vẽ trước để nằm dưới hộp sọ.
  p.polygon([[24, 14], [10, 8], [16, 16], [3, 17], [13, 22], [1, 27], [13, 30], [4, 38], [18, 36], [14, 45], [30, 36], [30, 18]], MANE);
  p.polygon([[26, 18], [14, 14], [19, 20], [9, 22], [18, 26], [8, 31], [19, 32], [14, 38], [28, 34]], GOLD);
  // Hàm dưới và khoang miệng.
  p.polygon([[26, 30], [40, 33], [54, 41], [52, 45], [42, 44], [30, 40], [22, 36]], DEEP);
  p.polygon([[28, 36], [40, 40], [51, 44], [42, 44], [30, 40]], BELLY_SHADE);
  p.polygon([[34, 29], [58, 31], [52, 40], [40, 34]], MOUTH);
  // Hộp sọ và mõm trên.
  p.polygon([[14, 24], [24, 14], [34, 13], [41, 18], [52, 19], [59, 16], [63, 20], [63, 27], [58, 31], [44, 30], [34, 33], [24, 37], [14, 34]], JADE);
  p.polygon([[24, 14], [34, 13], [41, 18], [52, 19], [59, 16], [62, 19], [52, 22], [40, 21], [32, 17], [22, 19]], LIGHT);
  p.polygon([[16, 31], [28, 30], [34, 33], [24, 37], [14, 34]], DEEP);
  // Vây má.
  p.polygon([[24, 24], [14, 26], [20, 28], [13, 33], [24, 32], [29, 29]], GOLD);
  p.polygon([[25, 26], [19, 27], [24, 30]], GOLD_LIGHT);
  // Sừng.
  p.polygon([[29, 15], [25, 7], [13, 2], [19, 7], [22, 11], [24, 17]], GOLD);
  p.polygon([[25, 8], [28, 1], [29, 8]], GOLD);
  p.line([[26, 13], [23, 8], [17, 4]], GOLD_LIGHT);
  // Răng.
  for (const x of [41, 46, 51, 57]) p.polygon([[x, 30], [x + 3, 30], [x + 1.5, x === 57 ? 37 : 34]], WHITE);
  for (const [x, y] of [[43, 38], [49, 41]] as const) p.polygon([[x, y], [x + 3, y + 1], [x + 1, y - 4]], WHITE);
  // Mắt sáng dưới mày rậm, và lỗ mũi.
  p.polygon([[33, 19], [42, 22], [41, 26], [34, 25]], OUTLINE);
  p.polygon([[35, 21], [41, 23], [40, 25], [35, 24]], GOLD_LIGHT);
  p.dot(38, 23, MOUTH);
  p.dot(38, 24, MOUTH);
  p.polygon([[30, 17], [38, 17], [44, 22], [36, 20]], GOLD);
  p.polygon([[57, 21], [60, 21], [59, 24], [57, 23]], OUTLINE);
  p.outline(OUTLINE);
  // Râu mảnh, vẽ sau viền để không bị dày lên.
  p.line([[60, 27], [64, 32], [63, 39], [58, 45], [60, 50]], GOLD_LIGHT);
  p.line([[56, 30], [57, 37], [52, 48], [44, 50]], GOLD);
  p.line([[38, 44], [36, 48], [30, 50]], GOLD);
  return toPart(p, [19, 28]);
}

/** Một đốt thân, lặp lại theo chiều ngang. */
export function paintDragonBody(): THREE.Texture {
  const { width, height } = BODY;
  const p = new PixelCanvas(width, height);
  const back = 6;
  for (let x = 0; x < width; x++) {
    for (let y = back; y < height - 1; y++) {
      const depth = (y - back) / (height - back - 1);
      p.dot(x, y, depth < 0.16 ? LIGHT : depth < 0.68 ? JADE : x % 6 === 0 ? BELLY_SHADE : BELLY);
    }
    p.dot(x, height - 1, OUTLINE);
    p.dot(x, back - 1, OUTLINE);
  }
  // Vảy hình vòng cung xếp so le.
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < width / 6; column++) {
      const x = column * 6 + (row % 2) * 3;
      const y = back + 3 + row * 3;
      for (const [dx, dy, color] of [[0, 0, DEEP], [1, 1, DEEP], [1, 2, DEEP], [0, 3, DEEP], [2, 1, LIGHT]] as const) {
        p.dot((x + dx) % width, y + dy - 1, color);
      }
    }
  }
  // Vây lưng ngả về phía đuôi.
  for (const x of [1, 13]) {
    p.polygon([[x, 0], [x + 10, back], [x + 1, back]], GOLD);
    p.polygon([[x + 1, 2], [x + 6, back], [x + 2, back]], GOLD_LIGHT);
  }
  const texture = configurePixelTexture(new THREE.CanvasTexture(p.canvas));
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** Chân có vuốt, duỗi về phía sau khi bay. */
export function paintDragonLeg(): DragonPart {
  const p = new PixelCanvas(26, 22);
  p.polygon([[23, 2], [24, 9], [15, 13], [10, 10], [15, 4]], JADE);
  p.polygon([[15, 4], [23, 2], [23, 4], [15, 7]], LIGHT);
  p.polygon([[15, 12], [9, 16], [6, 13], [11, 8]], DEEP);
  p.polygon([[10, 9], [3, 8], [7, 13]], GOLD);
  p.polygon([[8, 12], [1, 14], [8, 16]], GOLD);
  p.polygon([[9, 14], [5, 20], [13, 15]], GOLD);
  p.outline(OUTLINE);
  return toPart(p, [21, 5]);
}

/** Chùm lông đuôi hình ngọn lửa. */
export function paintDragonTail(): DragonPart {
  const p = new PixelCanvas(38, 30);
  p.polygon([[36, 12], [22, 5], [8, 1], [16, 9], [1, 12], [14, 16], [5, 28], [20, 21], [36, 18]], MANE);
  p.polygon([[36, 13], [22, 8], [15, 6], [20, 11], [8, 13], [19, 16], [13, 23], [23, 18], [36, 17]], GOLD);
  p.polygon([[36, 14], [24, 12], [17, 13], [25, 15], [36, 16]], GOLD_LIGHT);
  p.outline(OUTLINE);
  return toPart(p, [34, 15]);
}

/** Quầng sáng mềm hai bên thân, dùng cộng màu. */
export function paintDragonGlow(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, '#000');
    gradient.addColorStop(0.5, '#666');
    gradient.addColorStop(1, '#000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, 64);
  }
  return new THREE.CanvasTexture(canvas);
}
