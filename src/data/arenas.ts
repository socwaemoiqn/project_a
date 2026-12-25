/**
 * @file Các sân đấu (`ARENAS`): cỡ sân, cột và nhà cản đường, màu trời, sương và ánh sáng, thư mục hình.
 * Màn trong stages.ts trỏ tới một sân ở đây. `ArenaBuilder` dựng sân, `SandboxEngine` đổi màu trời và đèn theo sân.
 */

/** Tên sân, cũng là tên thư mục hình trong `public/assets/arenas/`. */
export type ArenaId = 'hau_son' | 'rung_thon';

/** Vật cản đứng (cột, tảng đá, gốc cây): tâm trên mặt sàn, cạnh của đế vuông và chiều cao. */
export type Pillar = readonly [x: number, z: number, size: number, height: number];
/** Vật cản chữ nhật (nhà ngoài tường, thân cây đổ trong sân): tâm, bề ngang theo x và bề sâu theo z. */
export type Building = readonly [x: number, z: number, width: number, depth: number];

export interface ArenaDefinition {
  /** Nửa cạnh của khu vực hình vuông có thể đi lại, theo đơn vị world. */
  halfSize: number;
  /** Bán kính trận đồ, hoặc nền đá cổ, ở giữa sân. Chỉ để trang trí, không ảnh hưởng va chạm. */
  medallionRadius: number;
  /** Vật cản trong sân, chặn cả người lẫn quái. */
  pillars: readonly Pillar[];
  /** Nhà ngoài tường, để quái vòng qua thay vì đi xuyên. Trong rừng là thân cây đổ trong sân. */
  buildings: readonly Building[];
  /** Thư mục trong `public/` chứa `props.glb`, `tile.jpg`, `medallion.jpg` và `shadow.jpg`. */
  model: string;
  /** Màu nền trời, cũng là màu sương. */
  skyColor: number;
  sun: { color: number; intensity: number };
  /** Ánh sáng chung: màu hắt từ trời xuống và từ đất lên. */
  ambient: { sky: number; ground: number; intensity: number };
}

export const ARENAS: Readonly<Record<ArenaId, ArenaDefinition>> = {
  /**
   * Hậu sơn Hằng Nhạc phái. Hình dựng bằng Blender theo đúng các số này: đổi `halfSize` thì sửa `H` và đổi `pillars` thì sửa cột
   * trong scripts/blender/props.py, đổi `buildings` thì sửa `build` trong scripts/blender/buildings.py, rồi xuất lại.
   */
  hau_son: {
    halfSize: 16.5,
    medallionRadius: 3.2,
    pillars: [
      [-7.5, -7, 1.3, 2.5],
      [7.5, -7, 1.3, 2.5],
      [-7.5, 7, 1.3, 1.5],
      [7.5, 7, 1.3, 1.5],
      [0, -13.5, 1.8, 3],
      [-13.5, -11.5, 1.2, 2],
      [13.5, -11.5, 1.2, 2],
      [-13.5, 11.5, 1.2, 2],
      [13.5, 11.5, 1.2, 2],
    ],
    buildings: [
      [0, -21.7, 11.6, 6.6],
      [-21.4, -6, 5.6, 9.6],
      [21.4, -6, 5.6, 9.6],
      [-13.2, -21.3, 4.6, 4.6],
      [13.2, -21.3, 5, 5],
    ],
    model: '/assets/arenas/hau_son/',
    skyColor: 0x1b4038,
    sun: { color: 0xfff1d6, intensity: 2.6 },
    ambient: { sky: 0xd9f5ea, ground: 0x55706a, intensity: 1.7 },
  },
  /**
   * Trảng trống trong rừng gần thôn nhà. Hình dựng bằng scripts/blender/forest.py theo đúng các số này, đổi thì sửa cả hai rồi xuất lại.
   * Vật cản lệch nhau chứ không đối xứng như hậu sơn. Cây cao chỉ đặt ở mép phía bắc: camera nhìn
   * từ phía nam xuống, nên cây ở chỗ khác sẽ che mất người chơi.
   */
  rung_thon: {
    halfSize: 16.5,
    medallionRadius: 3.4,
    pillars: [
      [-4.5, -14, 1.5, 5.2],
      [9.5, -14.2, 1.3, 4.6],
      [-10, -5.5, 2, 1.5],
      [6.5, -8, 1.5, 1.1],
      [12.5, 2.5, 1.9, 1.6],
      [-6, 9.5, 1.6, 1.2],
      [4.5, 12, 1.4, 1],
    ],
    buildings: [
      [-11.8, 3.2, 1, 4.6],
      [8.6, 7.4, 4.8, 1],
    ],
    model: '/assets/arenas/rung_thon/',
    skyColor: 0x24382a,
    sun: { color: 0xffe2b0, intensity: 2.7 },
    ambient: { sky: 0xe6f2d2, ground: 0x5c6142, intensity: 1.6 },
  },
};
