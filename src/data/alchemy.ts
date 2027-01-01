/**
 * @file Số liệu luyện đan (Chương 2 đợt 3): bốn linh dược, sáu đan phương Phàm phẩm, tỉ lệ rơi (kể cả đan phương rơi hiếm ở Chương 1), giá mua bán và tác dụng của đan mang vào trận.
 * Chỉ có số liệu, mọi số đều là ước lượng chưa đo. Luật ở src/engine/systems/Alchemy.ts, tác dụng trong trận ở ElixirSystem.ts, chữ ở `alchemy` trong locale.ts.
 */
import type { HerbGrade } from './herbs';
import type { StageId } from './stages';
import type { StatModifier } from './stats';

export const MATERIAL_IDS = ['huyet_sam', 'han_tam', 'u_minh', 'xich_duong'] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];
export type Materials = Record<MaterialId, number>;
export const MATERIAL_COLORS: Readonly<Record<MaterialId, string>> = { huyet_sam: '#ff6a6a', han_tam: '#7fd4ff', u_minh: '#b88cff', xich_duong: '#ffa63d' };

export const PILL_IDS = ['hoi_xuan', 'tinh_tam', 'cuong_sat', 'kim_cang', 'khinh_than', 'chan_nguyen'] as const;
export type PillId = (typeof PILL_IDS)[number];
export type Elixirs = Record<PillId, number>;

export const noMaterials = (): Materials => ({ huyet_sam: 0, han_tam: 0, u_minh: 0, xich_duong: 0 });
/** Ba ô mang vào trận, vị trí đứng yên theo phím 1, 2, 3; null là ô trống. */
export type Carried = readonly (PillId | null)[];
export const noCarried = (): Carried => [null, null, null];
export const noElixirs = (): Elixirs => ({ hoi_xuan: 0, tinh_tam: 0, cuong_sat: 0, kim_cang: 0, khinh_than: 0, chan_nguyen: 0 });

/** Tác dụng khi uống trong trận: hồi máu ngay, hoặc một buff có giờ. `spiritCap` là phần linh lực tối đa được thêm. */
export interface PillUse {
  heal?: number;
  seconds?: number;
  stats?: readonly StatModifier[];
  spiritCap?: number;
}

export interface PillRecipe {
  materials: Partial<Materials>;
  /** Linh Thạch mỗi lần luyện, thành hay bại đều mất. */
  fee: number;
  /** Giá đan phương ở Thương Các; null là chỉ có đồ rơi. */
  price: number | null;
  /** Đan mang vào trận; không có là đan để dành. */
  use?: PillUse;
  color: string;
}

export const PILLS: Readonly<Record<PillId, PillRecipe>> = {
  hoi_xuan: { materials: { huyet_sam: 2 }, fee: 300, price: 3000, use: { heal: 0.4 }, color: '#ff7b8a' },
  tinh_tam: { materials: { han_tam: 2 }, fee: 300, price: 3000, use: { seconds: 60, stats: [{ stat: 'spirit', add: 0.5 }], spiritCap: 0.3 }, color: '#6ec8ff' },
  cuong_sat: { materials: { u_minh: 1, xich_duong: 1 }, fee: 300, price: null, use: { seconds: 20, stats: [{ stat: 'damage', multiply: 1.25 }] }, color: '#ff5a36' },
  kim_cang: { materials: { huyet_sam: 1, u_minh: 1 }, fee: 300, price: null, use: { seconds: 20, stats: [{ stat: 'finalReduce', add: 0.25 }] }, color: '#f0c763' },
  khinh_than: { materials: { han_tam: 1, xich_duong: 1 }, fee: 300, price: null, use: { seconds: 20, stats: [{ stat: 'moveSpeed', add: 0.3 }] }, color: '#7fe6b0' },
  chan_nguyen: { materials: { huyet_sam: 3, han_tam: 3, u_minh: 3, xich_duong: 3 }, fee: 5000, price: 20000, color: '#c9a0ff' },
};

/** Yêu Hạch: nguyên liệu độ kiếp Kết Đan. Boss của ải theo đồ bậc `gearRealm` chắc chắn cho khi thắng ải. */
export const YAO_CORE = { gearRealm: 2, perBoss: 1, color: '#ff8a4c' } as const;

export const ALCHEMY = {
  successRate: 0.8,
  /** Số loại đan mang vào trận, mỗi loại một viên. */
  carry: 3,
  /** Linh dược theo ải: quái và tinh anh ở ải này rơi loại đó, thắng ải boss được thêm một gốc. Ải không có tên thì không rơi gì. */
  stageMaterial: {
    ha_son: 'huyet_sam', no_cu: 'huyet_sam', dam_suong: 'han_tam', dang_le: 'han_tam',
    truy_sat: 'u_minh', quyet_minh: 'u_minh', thon_chay: 'xich_duong', huyet_cuu: 'xich_duong',
  } as Partial<Record<StageId, MaterialId>>,
  /** Khả năng rơi linh dược và đan phương theo hạng; đan phương chỉ rơi loại chưa có. Boss tính lúc thắng, nên linh dược của boss là chắc chắn. */
  drop: {
    minion: { material: 0.003, recipe: 0.0002 },
    champion: { material: 0.2, recipe: 0.03 },
    boss: { material: 1, recipe: 0.35 },
  },
  /** Ải của vùng này không có linh dược, nhưng vẫn rơi hiếm đan phương trong danh sách (tỉ lệ theo hạng). */
  earlyRecipe: {
    region: 'chapter_1',
    recipes: ['hoi_xuan', 'tinh_tam'] as readonly PillId[],
    drop: { minion: 0.0001, champion: 0.01, boss: 0.1 },
  },
  /** Giá Thương Các thu mua một gốc: linh dược luyện đan, và linh dược Hậu sơn theo phẩm. */
  sell: { material: 150, herb: { pham: 300, linh: 900, thuong: 2700, tien: 8100 } as Readonly<Record<HerbGrade, number>> },
} as const;
