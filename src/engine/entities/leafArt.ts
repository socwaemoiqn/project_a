/**
 * @file Vẽ các kiểu lá và cỏ vụn (`LEAF_SHAPES`) lên một ảnh chung: đường viền, gân lá, mép xém. Vẽ bằng sắc xám để mỗi chiếc nhân màu riêng.
 * `Litter` dùng. Sân nào rụng lá gì ghi ở `litter` trong arenas.ts.
 */
import * as THREE from 'three';
import { LEAF_SHAPES, type LeafShape } from '../../data/environment';

/** Cạnh của một ô, tính bằng pixel. Lá nằm ngang, cuống bên trái. */
const CELL = 128;

type Outline = readonly (readonly [x: number, y: number])[];

/** Nửa trên của đường viền từ cuống tới ngọn, toạ độ 0..1; nửa dưới lật lại và lệch đi một chút cho khỏi đối xứng cứng. */
const OUTLINES: Readonly<Record<LeafShape, Outline>> = {
  bamboo: [[0.06, 0.02], [0.2, 0.09], [0.4, 0.13], [0.62, 0.1], [0.82, 0.045], [0.98, 0]],
  // Lá rộng, mép răng cưa.
  broad: [[0.14, 0.04], [0.2, 0.17], [0.27, 0.17], [0.32, 0.27], [0.4, 0.26], [0.47, 0.31], [0.55, 0.27], [0.62, 0.27], [0.69, 0.19], [0.77, 0.17], [0.84, 0.08], [0.97, 0]],
  // Lá phong khô, ba thuỳ.
  maple: [[0.2, 0.03], [0.22, 0.2], [0.12, 0.36], [0.32, 0.33], [0.42, 0.45], [0.47, 0.25], [0.6, 0.33], [0.68, 0.24], [0.66, 0.14], [0.8, 0.12], [0.97, 0]],
  grass: [[0.02, 0.05], [0.25, 0.06], [0.5, 0.055], [0.75, 0.035], [0.98, 0]],
};
/** Số gân mỗi bên. */
const VEINS: Readonly<Record<LeafShape, number>> = { bamboo: 0, broad: 6, maple: 4, grass: 0 };

export function paintLeaves(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL * LEAF_SHAPES.length;
  canvas.height = CELL;
  const ctx = canvas.getContext('2d');
  if (ctx) LEAF_SHAPES.forEach((shape, index) => paintLeaf(ctx, shape, index * CELL));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Lá trên màn hình chỉ rộng vài chục pixel, thiếu mipmap thì gân lá thành nhiễu.
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

function paintLeaf(ctx: CanvasRenderingContext2D, shape: LeafShape, left: number): void {
  const outline = OUTLINES[shape];
  const spine = (x: number): number => 0.5 + Math.sin(x * Math.PI) * (shape === 'grass' ? 0.12 : 0.03);
  const px = (x: number): number => left + 4 + x * (CELL - 8);
  const py = (x: number, side: number): number => (spine(x) + side) * CELL;
  const trace = (side: number, scale: number): Path2D => {
    const path = new Path2D();
    path.moveTo(px(outline[0][0]), py(outline[0][0], 0));
    for (const [x, y] of outline) path.lineTo(px(x), py(x, y * side * scale));
    for (let i = 10; i >= 0; i--) path.lineTo(px((i / 10) * 0.9 + outline[0][0] * (1 - i / 10)), py((i / 10) * 0.9, 0));
    path.closePath();
    return path;
  };
  const top = trace(-1, 1);
  const bottom = trace(1, 0.92);
  // Hai nửa sáng tối khác nhau như lá gập theo sống.
  ctx.fillStyle = '#f2f2f2';
  ctx.fill(top);
  ctx.fillStyle = '#b9b9b9';
  ctx.fill(bottom);
  for (const half of [top, bottom]) {
    ctx.save();
    ctx.clip(half);
    // Mép xém sẫm dần ra ngoài.
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgb(70 60 50 / 45%)';
    ctx.stroke(half);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgb(255 255 255 / 55%)';
    for (let i = 0; i < VEINS[shape]; i++) {
      const x = 0.22 + (i / VEINS[shape]) * 0.6;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(px(x), py(x, 0));
        ctx.quadraticCurveTo(px(x + 0.1), py(x, side * 0.12), px(x + 0.2), py(x, side * 0.34));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // Sống lá và cuống.
  ctx.lineWidth = shape === 'broad' || shape === 'maple' ? 5 : 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#6f675c';
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const x = (i / 10) * 0.9;
    if (i === 0) ctx.moveTo(px(x), py(x, 0));
    else ctx.lineTo(px(x), py(x, 0));
  }
  ctx.stroke();
}
