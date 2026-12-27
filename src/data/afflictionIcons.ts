/**
 * @file Hình của từng biểu tượng hiệu ứng bất lợi, ghi bằng các lớp nét SVG.
 * Dùng chung cho biểu tượng trên đầu quái (`AfflictionMarks`, vẽ lên canvas) và trên khung thông tin boss (`BossAfflictions`, vẽ bằng SVG), nên hai nơi luôn giống nhau.
 */
import type { AfflictionKind } from './afflictions';

/** Một lớp vẽ: có `stroke` thì kẻ viền dày `width`, có `fill` thì tô. */
export interface IconLayer {
  path: string;
  fill?: string;
  stroke?: string;
  width?: number;
}

/** Màu viền tối, để nổi trên mọi nền. */
export const ICON_INK = '#1a0d0f';
/** Hình nằm trong ô vuông cạnh chừng này, gốc toạ độ ở giữa ô. */
export const ICON_SIZE = 64;

const DROP = 'M0 -27 C7 -15 18 -5 18 8 A18 18 0 0 1 -18 8 C-18 -5 -7 -15 0 -27 Z';
const SHIELD = 'M0 -26 L21 -18 V2 C21 14 12 22 0 27 C-12 22 -21 14 -21 2 V-18 Z';
const FLAME = 'M0 26 C-16 26 -20 14 -18 4 C-16 -5 -9 -8 -8 -18 C-2 -14 0 -9 0 -5 C5 -10 6 -18 3 -26 C14 -19 20 -6 19 6 C18 18 12 26 0 26 Z';
const FLAKE = [30, 90, 150, 210, 270, 330].map((degrees) => {
  const angle = (degrees * Math.PI) / 180;
  const at = (reach: number, turn = 0, fromX = 0, fromY = 0): string => `${(fromX + Math.cos(angle + turn) * reach).toFixed(1)} ${(fromY + Math.sin(angle + turn) * reach).toFixed(1)}`;
  const [x, y] = [Math.cos(angle) * 13, Math.sin(angle) * 13];
  return `M0 0L${at(24)}M${at(13)}L${at(9, -1, x, y)}M${at(13)}L${at(9, 1, x, y)}`;
}).join('');
const star = (x: number, y: number, size: number): string => `M${Array.from({ length: 10 }, (_, i) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  const reach = i % 2 === 0 ? size : size * 0.45;
  return `${(x + Math.cos(angle) * reach).toFixed(1)} ${(y + Math.sin(angle) * reach).toFixed(1)}`;
}).join('L')}Z`;

export const AFFLICTION_ICONS: Readonly<Record<AfflictionKind, readonly IconLayer[]>> = {
  burn: [
    { path: FLAME, stroke: ICON_INK, width: 7 },
    { path: FLAME, fill: '#ff7a2b' },
    { path: 'M0 23 C-8 23 -10 16 -8 10 C-6 5 -2 3 -1 -3 C5 1 10 8 9 14 C8 20 5 23 0 23 Z', fill: '#ffd76a' },
  ],
  poison: [
    { path: DROP, stroke: ICON_INK, width: 7 },
    { path: DROP, fill: '#6fd13c' },
    // Hai hốc mắt, để không lẫn với giọt nước.
    { path: 'M-12 4 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0 M2 4 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0 M-3 17 h6 v4 h-6 z', fill: ICON_INK },
  ],
  chill: [
    { path: FLAKE, stroke: ICON_INK, width: 11 },
    { path: FLAKE, stroke: '#a9e6ff', width: 5 },
  ],
  sunder: [
    { path: SHIELD, stroke: ICON_INK, width: 7 },
    { path: SHIELD, fill: '#d7dfea' },
    { path: 'M4 -25 L-6 -8 L7 2 L-4 13 L1 25', stroke: '#a3242c', width: 6 },
  ],
  stun: [star(-15, 6, 11), star(14, 8, 11), star(0, -10, 14)].flatMap((path) => [
    { path, stroke: ICON_INK, width: 6 },
    { path, fill: '#ffcf5c' },
  ]),
};
