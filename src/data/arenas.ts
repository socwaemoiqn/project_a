/**
 * @file Các sân đấu và thôn (`ARENAS`): cỡ sân, cột và nhà cản đường, màu trời, sương và ánh sáng, sắc nắng, bóng đổ và bóng mây riêng (`look`), thư mục hình. Chương 2 có ngoại thành Đằng gia (`dang_gia`) và Quyết Minh Cốc. Sân Tâm Hải của trận Tâm ma (`tam_hai`) là đài tròn, vẽ bằng code.
 * Màn trong stages.ts và thôn trong story.ts trỏ tới một sân ở đây. `ArenaBuilder` dựng sân, `SandboxEngine` đổi màu trời và đèn theo sân.
 */

import type { CritterPlacement, Foliage, PropPlacement } from './environment';
import { MIND_SEA } from './mindSea';
import type { MoteField, SurfaceId } from './surfaces';

/** Tên sân. Sân gốc trùng tên thư mục hình trong `public/assets/arenas/`; bản đổi giờ và cách bày (`_dem`, `_lang`) mượn thư mục của sân gốc qua `model`. */
export type ArenaId = 'hau_son' | 'rung_thon' | 'linh_mach' | 'thon_que' | 'son_mon' | 'son_mon_chieu' | 'rung_thon_dem' | 'hau_son_dem' | 'linh_mach_lang' | 'dang_gia' | 'dang_gia_dem' | 'quyet_minh_coc' | 'phuong_thi' | 'tam_hai' | 'thon_chay' | 'thon_tro';

/** Vật cản đứng (cột, tảng đá, gốc cây): tâm trên mặt sàn, cạnh của đế vuông và chiều cao. */
export type Pillar = readonly [x: number, z: number, size: number, height: number];
/** Vật cản chữ nhật (nhà ngoài tường, thân cây đổ trong sân): tâm, bề ngang theo x và bề sâu theo z. */
export type Building = readonly [x: number, z: number, width: number, depth: number];

/** Ánh sáng ban đêm. Trăng chiếu cùng hướng với nắng của sân, vì bóng của vật đứng yên đã tính sẵn. */
export interface NightDefinition {
  skyColor: number;
  sun: { color: number; intensity: number };
  ambient: { sky: number; ground: number; intensity: number };
  /** Màu nhân vào cảnh vật. Đèn của cảnh để khá sáng cho dễ thấy nhân vật, còn cảnh vật tối đi nhờ màu này. */
  scenery: number;
  /** Phản chiếu môi trường còn bao nhiêu phần so với ban ngày. */
  environment: number;
  /** Màu nhân vào mặt nước, vì nước không nhận đèn của cảnh. */
  water: number;
  /** Đèn lồng gấp bao nhiêu lần ban ngày: độ sáng của đèn thật, tầm chiếu, và quầng sáng. */
  lanterns: { power: number; reach: number; halo: number };
  /** Màu của hạt bay. */
  motes: number;
}

/**
 * Sắc nắng, màu bóng đổ và bóng mây của cảnh vật lúc ban ngày. Chỉ đổi vật liệu của sân, không đổi đèn, vì nhân vật và quái
 * cũng nhận đèn của cảnh.
 */
export interface SceneryLook {
  /** Nhân vào màu cảnh vật (đỏ, lục, lam), hơn 1 là sáng lên. */
  tint: readonly [r: number, g: number, b: number];
  /** Bóng bake sẵn của vật đứng yên: màu và độ đậm 0..1. */
  shadow: { color: number; opacity: number };
  /** `strength`: chỗ có mây tối đi bao nhiêu, 0..1. `size`: bề ngang cỡ một cụm mây. `speed`: đơn vị world mỗi giây. */
  clouds: { strength: number; size: number; speed: number };
  /** Gốc cỏ lấy màu mặt đất ngay dưới nó, lên tới độ cao này thì là màu của cỏ. */
  grassRoot: number;
  /** Rêu phủ mặt ngửa lên trời của đá: màu, và phủ bao nhiêu 0..1. */
  moss: { color: number; amount: number };
  /** Vũng nước vẽ kiểu vẽ tay: bờ đất ướt, viền bọt, sâu dần và vân sáng. */
  paintedWater?: boolean;
  /** Nền cỏ vẽ tay tràn ra ngoài ô đi lại chừng này đơn vị world, mép nham nhở, để sân bớt vuông. Va chạm không đổi. */
  fringe?: number;
}

export interface ArenaDefinition {
  /** Nửa cạnh của khu vực hình vuông có thể đi lại, theo đơn vị world. */
  halfSize: number;
  /** Bán kính trận đồ, hoặc nền đá cổ, ở giữa sân. Chỉ để trang trí, không ảnh hưởng va chạm. */
  medallionRadius: number;
  /** Vật cản trong sân, chặn cả người lẫn quái. */
  pillars: readonly Pillar[];
  /** Nhà ngoài tường, để quái vòng qua thay vì đi xuyên. Trong rừng là thân cây đổ trong sân. */
  buildings: readonly Building[];
  /** Vật vỡ được đặt trên sân, tối đa 48. Không chặn đường, nên đừng đặt đè lên `pillars` và `buildings`. */
  props?: readonly PropPlacement[];
  /** Vật nuôi đi lại trên sân, tối đa 16 con mỗi loại. Chỉ để ngắm, không ai đánh được. */
  critters?: readonly CritterPlacement[];
  /** Chỗ khói bếp bay lên: tâm và độ cao của nóc nhà hoặc miệng ống khói. */
  smoke?: readonly (readonly [x: number, y: number, z: number])[];
  /** Đám cháy: chân ngọn lửa và cỡ so với `FIRE`. Chỉ để nhìn, không làm đau ai. */
  fires?: readonly (readonly [x: number, y: number, z: number, scale: number])[];
  /** Dọn mọi thứ dựng trong bán kính này quanh giữa sân (hình, bóng bake sẵn), cho sân mượn hình mà giữa đó là vật cản. */
  clearCentre?: number;
  /** Lá khô bị hất tung khi có lực mạnh. Bỏ trống là sân không có lá rụng. */
  litter?: Foliage;
  /** Vũng nước có sẵn, dẫn điện khi trúng sét: tâm và bán kính. */
  pools?: readonly (readonly [x: number, z: number, radius: number])[];
  /** Thư mục trong `public/` chứa `props.glb`, `tile.jpg`, `medallion.jpg` và `shadow.jpg`. */
  model: string;
  /** Màu nền trời, cũng là màu sương. */
  skyColor: number;
  /** `from` là vị trí mặt trời so với điểm nhìn. Bóng bake sẵn theo hướng này, nên đổi thì sửa cả script Blender của sân rồi xuất lại. */
  sun: { color: number; intensity: number; from: readonly [x: number, y: number, z: number] };
  /** Vân nổi của mặt sàn, trận đồ và nền đất; sàn và trận đồ bỏ trống khi ảnh đã vẽ tay sẵn chi tiết. `hasPaths`: có đường đất trong `path.jpg`. Bỏ trống thì mặt sàn chỉ có ảnh. */
  ground?: { floor?: SurfaceId; medallion?: SurfaceId; soil: SurfaceId; hasPaths: boolean; soilColors?: readonly [base: string, ...patches: string[]] };
  /** Đom đóm, bụi nắng hoặc linh khí bay quanh người chơi. */
  motes?: MoteField;
  /** Ánh sáng chung: màu hắt từ trời xuống và từ đất lên. */
  ambient: { sky: number; ground: number; intensity: number };
  /** Bỏ trống thì cảnh vật giữ màu gốc, bóng đen mờ và không có mây. */
  look?: SceneryLook;
  /** Có thì sân này có ban đêm. Khi nào là đêm do `SandboxEngine` quyết. */
  night?: NightDefinition;
  /** Luôn là đêm, bất kể cài đặt giờ của thôn. Cần có `night`. */
  isAlwaysNight?: boolean;
  /** Vùng đi lại là hình tròn bán kính `halfSize` thay vì hình vuông, không có tường và không dựng rào trận pháp của boss. */
  isRound?: boolean;
  /** Sân vẽ hoàn toàn bằng code thay vì nạp từ thư mục `model`. */
  scene?: 'mindSea';
}

/** Đêm trong rừng và trên núi: trăng xanh, cảnh vật tối đi, đom đóm. */
const MOONLIT: NightDefinition = {
  skyColor: 0x101a30,
  sun: { color: 0xa8c0ff, intensity: 2.3 },
  ambient: { sky: 0x98a8dc, ground: 0x3c4660, intensity: 1.9 },
  scenery: 0x98a4cc,
  environment: 0.4,
  water: 0x50649c,
  lanterns: { power: 1, reach: 1, halo: 1 },
  motes: 0xc8ff86,
};

/** Trời đỏ trên thôn cháy. Trăng cùng hướng nắng của thôn, chỉ đổi màu. */
const BURNING: NightDefinition = {
  skyColor: 0x3a1210,
  sun: { color: 0xff8a5c, intensity: 2.3 },
  ambient: { sky: 0xc87a6a, ground: 0x4a2c2a, intensity: 1.8 },
  scenery: 0xc09088,
  environment: 0.35,
  water: 0x7a3a34,
  lanterns: { power: 2, reach: 1.2, halo: 1.2 },
  motes: 0xff8a30,
};

/** Đám cháy trên mái và sạp của thôn, chỗ đặt theo `buildings` của `thon_que`. */
const VILLAGE_FIRES: NonNullable<ArenaDefinition['fires']> = [
  [-20.5, 4.2, -18.4, 1.5], [-16.5, 3.6, -17.6, 1.1], [-23.9, 1.8, -18.1, 0.9], [8.6, 3.8, 14.3, 1.4], [20.5, 3.8, 10.8, 1.3],
  [11.5, 3.8, 25.8, 1], [24.5, 3.8, 24.3, 1.1], [26, 3.4, -15.5, 1.2], [27.4, 3.4, -5.8, 0.9], [9.5, 1.8, -21.4, 0.8],
  [13.6, 1.8, -12.3, 0.9], [18.4, 1.8, -5.5, 0.8], [-24.9, 0.6, -10.4, 0.8], [-28.2, 1.6, 22.5, 0.9], [-25, 1.8, 26.6, 0.8], [5.6, 3.4, -5.6, 0.8],
];

/** Đồ bị xô đổ trên đường thôn lúc cháy. */
const RUINED_PROPS: NonNullable<ArenaDefinition['props']> = [
  ['jar', -13.4, -9.8], ['jar', -10.6, -12.2, 0.85], ['basket', -12, -7.6], ['jar', 7.4, 8.8], ['basket', 12.2, -8.6], ['jar', 15.4, -15.8],
  ['deadTree', -9, 6.4], ['deadTree', 9.4, -3.2], ['deadTree', -3.6, -11], ['deadTree', 3.2, 10.4],
  ['oilBarrel', 22.4, -11], ['oilBarrel', -9.6, 9.8], ['waterVat', -7.6, -3.4], ['waterVat', 7.8, 2.6], ['spring', 0, 13],
];

const BASE_ARENAS: Readonly<Record<'hau_son' | 'rung_thon' | 'linh_mach' | 'thon_que' | 'son_mon' | 'dang_gia' | 'quyet_minh_coc' | 'phuong_thi', ArenaDefinition>> = {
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
    // Chậu cây và chum rượu của môn phái, nép vào chân cột, đèn đá và tường.
    props: [
      ['plant', -8.8, -7.4], ['plant', 8.8, -7.4], ['plant', -1.5, -14.3, 1.1], ['plant', 1.5, -14.3, 1.1], ['jar', -14.8, -12.4], ['jar', -14.6, -10.4, 0.85],
      ['jar', 14.7, -12.6], ['basket', 14.9, -10.6], ['plant', -8.6, 7.9, 0.9], ['jar', 8.7, 7.8, 0.9], ['jar', 14.8, 12.4], ['basket', -14.8, 12.6],
      ['oilBarrel', -12.2, -10.8], ['oilBarrel', 12.4, -10.7], ['oilBarrel', 12.45, 10.6], ['oilBarrel', 11.7, 9.8], ['oilBarrel', -5.6, -6.4],
      ['waterVat', 6, 6.2], ['waterVat', -12.4, 0.6], ['deadTree', 4.6, -4.6], ['deadTree', -11.6, 6.2], ['spring', 0, 11.6],
    ],
    litter: { shapes: ['bamboo'], colors: [0x82ad55, 0x6aa04c, 0xb3a85a] },
    pools: [[-3.2, 9.4, 1.7], [10.6, 1.4, 1.5]],
    model: '/assets/arenas/hau_son/',
    skyColor: 0x24594d,
    sun: { color: 0xeaf6dc, intensity: 2.2, from: [-5, 10, 5.5] },
    ambient: { sky: 0xb4ecd8, ground: 0x3f6a62, intensity: 1.25 },
    look: {
      tint: [1.16, 1.03, 0.94],
      shadow: { color: 0x101c38, opacity: 0.45 },
      clouds: { strength: 0.46, size: 10, speed: 0.8 },
      grassRoot: 0.26,
      moss: { color: 0x5a8a34, amount: 0 }, // Mái ngói cũng là vân đá nên rêu của shader phủ cả mái; rêu ở đây dựng sẵn trong props.py
      paintedWater: true,
    },
    ground: { floor: 'stone', medallion: 'stone', soil: 'grass', hasPaths: false },
    motes: { color: 0x9df7d8, count: 80, size: 0.32 },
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
    // Dân thôn vào rừng bỏ lại: chum tựa vào đá, sọt cạnh thân cây đổ.
    props: [
      ['jar', -8.6, -4.7], ['jar', -8.9, -6.5, 0.85], ['jar', 7.7, -6.9], ['basket', 5.3, -7.1], ['jar', 11.2, 3.9, 0.9], ['jar', -4.7, 8.5],
      ['basket', 3.3, 11.2], ['jar', -3.2, -13.2, 1.1], ['basket', -10.8, 1.6], ['basket', -10.7, 4.9, 0.9], ['basket', 6.6, 6.3], ['jar', 10.5, 6.2],
      ['oilBarrel', 8.2, -9], ['oilBarrel', 7.6, -9.8], ['oilBarrel', -10.2, 6.4], ['oilBarrel', 13.6, 0.9], ['oilBarrel', -2, -11.6],
      ['waterVat', 0.6, 4.8], ['waterVat', -8.4, -3.2], ['deadTree', -4.6, 5.2], ['deadTree', 5.4, -3.2], ['spring', -13.4, 13],
    ],
    litter: { shapes: ['broad', 'maple'], colors: [0xb0803a, 0x9a5f30, 0xc29a48, 0x77a045] },
    pools: [[1.8, 6.4, 1.8], [-9.6, -1.2, 1.5]],
    model: '/assets/arenas/rung_thon/',
    skyColor: 0x24382a,
    sun: { color: 0xffe2b0, intensity: 2.7, from: [-5, 10, 5.5] },
    ambient: { sky: 0xe6f2d2, ground: 0x5c6142, intensity: 1.6 },
    look: {
      tint: [1.2, 1.06, 0.84],
      shadow: { color: 0x0e1a30, opacity: 0.42 },
      clouds: { strength: 0.52, size: 10, speed: 0.8 },
      grassRoot: 0.38,
      moss: { color: 0x44692a, amount: 0.75 },
      paintedWater: true,
      fringe: 1.8,
    },
    ground: { soil: 'grass', hasPaths: false }, // tile.jpg và medallion.jpg là ảnh vẽ tay
    motes: { color: 0xb9f0b0, count: 60, size: 0.3 },
  },
  /**
   * Linh Mạch Cổ Đàm: bệ đá cổ giữa đầm nước trong lòng Hậu sơn, phía bắc là thác và đầu rồng đá. Hình dựng bằng scripts/blender/spring.py
   * theo đúng các số này (`LOW`, `TALL`, `CRYSTALS`), đổi thì sửa cả hai rồi xuất lại. Trong `BOSS_BARRIER` chỉ có bốn cột thấp, vì rồng
   * cần chỗ cuộn, quật đuôi và lao.
   */
  linh_mach: {
    halfSize: 16.5,
    medallionRadius: 6,
    pillars: [
      [-8.4, -8.4, 1.2, 1.3], [8.4, -8.4, 1.2, 1.3], [-8.4, 8.4, 1.2, 1.1], [8.4, 8.4, 1.2, 1.1], // Cột thấp mang xích phong ấn
      [-13.6, -13.4, 1.5, 4.4], [13.6, -13.4, 1.5, 4.4], [-14.4, -2.5, 1.3, 2.4], [14.4, -2.5, 1.3, 2.4], [-10.6, 13.8, 1.3, 1], // Cột cao, càng về nam càng thấp
      [-13.4, 6.8, 1.6, 1.7], [13, 11.2, 1.7, 1.5], // Tinh thể ngọc
    ],
    buildings: [],
    props: [
      ['jar', -12.2, -13.9], ['jar', -12, -12.6, 0.85], ['jar', 12.2, -13.8, 1.1], ['jar', -14.6, -1.2], ['jar', 9.7, 8.9, 0.9],
      ['deadTree', -5.4, 12.2], ['deadTree', 12.6, -7.2], ['spring', 0, 12.4],
    ],
    pools: [[-10.8, -5.2, 1.7], [10.4, 2.6, 1.8], [4.2, 11.4, 1.6]],
    model: '/assets/arenas/linh_mach/',
    skyColor: 0x16383f,
    sun: { color: 0xdcf4f2, intensity: 2.3, from: [-5, 10, 5.5] },
    ambient: { sky: 0xa8e4ec, ground: 0x35606a, intensity: 1.3 },
    look: {
      tint: [1.12, 1.02, 0.94],
      shadow: { color: 0x0a1838, opacity: 0.45 },
      clouds: { strength: 0.42, size: 10, speed: 0.6 },
      grassRoot: 0.26,
      moss: { color: 0x4a7558, amount: 0 }, // Đầu rồng cũng là vân đá; rêu dựng sẵn trong props.glb
      paintedWater: true,
    },
    ground: { floor: 'stone', medallion: 'stone', soil: 'stone', hasPaths: false },
    motes: { color: 0x7df5e6, count: 120, size: 0.3 },
  },
  /**
   * Sơn môn Hằng Nhạc: sân lát đá trước chính điện. Hình dựng bằng scripts/blender/gate.py theo đúng các số này (đổi thì sửa cả hai
   * rồi xuất lại), mặt sàn bằng floor.py với cờ --son-mon.
   */
  son_mon: {
    halfSize: 16.5,
    medallionRadius: 3.2,
    pillars: [
      [-6, -12.5, 1.5, 2], [6, -12.5, 1.5, 2], // Sư tử đá
      [0, -8.5, 2, 1.7], // Đỉnh đồng
      [-12.5, -7, 0.7, 4.2], [12.5, -7, 0.7, 4.2], // Cột cờ
      [-12.5, 8, 0.9, 1.5], [12.5, 8, 0.9, 1.5], // Đèn đá
      [-7.5, 4, 1, 1.6], [7.5, 4, 1, 1.6], // Mộc nhân
    ],
    buildings: [[0, -25, 13.6, 7.6], [-22, -3, 5.6, 10.6], [22, -3, 5.6, 10.6]],
    props: [
      ['jar', -14.8, -12.4], ['jar', -14.6, -10.6, 0.85], ['jar', 14.7, -12.6], ['basket', 14.9, -10.6], ['plant', -3.2, -13.6], ['plant', 3.2, -13.6],
      ['waterVat', -10.6, 0.6], ['waterVat', 10.6, 0.6], ['basket', -14.8, 12.6], ['jar', 14.8, 12.4], ['oilBarrel', -12.8, 11.4], ['oilBarrel', 12.8, -3.4],
    ],
    pools: [[-4.8, 8.6, 1.6], [9.4, -9.6, 1.4]],
    litter: { shapes: ['broad'], colors: [0x6a9c62, 0xb3a85a] },
    model: '/assets/arenas/son_mon/',
    skyColor: 0x4a7690,
    sun: { color: 0xfff0d0, intensity: 2.6, from: [-5, 10, 5.5] },
    ambient: { sky: 0xd8e8f8, ground: 0x6a6658, intensity: 1.45 },
    look: {
      tint: [1.1, 1.04, 0.95],
      shadow: { color: 0x141c38, opacity: 0.42 },
      clouds: { strength: 0.38, size: 11, speed: 0.8 },
      grassRoot: 0.2,
      moss: { color: 0x5a8a34, amount: 0 }, // Mái ngói cũng là vân đá nên rêu của shader phủ cả mái.
      paintedWater: true,
    },
    ground: { floor: 'stone', medallion: 'stone', soil: 'stone', hasPaths: false },
    motes: { color: 0xfff0c0, count: 50, size: 0.24 },
  },
  /**
   * Ngoại thành Đằng gia (Chương 2, ải 4 và 5): bãi đất trước cổng thành. Hình dựng bằng scripts/blender/dang_gia.py theo đúng
   * các số này, đổi thì sửa cả hai rồi xuất lại. Vật cao chỉ ở phía bắc.
   */
  dang_gia: {
    halfSize: 16.5,
    medallionRadius: 3.4,
    pillars: [
      [-5, -12.5, 1.6, 2.4], [5, -12.5, 1.6, 2.4], // Tượng thú đá
      [-2.6, -14.5, 1, 1.4], [2.6, -14.5, 1, 1.4], // Vạc lửa
      [-11, 8.5, 0.6, 2.6], [11.5, 9.5, 0.6, 2.6], // Cột treo xích
      [-13.5, -3, 0.8, 3.4], [13.5, 4, 0.8, 3], // Cây khô
    ],
    buildings: [
      [0, -20.5, 44, 2.6], // Tường thành
      [-9.5, -9.5, 4.6, 0.9], [9.5, -9.5, 4.6, 0.9], // Cự mã
    ],
    props: [
      ['jar', -14.6, -13.8], ['jar', 14.6, -13.6, 0.85], ['basket', -14.8, 12.8], ['deadTree', -5.4, 6.6], ['deadTree', 6.2, -3.4],
      ['oilBarrel', -7.6, -13.2], ['oilBarrel', 7.6, -13.2], ['oilBarrel', 12.8, -6.2], ['waterVat', -12.6, 4.2],
    ],
    pools: [[-4.6, 8.8, 1.7], [9.2, 1.4, 1.5]],
    model: '/assets/arenas/dang_gia/',
    skyColor: 0x3a3550,
    sun: { color: 0xd8c8ee, intensity: 2.5, from: [-5, 10, 5.5] },
    ambient: { sky: 0xbcb0d8, ground: 0x4c4450, intensity: 1.6 },
    look: {
      tint: [1.06, 1, 1.04],
      shadow: { color: 0x141030, opacity: 0.44 },
      clouds: { strength: 0.46, size: 11, speed: 0.7 },
      grassRoot: 0.3,
      moss: { color: 0x44582a, amount: 0 }, // Mái ngói cũng là vân đá nên rêu của shader phủ cả mái.
      paintedWater: true,
      fringe: 1.4,
    },
    ground: { soil: 'dirt', hasPaths: false, soilColors: ['#352d2a', '#3f3532', '#2b2628', '#463a30', '#34303a'] },
    motes: { color: 0xc8b0ff, count: 60, size: 0.24 },
  },
  /**
   * Quyết Minh Cốc (Chương 2, ải 6): đáy cốc đá đầy xương. Hình dựng bằng scripts/blender/quyet_minh.py theo đúng các số này,
   * đổi thì sửa cả hai rồi xuất lại.
   */
  quyet_minh_coc: {
    halfSize: 16.5,
    medallionRadius: 3.6,
    pillars: [
      [-9, -8, 1.8, 3.2], [10, -6.5, 1.5, 2.4], [-11.5, 4, 1.6, 2], [12, 6.5, 1.7, 1.8],
      [-5, 11, 1.3, 1.2], [6.5, 12, 1.3, 1.1], [-13, -13, 1.6, 3.6], [13.5, -13, 1.6, 3.4], // Gai đá
    ],
    buildings: [[-1.5, -20, 19, 6]], // Bộ xương cự thú
    props: [['deadTree', -4.2, -6.4], ['deadTree', 7.4, 5.2], ['jar', -14.8, -6], ['jar', 14.6, 11.8, 0.85], ['spring', -12.6, 12.4]],
    pools: [[4.8, -9.4, 1.6], [-7.8, 2.2, 1.5]],
    model: '/assets/arenas/quyet_minh_coc/',
    skyColor: 0x1f3038,
    sun: { color: 0xcfe2ee, intensity: 2.4, from: [-5, 10, 5.5] },
    ambient: { sky: 0xa8c8d8, ground: 0x344450, intensity: 1.55 },
    look: {
      tint: [1.02, 1.03, 1.06],
      shadow: { color: 0x081428, opacity: 0.46 },
      clouds: { strength: 0.4, size: 9, speed: 0.5 },
      grassRoot: 0.24,
      moss: { color: 0x44584a, amount: 0 },
      paintedWater: true,
      fringe: 1.6,
    },
    ground: { soil: 'stone', hasPaths: false, soilColors: ['#2b343a', '#333d43', '#232a31', '#3a4142', '#2a3338'] },
    motes: { color: 0x7fd8ff, count: 100, size: 0.28 },
  },
  /**
   * Phường thị (Chương 2): chợ trên bến đá, nơi nghỉ, không có trận đánh. Nhỏ bằng một phần tư thôn. Hình dựng bằng
   * scripts/blender/phuong_thi.py theo đúng các số này; gian Thương Các, truyền tống trận và viên châu đặt theo `HUBS.market` trong story.ts.
   */
  phuong_thi: {
    halfSize: 16.5,
    medallionRadius: 3.4,
    pillars: [
      [-12, -6, 0.5, 2.6], [12, -6, 0.5, 2.6], [-12, 9, 0.5, 2.6], [5.5, 12, 0.5, 2.6], // Cột đèn lồng
      // Cột dây đèn và cờ phướn (`LANTERN_STRINGS`, `BANNERS` trong market.ts)
      [-12.5, -13, 0.15, 3.6], [-4.2, -13, 0.15, 3.6], [4.2, -13, 0.15, 3.6], [12.5, -13, 0.15, 3.6], [-15.9, -11, 0.15, 3.6], [-15.9, -3, 0.15, 3.6],
      [-11, 8, 0.15, 3.5], [13.6, 1.6, 0.15, 3.5],
      [-15.6, 14.2, 0.3, 4], [-15.6, -14.4, 0.3, 4], // Liễu
    ],
    buildings: [
      [-8.5, -11.2, 3.4, 2], [8.5, -11.2, 3.4, 2], [10.5, 8.8, 3.4, 2], // Ba sạp hàng
      [0, -10, 3.4, 0.8], // Bảng treo thưởng
      [-8.8, 9.4, 1.3, 1.3], [-6.3, 10.4, 1.3, 1.3], [-9, 13.2, 1.8, 0.6], // Bàn và quầy quán trà
      [12.4, 3.6, 1.3, 1.3], [12.5, 5.1, 1.4, 0.7], // Lò bánh bao
      [6.4, 10.6, 2, 1.2], [4, 10.8, 1.5, 1.4], // Xe hàng và sọt linh thảo
    ],
    critters: [['dog', -3, 8.5], ['cat', -7.4, -9.4], ['cat', 9.6, 6.6], ['cat', -11, 12.4]],
    props: [['jar', -14.6, 12.2], ['basket', -14.8, -2.4], ['jar', 14.8, -2.6, 0.9], ['basket', 14.6, 4.2], ['plant', -3.4, -10.6], ['plant', 3.4, -10.6]],
    litter: { shapes: ['broad'], colors: [0x6a9c62, 0xb0803a] },
    model: '/assets/arenas/phuong_thi/',
    skyColor: 0x6b7d80,
    sun: { color: 0xffdca8, intensity: 2.7, from: [-5, 10, 5.5] },
    ambient: { sky: 0xd4e0e4, ground: 0x6a6252, intensity: 1.5 },
    look: {
      tint: [1.08, 1.02, 0.94],
      shadow: { color: 0x141c34, opacity: 0.42 },
      clouds: { strength: 0.4, size: 11, speed: 0.7 },
      grassRoot: 0.26,
      moss: { color: 0x5a7a34, amount: 0 }, // Mái ngói cũng là vân đá nên rêu của shader phủ cả mái.
      paintedWater: true,
    },
    ground: { soil: 'grass', hasPaths: false, soilColors: ['#394431', '#434e36', '#30392b', '#4c4a34', '#37422f'] },
    motes: { color: 0xffd890, count: 70, size: 0.24 },
  },
  /**
   * Thôn nhà Vương Lâm, không có trận đánh nào. Hình dựng bằng scripts/blender/village.py theo đúng các số này. Nhà xoay lệch vài độ,
   * nên va chạm là hình chữ nhật thẳng bao quanh. Nhà, sạp, cổng đá chưa vào được, để dành cho các phase sau.
   */
  thon_que: {
    halfSize: 32,
    medallionRadius: 8,
    pillars: [
      // Tám trụ truyền tống trận giữa thôn. Trùng PILLARS trong village.py
      [4.07, 1.68, 1, 1.7], [1.68, 4.07, 1, 1.7], [-1.68, 4.07, 1, 1.7], [-4.07, 1.68, 1, 1.7],
      [-4.07, -1.68, 1, 3], [-1.68, -4.07, 1, 4.5], [1.68, -4.07, 1, 4.5], [4.07, -1.68, 1, 3],
      [5.6, -5.6, 1.7, 5], // Cây cổ thụ
      // Động phủ bế quan: hai đèn đá, bia đá, hai cây tùng. Trùng CAVE trong village.py
      [-24.05, -0.85, 0.7, 1.9], [-18.95, -0.85, 0.7, 1.9], [-18.5, 1.5, 0.6, 1.5], [-28.1, -1.3, 0.6, 4], [-14.9, -1.3, 0.6, 4],
      [-28.2, 22.5, 2.3, 2.5], [-25, 26.6, 2.6, 2.8], [-28.6, 29, 2.1, 2.3], // Đống rơm
      [-29.4, -28, 0.7, 3], [-9.6, -28.4, 0.7, 3], [13.8, -29, 0.7, 3], [29.4, 5.6, 0.7, 3], [6.6, -29.4, 0.6, 3], // Cây
      [-24.9, -10.4, 1.9, 1], // Đống củi
      [-13, -15.5, 1.1, 0.8], [-21.4, -15.2, 0.8, 0.7], // Chum và thùng trước nhà
      [-16.8, 12.4, 0.4, 2.5], [-21.2, 22, 0.4, 2.5], [-10.4, -2.5, 0.4, 2.5], [10.4, 2.5, 0.4, 2.5], // Cột đèn lồng
      [-2.7, -18.4, 0.4, 2.5], [-14.6, -11.2, 0.4, 2.5], [15.6, -9.4, 0.4, 2.5], [17.6, 20.3, 0.4, 2.5],
    ],
    buildings: [
      [-21.5, -4, 13.4, 3.4], [-25.8, -0.6, 3.3, 2.4], [-17.2, -0.6, 3.3, 2.4], // Vách động phủ và hai hồ sen
      [-18.5, -18.4, 9.2, 5.8], [-23.9, -18.1, 2.2, 2.6], [-20.5, -9.8, 2, 2.6], // Nhà cha, chái củi, bàn
      [8.6, 14.3, 6.9, 5.8], [20.5, 10.8, 7.5, 5.8], [11.5, 25.8, 6.9, 5.8], [24.5, 24.3, 7.1, 5.8], [29, 15.5, 3.3, 2.8], [18.6, 28.6, 2.9, 2.6], // Xóm nhỏ
      [9.5, -21.4, 3.6, 2.1], [17.6, -19.9, 3.6, 2.1], [13.6, -12.3, 3.6, 2.1], [18.4, -5.5, 3.6, 2.1], // Sạp chợ
      [26, -15.5, 4.4, 3.6], [27.4, -5.8, 4, 4], [24.5, -28.4, 9, 5.8], // Lò rèn, tiệm thuốc, cổng đá phong ấn
      [-22.3, 17.2, 3.5, 7.2], [-25.4, 17.2, 2.8, 5.4], [-27.1, 17.2, 0.9, 2.6], // Ao, bên trái cầu
      [-15.7, 17.2, 3.5, 7.2], [-12.6, 17.2, 2.8, 5.4], [-10.9, 17.2, 0.9, 2.6], // Ao, bên phải cầu
      [-18.5, -24, 20.2, 0.3], [-28.6, -15.1, 0.3, 17.8], [-18.5, -6.2, 20.2, 0.3], [-8.4, -20, 0.3, 8], [-8.4, -8.9, 0.3, 5.4], // Rào quanh nhà cha
      [-21.2, 3, 16.4, 0.3], [-4.2, 17.5, 0.3, 6.2], [-4.6, 27, 0.3, 6], // Rào ruộng
    ],
    critters: [
      ['chicken', -13.6, -9.2], ['chicken', -12.2, -10.4], ['chicken', -11.2, -13], ['chicken', -22.6, -12.8], ['dog', -11.4, -8],
      ['chicken', 13.8, 19], ['chicken', 15, 21.2], ['chicken', 13.4, 20.8], ['dog', 14.6, 6],
      ['chicken', 3.4, 9.6], ['chicken', 2, 11],
    ],
    // Nóc nhà cha, ống khói lò rèn, hai nhà trong xóm.
    smoke: [[-16.8, 5.3, -18.5], [27, 4.7, -16.2], [9.8, 4.7, 14], [23.2, 4.7, 24]],
    model: '/assets/arenas/thon_que/',
    skyColor: 0x5a4a52,
    sun: { color: 0xffc888, intensity: 3.1, from: [-9, 8, 5] },
    ambient: { sky: 0xc4c4dc, ground: 0x6a5a40, intensity: 1.4 },
    look: {
      tint: [1.05, 1, 0.93],
      shadow: { color: 0x142046, opacity: 0.42 },
      clouds: { strength: 0.36, size: 12, speed: 0.7 },
      grassRoot: 0.3,
      moss: { color: 0x4d7a2c, amount: 0.55 },
    },
    ground: { medallion: 'stone', soil: 'dirt', hasPaths: true }, // tile.jpg là nền cỏ vẽ tay của Rừng gần thôn, làm sáng hơn
    motes: { color: 0xffd27a, count: 80, size: 0.24 },
    night: {
      skyColor: 0x18213a,
      sun: { color: 0xb4c8ff, intensity: 2.6 },
      ambient: { sky: 0xa4b0dc, ground: 0x50526c, intensity: 2.1 },
      scenery: 0xa6aecf,
      environment: 0.4,
      water: 0x5a6c9c,
      lanterns: { power: 4.4, reach: 1.6, halo: 2.4 },
      motes: 0xd6ff7a,
    },
  },
};

/** Thôn của hai ải cháy bỏ trận trụ truyền tống giữa sân: đánh boss ở đó dễ kẹt. */
const VILLAGE_CLEARED = 5.4;
const OPEN_VILLAGE = {
  clearCentre: VILLAGE_CLEARED,
  pillars: BASE_ARENAS.thon_que.pillars.filter(([x, z]) => Math.hypot(x, z) > VILLAGE_CLEARED),
};

/** Mọi sân: sân gốc, rồi các bản đổi giờ trong ngày và cách bày vật của chúng. Cột và nhà giữ nguyên vì đã dựng sẵn trong hình. */
export const ARENAS: Readonly<Record<ArenaId, ArenaDefinition>> = {
  ...BASE_ARENAS,
  /** Thôn của Chương 1 đang cháy: không còn gà chó, không còn khói bếp, chỉ có lửa và đồ đổ. */
  thon_chay: {
    ...BASE_ARENAS.thon_que,
    ...OPEN_VILLAGE,
    night: BURNING,
    isAlwaysNight: true,
    critters: [],
    smoke: [],
    fires: VILLAGE_FIRES,
    props: RUINED_PROPS,
    motes: { color: 0xff8a30, count: 160, size: 0.2 },
  },
  /** Thôn sau đám cháy, trời xám tro ửng đỏ: lửa chỉ còn vài chỗ, khói bốc từ tro. */
  thon_tro: {
    ...BASE_ARENAS.thon_que,
    ...OPEN_VILLAGE,
    night: {
      ...BURNING,
      skyColor: 0x34161a,
      sun: { color: 0xf09478, intensity: 2.25 },
      ambient: { sky: 0xb48c90, ground: 0x483234, intensity: 1.85 },
      scenery: 0xaa8c8a,
      water: 0x62424a,
    },
    isAlwaysNight: true,
    critters: [],
    smoke: VILLAGE_FIRES.map(([x, y, z]) => [x, y, z] as const),
    fires: VILLAGE_FIRES.filter((_, i) => i % 3 === 0).map(([x, y, z, scale]) => [x, y, z, scale * 0.6] as const),
    props: RUINED_PROPS,
    motes: { color: 0xc8b4b0, count: 140, size: 0.18 },
  },
  /** Tâm Hải: thức hải của nhân vật, nơi đánh Tâm ma. Đài tròn trống trải giữa mặt nước đen, không vật cản. Hình ở mindSeaModel.ts. */
  tam_hai: {
    halfSize: MIND_SEA.radius,
    isRound: true,
    scene: 'mindSea',
    medallionRadius: 3.2,
    pillars: [],
    buildings: [],
    model: '',
    skyColor: 0x140d2c,
    sun: { color: 0xcabfff, intensity: 2.4, from: [-5, 10, 5.5] },
    ambient: { sky: 0xb4a8ee, ground: 0x3a2c5c, intensity: 1.7 },
    motes: { color: 0xc3a4ff, count: 110, size: 0.3 },
  },
  /** Sơn môn lúc chiều tối: nắng cam, đồ bị xô dồn thành vòng như một sàn đấu, nhiều thùng dầu hơn. */
  son_mon_chieu: {
    ...BASE_ARENAS.son_mon,
    skyColor: 0x6a3a4a,
    sun: { ...BASE_ARENAS.son_mon.sun, color: 0xffa860, intensity: 2.6 },
    ambient: { sky: 0xd8a8c0, ground: 0x4a3c48, intensity: 1.3 },
    props: [
      ['jar', -9.8, -9.4], ['jar', 9.8, -9.4], ['basket', -10.4, 10.2], ['jar', 10.4, 10.2], ['deadTree', -13, -1.4], ['deadTree', 13, -1.4],
      ['oilBarrel', -9.4, -4.2], ['oilBarrel', 9.4, -4.2], ['oilBarrel', -9.4, 1.8], ['oilBarrel', 9.4, 1.8], ['oilBarrel', 0, 11.8], ['waterVat', -3.6, 11.4], ['waterVat', 3.6, 11.4],
    ],
    pools: [[-11.6, -12, 1.4], [5.2, 9, 1.5]],
    motes: { color: 0xffb070, count: 90, size: 0.26 },
  },
  /** Đường núi trong đêm: chum và sọt bỏ dọc lối đi phía tây, nhiều cây khô, không có thùng dầu gần giữa sân. */
  rung_thon_dem: {
    ...BASE_ARENAS.rung_thon,
    night: MOONLIT,
    isAlwaysNight: true,
    props: [
      ['basket', -13.2, -9.4], ['jar', -12.4, -7.6], ['basket', -12.8, -2.2, 0.9], ['jar', -13.6, 0.4], ['jar', -12.2, 8.6, 0.85], ['basket', -9.6, 12.4],
      ['deadTree', -3.6, -6.2], ['deadTree', 3.2, 3.6], ['deadTree', 9.2, -3.4], ['deadTree', -8.4, 4.6], ['deadTree', 0.8, -11], ['deadTree', 10.6, 11],
      ['oilBarrel', 13.2, -8.4], ['oilBarrel', 12.4, -9.2], ['waterVat', -2.4, 8.8], ['spring', 13.2, -13],
    ],
    pools: [[4.6, -2, 1.6], [-8, -11.6, 1.4]],
    motes: { color: 0xc8ff86, count: 110, size: 0.3 },
  },
  /** Lối vào hậu sơn ban đêm: đồ của môn phái dồn về hai bên cổng phía bắc, thùng dầu chặn lối. */
  hau_son_dem: {
    ...BASE_ARENAS.hau_son,
    night: MOONLIT,
    isAlwaysNight: true,
    props: [
      ['jar', -4.8, -14.6], ['jar', -3.6, -15, 0.85], ['basket', 3.8, -14.8], ['jar', 5, -14.4], ['plant', -10.2, -12.8], ['plant', 10.2, -12.8],
      ['oilBarrel', -3.4, -10.2], ['oilBarrel', 3.4, -10.2], ['oilBarrel', -4.2, -9.6], ['oilBarrel', 4.2, -9.6],
      ['deadTree', -11, -2.4], ['deadTree', 11, -2.4], ['deadTree', -5.2, 3.4], ['deadTree', 6, 9.6], ['waterVat', 0, -6.4], ['spring', -12, 12],
    ],
    pools: [[2.6, 5.4, 1.6], [-10.2, 2.8, 1.4]],
    motes: { color: 0x9db8ff, count: 90, size: 0.3 },
  },
  /** Ngoại thành Đằng gia trong đêm truy sát: trăng xanh, vạc lửa sáng hơn. */
  dang_gia_dem: { ...BASE_ARENAS.dang_gia, night: { ...MOONLIT, scenery: 0xc4caea, ambient: { ...MOONLIT.ambient, intensity: 2.5 } }, isAlwaysNight: true, motes: { color: 0x9db8ff, count: 80, size: 0.26 } },
  /** Khe Linh Mạch: trời quang lúc sớm, nước còn lặng, ít đồ, để phân biệt với đầm lúc rồng sắp tỉnh. */
  linh_mach_lang: {
    ...BASE_ARENAS.linh_mach,
    skyColor: 0x5a8c94,
    sun: { ...BASE_ARENAS.linh_mach.sun, color: 0xffe8c0, intensity: 2.8 },
    ambient: { sky: 0xd8f2ee, ground: 0x4c7470, intensity: 1.55 },
    props: [
      ['jar', -3.4, -13.8], ['jar', 3.4, -13.8, 0.9], ['basket', -12.4, 9.8], ['jar', 12.6, -10.4],
      ['deadTree', -11.4, -0.6], ['deadTree', 5.8, -11.8], ['spring', 11.4, -12.2],
    ],
    pools: [[-4.6, 11.6, 1.8], [11.2, -4.4, 1.5]],
    motes: { color: 0xfff0b8, count: 70, size: 0.26 },
  },
};
