/**
 * @file Hình của từng loại mảnh vỡ (`DEBRIS_ART`): mảnh sành cong có bề dày, vành miệng, nan tre, miếng đan, ván thùng, đai sắt, cành khô.
 * `PropRenderer` dùng. Vật nào vỡ ra mảnh gì khai báo ở phản ứng `debris` trong src/data/environment.ts. Hình cỡ 1, màu thật do từng mảnh nhân vào.
 */
import * as THREE from 'three';
import type { DebrisShape } from '../../data/environment';

type Point = readonly [x: number, y: number, z: number];

/** Gom các mặt phẳng nhiều cạnh, mỗi mặt một độ sáng. */
class Faces {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];

  /** Đa giác lồi, thứ tự điểm ngược chiều kim đồng hồ nhìn từ ngoài. */
  add(points: readonly Point[], shade: number): this {
    for (let i = 1; i < points.length - 1; i++) {
      this.positions.push(...points[0], ...points[i], ...points[i + 1]);
      for (let k = 0; k < 9; k++) this.colors.push(shade);
    }
    return this;
  }

  /** Thanh hộp chạy qua các tiết diện: tâm, nửa bề rộng (theo z) và nửa bề dày (theo y) ở mỗi tiết diện. */
  bar(sections: readonly (readonly [center: Point, halfWidth: number, halfThickness: number])[], shades: readonly number[]): this {
    const corners = sections.map(([[x, y, z], w, t]): Point[] => [[x, y + t, z + w], [x, y + t, z - w], [x, y - t, z - w], [x, y - t, z + w]]);
    for (let i = 0; i < corners.length - 1; i++) {
      const a = corners[i];
      const b = corners[i + 1];
      const shade = shades[i % shades.length];
      for (let side = 0; side < 4; side++) {
        const next = (side + 1) % 4;
        this.add([a[side], b[side], b[next], a[next]], shade * [1, 0.72, 0.5, 0.86][side]);
      }
    }
    // Hai đầu gãy lộ ruột sáng hơn.
    this.add([...corners[0]], 1.25);
    this.add([...corners[corners.length - 1]].reverse(), 1.25);
    return this;
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
}

/** Mảnh vỡ của một vách tròn: đường viền răng cưa trên mặt trụ, mặt ngoài sáng, lòng tối, cạnh gãy lộ cốt đất nhạt màu. */
function shell(outline: readonly (readonly [u: number, v: number])[], arc: number, thickness: number): THREE.BufferGeometry {
  const faces = new Faces();
  const radius = 1 / arc;
  const at = ([u, v]: readonly [number, number], depth: number): Point => {
    const angle = u * arc;
    return [Math.sin(angle) * (radius - depth), Math.cos(angle) * (radius - depth) - radius, v];
  };
  const middle = [0, 0] as const;
  outline.forEach((point, i) => {
    const next = outline[(i + 1) % outline.length];
    // Chia thêm một vòng ở giữa cho mặt cong nhìn rõ, và một vệt men sẫm chạy ngang.
    const half = ([u, v]: readonly [number, number]): readonly [number, number] => [u * 0.5, v * 0.5];
    faces.add([at(middle, 0), at(half(point), 0), at(half(next), 0)], 1.06);
    faces.add([at(half(point), 0), at(point, 0), at(next, 0), at(half(next), 0)], i % 3 === 0 ? 0.78 : 0.94);
    faces.add([at(middle, thickness), at(next, thickness), at(point, thickness)], 0.42);
    faces.add([at(point, 0), at(point, thickness), at(next, thickness), at(next, 0)], 1.45);
  });
  return faces.build();
}

/** Một khúc vành cong, tiết diện chữ nhật. */
function hoop(arc: number, halfWidth: number, halfThickness: number, shades: readonly number[]): THREE.BufferGeometry {
  const steps = 7;
  const radius = 0.5 / Math.sin(arc / 2);
  // Vành nằm nghiêng trên mặt sàn, cong trong mặt phẳng ngang.
  const faces = new Faces().bar(Array.from({ length: steps }, (_, i) => {
    const angle = (i / (steps - 1) - 0.5) * arc;
    return [[Math.sin(angle) * radius, 0, (Math.cos(angle) - Math.cos(arc / 2)) * radius], halfWidth, halfThickness] as const;
  }), shades);
  return faces.build();
}

export const DEBRIS_ART: Readonly<Record<DebrisShape, () => THREE.BufferGeometry>> = {
  shard: () => shell([[0.5, 0.06], [0.3, 0.36], [0.02, 0.28], [-0.2, 0.46], [-0.5, 0.12], [-0.34, -0.2], [-0.08, -0.42], [0.24, -0.3]], 1.1, 0.09),
  rim: () => hoop(1.9, 0.09, 0.07, [1, 0.8]),
  slat: () => new Faces().bar([
    [[-0.5, 0.02, 0.01], 0.02, 0.012], [[-0.42, 0.05, 0], 0.055, 0.018], [[-0.1, 0.13, -0.01], 0.06, 0.018], [[0.22, 0.12, 0], 0.06, 0.018], [[0.5, 0.02, 0.03], 0.03, 0.01],
  ], [1.05, 0.95, 1.08]).build(),
  // Miếng đan còn dính nhau: nan dọc và nan ngang chui trên dưới, đầu nan so le.
  weave: () => {
    const faces = new Faces();
    for (let i = 0; i < 4; i++) {
      const offset = (i - 1.5) * 0.19;
      const from = -0.42 - 0.08 * ((i * 7) % 3);
      const to = 0.36 + 0.09 * ((i * 5) % 3);
      const wave = (t: number): number => (Math.round(t * 5) + i) % 2 ? 0.025 : -0.015;
      const steps = [0, 0.2, 0.4, 0.6, 0.8, 1];
      faces.bar(steps.map((t) => [[from + (to - from) * t, wave(t), offset], 0.075, 0.014] as const), [1, 0.86]);
      // Nan dọc: đổi chỗ x và z, bằng các đoạn ngắn nằm giữa hai nan ngang.
      faces.bar([[[offset - 0.07, 0.005, 0], 0.4 + 0.05 * (i % 2), 0.012], [[offset + 0.07, 0.005, 0], 0.36 + 0.06 * ((i + 1) % 2), 0.012]], [0.7]);
    }
    return faces.build();
  },
  // Ván thùng: hơi cong, một đầu gãy nhọn, vệt sẫm chỗ đai từng ôm.
  plank: () => new Faces().bar([
    [[-0.5, 0, 0], 0.1, 0.03], [[-0.32, 0.035, 0], 0.115, 0.03], [[-0.22, 0.05, 0], 0.118, 0.03], [[0.12, 0.05, 0], 0.115, 0.03], [[0.34, 0.03, 0.03], 0.06, 0.025], [[0.5, 0.01, 0.06], 0.012, 0.01],
  ], [1, 0.6, 1.02, 0.95, 1.2]).build(),
  hoop: () => hoop(2.2, 0.018, 0.06, [1, 0.7, 1.15]),
  // Cành khô gãy, có một nhánh con.
  twig: () => new Faces()
    .bar([[[-0.5, 0, 0], 0.045, 0.045], [[-0.1, 0.05, 0.02], 0.038, 0.038], [[0.2, 0.03, -0.03], 0.028, 0.028], [[0.5, 0.08, 0.02], 0.008, 0.008]], [1, 0.85, 0.95])
    .bar([[[0, 0.05, 0.01], 0.022, 0.022], [[0.16, 0.12, 0.14], 0.016, 0.016], [[0.26, 0.14, 0.26], 0.005, 0.005]], [0.9]).build(),
};
