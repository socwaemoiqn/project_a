/**
 * @file Hình 3D của các vật tương tác trên sân (chum, sọt, chậu cây, thùng dầu, vại nước, cây khô, bồn linh tuyền), dựng bằng code từ các vòng tròn chồng lên nhau, màu ghi ở đỉnh.
 * `PropRenderer` dùng. Loại vật khai báo ở src/data/environment.ts; loại mới phải có hình ở `PROP_ART`.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PropId } from '../../data/environment';

/** Một vòng của khối tròn xoay, từ dưới lên: bán kính, độ cao, và màu của dải từ vòng này lên vòng kế. */
type Ring = readonly [radius: number, y: number, color: number];

/** @param shade độ sáng của từng mặt, để khối không trơn một màu */
function turn(rings: readonly Ring[], sides: number, shade: (side: number, row: number) => number): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const color = new THREE.Color();
  const point = ([radius, y]: Ring, side: number): number[] => {
    const angle = (side / sides) * Math.PI * 2;
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
  };
  for (let row = 0; row < rings.length - 1; row++) {
    for (let side = 0; side < sides; side++) {
      const low = point(rings[row], side);
      const lowNext = point(rings[row], side + 1);
      const high = point(rings[row + 1], side);
      const highNext = point(rings[row + 1], side + 1);
      positions.push(...low, ...high, ...highNext, ...low, ...highNext, ...lowNext);
      color.set(rings[row][2]).multiplyScalar(shade(side, row));
      for (let i = 0; i < 6; i++) colors.push(color.r, color.g, color.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Cành hoặc thân gỗ thon dần, đi qua các điểm; mỗi điểm một bán kính. */
function limb(points: readonly (readonly [x: number, y: number, z: number, radius: number])[], sides: number, colors: readonly number[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const tints: number[] = [];
  const color = new THREE.Color();
  const corner = ([x, y, z, radius]: readonly [number, number, number, number], side: number): number[] => {
    const angle = (side / sides) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
  };
  for (let row = 0; row < points.length - 1; row++) {
    for (let side = 0; side < sides; side++) {
      const low = corner(points[row], side);
      const lowNext = corner(points[row], side + 1);
      const high = corner(points[row + 1], side);
      const highNext = corner(points[row + 1], side + 1);
      positions.push(...low, ...high, ...highNext, ...low, ...highNext, ...lowNext);
      color.set(colors[(side * 3 + row) % colors.length]);
      for (let i = 0; i < 6; i++) tints.push(color.r, color.g, color.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const BARK = [0x7a6a58, 0x6a5b4b, 0x857563, 0x5f5145];

/** Cây khô trụi lá: rễ nổi, thân vặn, vài cành gãy. */
function deadTree(): THREE.BufferGeometry {
  const branch = (...points: Parameters<typeof limb>[0]): THREE.BufferGeometry => limb(points, 5, BARK);
  const roots = Array.from({ length: 5 }, (_, i) => {
    const angle = i * 1.26 + 0.3;
    return branch([Math.cos(angle) * 0.55, 0, Math.sin(angle) * 0.55, 0.05], [Math.cos(angle) * 0.2, 0.32, Math.sin(angle) * 0.2, 0.13], [0, 0.6, 0, 0.06]);
  });
  return mergeGeometries([
    limb([[0, 0, 0, 0.32], [0.03, 0.5, 0.02, 0.23], [0.1, 1.3, -0.04, 0.2], [0.02, 2.2, 0.05, 0.16], [-0.1, 3, 0, 0.11], [-0.04, 3.7, -0.05, 0.06], [0.05, 4.2, -0.05, 0.015]], 8, BARK),
    ...roots,
    branch([0.08, 1.6, 0, 0.11], [0.55, 2.2, 0.15, 0.075], [0.8, 2.9, 0.1, 0.045], [1.05, 3.4, 0.2, 0.01]),
    branch([0.62, 2.35, 0.14, 0.05], [1.05, 2.55, 0.35, 0.03], [1.4, 2.95, 0.4, 0.008]),
    branch([0, 2.2, 0.03, 0.1], [-0.5, 2.75, -0.2, 0.065], [-0.75, 3.35, -0.15, 0.035], [-0.9, 3.8, -0.3, 0.01]),
    branch([-0.55, 2.85, -0.18, 0.045], [-1, 3, 0.05, 0.025], [-1.3, 3.35, 0.1, 0.008]),
    branch([-0.08, 2.95, 0, 0.07], [0.2, 3.45, 0.3, 0.035], [0.3, 3.95, 0.42, 0.01]),
    // Cành gãy cụt.
    branch([0.09, 1.1, 0, 0.09], [-0.28, 1.35, 0.22, 0.06], [-0.4, 1.42, 0.28, 0.045], [-0.42, 1.44, 0.29, 0.001]),
  ]);
}

/** Bồn đá xếp quanh linh tuyền, mỗi hòn một cỡ, vài hòn phủ rêu. */
function spring(): THREE.BufferGeometry {
  const colors = [0x8fa39a, 0x7d9088, 0xa2b5ab, 0x6f827a];
  return mergeGeometries(Array.from({ length: 13 }, (_, i) => {
    const angle = (i / 13) * Math.PI * 2;
    const width = 0.19 + 0.04 * ((i * 5) % 3);
    const height = 0.2 + 0.05 * ((i * 7) % 4);
    const top = i % 4 === 1 ? 0x6fa85a : colors[(i + 2) % 4];
    return turn([[width, 0, colors[i % 4]], [width * 1.05, height * 0.6, top], [width * 0.6, height, top], [0, height * 1.05, top]], 6, (side) => 0.86 + 0.07 * ((side * 5) % 3))
      .rotateY(i * 1.7).translate(Math.cos(angle) * 0.88, 0, Math.sin(angle) * 0.88);
  }));
}

/** Gốc của hình nằm giữa đáy. Cỡ khớp với `radius` và `height` trong `PROPS`. */
export const PROP_ART: Readonly<Record<PropId, () => THREE.BufferGeometry>> = {
  // Chum sành: bụng phình, cổ thắt, miệng loe, trong lòng tối.
  jar: () => turn([
    [0.2, 0, 0x4f3a2e], [0.32, 0.14, 0x67493a], [0.38, 0.34, 0x755443], [0.36, 0.5, 0xb39a7c], [0.33, 0.55, 0x755443], [0.21, 0.68, 0x5c4234],
    [0.26, 0.78, 0x8f6a54], [0.2, 0.79, 0x3a2118], [0.17, 0.66, 0x24140f], [0, 0.6, 0x24140f],
  ], 10, (side) => 0.92 + 0.08 * ((side * 7) % 3)),
  // Sọt tre: nan đan so le sáng tối, miệng viền, bên trong đầy thóc.
  basket: () => turn([
    [0.28, 0, 0xa27c3e], [0.32, 0.1, 0xb88f4c], [0.36, 0.2, 0xb88f4c], [0.39, 0.3, 0xb88f4c], [0.41, 0.4, 0x8a6530],
    [0.43, 0.46, 0x8a6530], [0.36, 0.46, 0xb89a5e], [0.18, 0.54, 0xc7ab6e], [0, 0.57, 0xc7ab6e],
  ], 14, (side, row) => (row < 4 && (side + row) % 2 ? 0.72 : 1)),
  // Chậu cây: chậu sứ xanh, trên là tán tròn tỉa gọn.
  plant: () => turn([
    [0.22, 0, 0x4a746c], [0.29, 0.16, 0x5f8f86], [0.34, 0.34, 0x86b3a8], [0.36, 0.4, 0x86b3a8], [0.29, 0.4, 0x47352a], [0.07, 0.38, 0x6b4f38],
    [0.06, 0.5, 0x35602f], [0.33, 0.55, 0x3f7338], [0.42, 0.72, 0x55904a], [0.33, 0.9, 0x6fa85a], [0.14, 1, 0x7fb867], [0, 1.02, 0x7fb867],
  ], 9, (side, row) => (row > 5 ? 0.82 + 0.12 * ((side * 5 + row * 3) % 4) : 0.94 + 0.06 * (side % 2))),
  // Thùng gỗ quét dầu đen, đai sắt, dải son đỏ quanh bụng để nhận ra là thứ nổ được.
  oilBarrel: () => turn([
    [0.31, 0, 0x4a3222], [0.35, 0.1, 0x53585c], [0.36, 0.17, 0x5a3c28], [0.4, 0.36, 0xb8342a], [0.4, 0.6, 0x5a3c28], [0.36, 0.78, 0x53585c],
    [0.35, 0.85, 0x4a3222], [0.32, 0.95, 0x3a2a20], [0.28, 0.95, 0x3a2a20], [0.27, 0.88, 0x16110f], [0, 0.88, 0x2a2018],
  ], 12, (side, row) => (row === 1 || row === 5 ? 1 : side % 2 ? 0.86 : 1.06)),
  // Vại sành men xanh xám, miệng rộng, đầy nước.
  waterVat: () => turn([
    [0.32, 0, 0x465a64], [0.43, 0.16, 0x566c77], [0.5, 0.38, 0x6f8791], [0.48, 0.56, 0x86a0a8], [0.44, 0.62, 0x6f8791], [0.49, 0.7, 0x93acb2], [0.42, 0.72, 0x566c77],
    [0.4, 0.62, 0x24454a], [0.2, 0.62, 0x356066], [0, 0.62, 0x4a7a7e],
  ], 12, (side, row) => (row > 6 ? 1 + 0.12 * (side % 3) : 0.92 + 0.08 * ((side * 5) % 3))),
  deadTree,
  spring,
};
