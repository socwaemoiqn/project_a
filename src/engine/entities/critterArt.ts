/**
 * @file Hình 3D của con vật nuôi (gà, chó, mèo), ghép từ các khối ít mặt, mỗi phần cử động được là một mảnh riêng có khớp.
 * `CritterRenderer` dùng. Loại khai báo ở `CRITTERS` trong src/data/environment.ts; loại mới phải có hình ở `CRITTER_ART`.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CritterId } from '../../data/environment';

/** Phần này cử động thế nào: chân bước, đầu mổ hoặc ngẩng, đuôi vẫy. */
export type CritterMotion = 'body' | 'head' | 'leg' | 'tail';

export interface CritterPart {
  geometry: THREE.BufferGeometry;
  /** Khớp nối vào thân. Hình của phần này lấy khớp làm gốc, con vật quay mặt về +x. */
  pivot: readonly [x: number, y: number, z: number];
  motion: CritterMotion;
  /** Chân lệch nhịp nhau, tính bằng radian. */
  phase: number;
}

type Triple = readonly [number, number, number];

/** Một khối đã tô màu, đặt vào chỗ của nó. */
export function solid(source: THREE.BufferGeometry, hex: number, scale: Triple, position: Triple, tilt = 0): THREE.BufferGeometry {
  const geometry = source.index ? source.toNonIndexed() : source;
  geometry.scale(...scale).rotateZ(tilt).translate(...position);
  geometry.deleteAttribute('uv');
  const color = new THREE.Color(hex);
  const { count } = geometry.attributes.position;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([color.r, color.g, color.b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export const ball = (): THREE.BufferGeometry => new THREE.IcosahedronGeometry(1, 1);
export const box = (): THREE.BufferGeometry => new THREE.BoxGeometry(1, 1, 1);
export const cone = (): THREE.BufferGeometry => new THREE.ConeGeometry(1, 1, 5);

const part = (motion: CritterMotion, pivot: Triple, shapes: THREE.BufferGeometry[], phase = 0): CritterPart =>
  ({ motion, pivot, phase, geometry: mergeGeometries(shapes) });

function chicken(): CritterPart[] {
  const leg = (side: number): CritterPart => part('leg', [0, 0.17, side * 0.07], [
    solid(box(), 0xd9902f, [0.025, 0.17, 0.025], [0, -0.085, 0]),
    solid(box(), 0xd9902f, [0.1, 0.02, 0.07], [0.03, -0.16, 0]),
  ], side > 0 ? 0 : Math.PI);
  return [
    part('body', [0, 0.3, 0], [
      solid(ball(), 0xffffff, [0.21, 0.16, 0.15], [0, 0, 0]),
      solid(cone(), 0xe2dccb, [0.1, 0.26, 0.06], [-0.22, 0.12, 0], 0.7),
      solid(ball(), 0xe2dccb, [0.13, 0.09, 0.03], [-0.03, 0.01, 0.14]),
      solid(ball(), 0xe2dccb, [0.13, 0.09, 0.03], [-0.03, 0.01, -0.14]),
    ]),
    part('head', [0.13, 0.36, 0], [
      solid(ball(), 0xffffff, [0.07, 0.14, 0.07], [0.04, 0.07, 0], -0.3),
      solid(ball(), 0xffffff, [0.08, 0.075, 0.07], [0.08, 0.19, 0]),
      solid(cone(), 0xe59a2c, [0.03, 0.08, 0.03], [0.18, 0.18, 0], -Math.PI / 2),
      solid(box(), 0xc9342b, [0.11, 0.06, 0.025], [0.08, 0.28, 0]),
      solid(box(), 0xc9342b, [0.03, 0.06, 0.03], [0.14, 0.12, 0]),
      solid(box(), 0x1d1712, [0.02, 0.02, 0.145], [0.12, 0.2, 0]),
    ]),
    leg(1), leg(-1),
  ];
}

function dog(): CritterPart[] {
  const FUR = 0xffffff;
  const PALE = 0xfff0d2;
  const leg = (x: number, side: number, phase: number): CritterPart => part('leg', [x, 0.34, side * 0.1], [
    solid(box(), FUR, [0.08, 0.3, 0.08], [0, -0.15, 0]),
    solid(box(), PALE, [0.12, 0.06, 0.09], [0.02, -0.31, 0]),
  ], phase);
  return [
    part('body', [0, 0.43, 0], [
      solid(ball(), FUR, [0.36, 0.16, 0.15], [0, 0, 0]),
      solid(ball(), FUR, [0.18, 0.19, 0.165], [0.2, 0.02, 0]),
      solid(ball(), PALE, [0.13, 0.13, 0.12], [0.28, -0.03, 0]),
    ]),
    part('head', [0.32, 0.53, 0], [
      solid(ball(), FUR, [0.16, 0.14, 0.14], [0.08, 0.12, 0]),
      solid(box(), PALE, [0.16, 0.08, 0.1], [0.24, 0.07, 0]),
      solid(box(), 0x2a1c14, [0.04, 0.045, 0.05], [0.325, 0.095, 0]),
      solid(cone(), 0xb8a48c, [0.05, 0.13, 0.04], [0.03, 0.27, 0.085]),
      solid(cone(), 0xb8a48c, [0.05, 0.13, 0.04], [0.03, 0.27, -0.085]),
      solid(box(), 0x1d1712, [0.03, 0.035, 0.2], [0.17, 0.15, 0]),
    ]),
    part('tail', [-0.33, 0.5, 0], [
      solid(ball(), FUR, [0.05, 0.13, 0.05], [-0.05, 0.1, 0], 0.5),
      solid(ball(), PALE, [0.06, 0.08, 0.05], [-0.06, 0.22, 0], -0.5),
    ]),
    leg(0.22, 1, 0), leg(0.22, -1, Math.PI), leg(-0.22, 1, Math.PI), leg(-0.22, -1, 0),
  ];
}

function cat(): CritterPart[] {
  const FUR = 0xffffff;
  const PALE = 0xfff4e4;
  const leg = (x: number, side: number, phase: number): CritterPart => part('leg', [x, 0.2, side * 0.08], [
    solid(box(), FUR, [0.06, 0.18, 0.06], [0, -0.09, 0]),
    solid(box(), PALE, [0.09, 0.04, 0.07], [0.015, -0.18, 0]),
  ], phase);
  return [
    part('body', [0, 0.27, 0], [
      solid(ball(), FUR, [0.25, 0.13, 0.12], [0, 0, 0]),
      solid(ball(), PALE, [0.11, 0.1, 0.1], [0.14, -0.03, 0]),
    ]),
    part('head', [0.2, 0.33, 0], [
      solid(ball(), FUR, [0.11, 0.1, 0.11], [0.06, 0.08, 0]),
      solid(ball(), PALE, [0.05, 0.035, 0.06], [0.155, 0.05, 0]),
      solid(cone(), FUR, [0.04, 0.09, 0.03], [0.04, 0.19, 0.07]),
      solid(cone(), FUR, [0.04, 0.09, 0.03], [0.04, 0.19, -0.07]),
      solid(box(), 0x1d1712, [0.015, 0.025, 0.12], [0.165, 0.1, 0]),
    ]),
    part('tail', [-0.22, 0.31, 0], [
      solid(ball(), FUR, [0.035, 0.16, 0.035], [-0.05, 0.13, 0], 0.4),
      solid(ball(), PALE, [0.04, 0.07, 0.04], [-0.1, 0.28, 0], 0.4),
    ]),
    leg(0.14, 1, 0), leg(0.14, -1, Math.PI), leg(-0.15, 1, Math.PI), leg(-0.15, -1, 0),
  ];
}

/** Gốc của hình nằm giữa bốn chân, trên mặt sàn. Lông để trắng, màu riêng của từng con nhân vào (`coats`). */
export const CRITTER_ART: Readonly<Record<CritterId, () => CritterPart[]>> = { chicken, dog, cat };
