/**
 * @file Số liệu trang bị (Phase 9B bước 1): sáu ô, bốn phẩm, mười hai món thuộc hai bộ, chỉ số mỗi ô được mang, tỉ lệ rơi, giá bán và sức chứa túi.
 * Luật bốc, mặc, bán ở src/engine/systems/Gear.ts; chữ (tên món, ô, bộ) ở locale.ts. `npm run check:gear` kiểm tra trần. Cả hiệu ứng kích hoạt bộ và ghép phẩm cũng khai báo ở đây.
 * Bậc Trúc Cơ (`GEAR_REALM`) làm đồ rơi ở Chương 2 mạnh hơn và có thêm Chính xác; phải đột phá rồi mới mặc được (`canWear`).
 * File này không import giá trị nào để script kiểm tra đọc thẳng được.
 */
import type { StatId } from './stats';
import type { StageTier } from './tiers';

export const GEAR_SLOTS = ['sword', 'bracer', 'crown', 'robe', 'boots', 'pendant'] as const;
export type GearSlot = (typeof GEAR_SLOTS)[number];

/** Xếp từ thấp lên cao, cùng thứ tự với `GRADE_COLORS`. */
export const GEAR_GRADES = ['common', 'spirit', 'earth', 'heaven'] as const;
export type GearGrade = (typeof GEAR_GRADES)[number];

/** Cách sắp và bộ lọc của danh sách trang bị; lựa chọn được nhớ trong cài đặt. */
export const GEAR_SORTS = ['grade', 'power', 'newest', 'slot', 'set'] as const;
export type GearSort = (typeof GEAR_SORTS)[number];
export const GEAR_FILTERS = ['all', ...GEAR_GRADES] as const;
export type GearFilterId = (typeof GEAR_FILTERS)[number];

export const GEAR_SETS = ['fire', 'water', 'phoenix', 'ocean'] as const;
export type GearSetId = (typeof GEAR_SETS)[number];
/** Cảnh giới của từng bộ: ải nào rơi bậc nào thì chỉ ra bộ của bậc đó. Phượng Diệm thiên công, Thương Hải thiên thủ. */
export const SET_REALM: Readonly<Record<GearSetId, number>> = { fire: 1, water: 1, phoenix: 2, ocean: 2 };
/** Bộ Trúc Cơ thay cho bộ Ngưng Khí cùng hệ: dùng để chuyển đồ Trúc Cơ cũ trong ô lưu và để mượn hình khi chưa có ảnh riêng. */
export const SET_ART: Readonly<Record<GearSetId, 'fire' | 'water'>> = { fire: 'fire', water: 'water', phoenix: 'fire', ocean: 'water' };

export type GearId = `${GearSetId}_${GearSlot}`;
export const GEAR_IDS: readonly GearId[] = GEAR_SETS.flatMap((set) => GEAR_SLOTS.map((slot): GearId => `${set}_${slot}`));
export const setOf = (id: GearId): GearSetId => id.slice(0, id.indexOf('_')) as GearSetId;
export const slotOf = (id: GearId): GearSlot => id.slice(id.indexOf('_') + 1) as GearSlot;

/**
 * Chỉ số mỗi ô được mang. Chỉ số đầu là dòng cố định của ô, các chỉ số sau là kho để bốc dòng random (không trùng trên cùng món),
 * nên mỗi ô cần đủ cho món phẩm cao nhất: một dòng cố định và bốn dòng random.
 */
export const SLOT_STATS: Readonly<Record<GearSlot, readonly StatId[]>> = {
  sword: ['damage', 'critChance', 'critDamage', 'finalAmp', 'cooldown'],
  bracer: ['critChance', 'critDamage', 'damage', 'spirit', 'moveSpeed'],
  crown: ['resist', 'recovery', 'maxHp', 'magnet', 'regen'],
  robe: ['maxHp', 'finalReduce', 'regen', 'resist', 'dodge'],
  boots: ['moveSpeed', 'dodge', 'recovery', 'finalReduce', 'magnet'],
  pendant: ['cooldown', 'spirit', 'magnet', 'damage', 'finalAmp'],
};

/**
 * Một điểm chỉ số đáng bao nhiêu (0.004 là 0,4%), chọn để số ô mang chỉ số đó nhân 50 điểm (dòng Thiên cao nhất) chạm `GEAR_CAPS`;
 * phần dư bị cắt. Thời gian hồi ghi số dương, khi cộng vào thì đổi dấu.
 */
export const GEAR_POINT: Readonly<Record<StatId, number>> = {
  damage: 0.00405, maxHp: 0.006, critDamage: 0.006, regen: 0.006,
  critChance: 0.0025, cooldown: 0.0025,
  dodge: 0.002, finalReduce: 0.002, finalAmp: 0.002,
  moveSpeed: 0.0035, magnet: 0.00405, resist: 0.0045, recovery: 0.005, spirit: 0.0045, accuracy: 0.002,
};

/** Điểm bốc của một dòng theo phẩm của dòng, tính cả hai đầu. */
export const LINE_POINTS: Readonly<Record<GearGrade, readonly [min: number, max: number]>> = {
  common: [5, 15],
  spirit: [15, 25],
  earth: [25, 35],
  heaven: [35, 50],
};

/** Trần của phần món đồ ở mỗi chỉ số, đạt được khi đủ bộ Thiên bốc tốt nhất. Mốc bộ cộng thêm ngoài trần này. */
export const GEAR_CAPS: Readonly<Record<StatId, number>> = {
  damage: 0.6, maxHp: 0.6, critDamage: 0.6, regen: 0.6,
  critChance: 0.25, cooldown: 0.25,
  dodge: 0.2, finalReduce: 0.2, finalAmp: 0.2,
  moveSpeed: 0.35, magnet: 0.6, resist: 0.45, recovery: 0.5, spirit: 0.45, accuracy: 0.25,
};

/** Bậc cảnh giới của một món: 1 là Ngưng Khí, 2 là Trúc Cơ (rơi ở ải Chương 2). Nhân vào điểm mỗi dòng và giá bán. */
export const GEAR_REALM: Readonly<Record<number, { points: number; price: number }>> = { 1: { points: 1, price: 1 }, 2: { points: 1.5, price: 2 } };

/** Người còn ở Ngưng Khí chưa mặc được món bậc Trúc Cơ. */
export const canWear = (realm: number, isFoundation: boolean): boolean => realm < 2 || isFoundation;

/** Chỉ số chỉ bốc được trên món bậc Trúc Cơ, theo ô. */
export const REALM_STATS: Readonly<Partial<Record<GearSlot, readonly StatId[]>>> = { sword: ['accuracy'], bracer: ['accuracy'], crown: ['accuracy'] };

/** Các chỉ số mà món ở ô này, bậc này bốc được; dòng đầu là dòng chính. */
export const slotStats = (slot: GearSlot, realm: number): readonly StatId[] =>
  (realm >= 2 ? [...SLOT_STATS[slot], ...(REALM_STATS[slot] ?? [])] : SLOT_STATS[slot]);

/** Khoảng điểm của một dòng theo phẩm và bậc cảnh giới. */
export function linePointsOf(grade: GearGrade, realm: number): readonly [min: number, max: number] {
  const [min, max] = LINE_POINTS[grade];
  const { points } = GEAR_REALM[realm] ?? GEAR_REALM[1];
  return [Math.round(min * points), Math.round(max * points)];
}

/** Trần của một chỉ số khi đang mặc các món này: món Trúc Cơ nới trần theo số món đang mặc, đủ sáu món là thêm một nửa. */
export function gearCap(stat: StatId, worn: readonly { realm: number }[]): number {
  const share = worn.filter((item) => item.realm >= 2).length / GEAR_SLOTS.length;
  return GEAR_CAPS[stat] * (1 + share * (GEAR_REALM[2].points - 1));
}

/** Giá bán gốc (Linh Thạch) của từng phẩm. Món phẩm thứ n có một dòng cố định và n dòng random, mỗi dòng một phẩm từ Phàm lên tới phẩm của món. */
export const GEAR_PRICE: Readonly<Record<GearGrade, number>> = { common: 60, spirit: 200, earth: 600, heaven: 2000 };

export const GEAR_DROP = {
  /** Tỉ lệ phần trăm ra Phàm, Linh, Địa, Thiên theo bậc của ải. */
  odds: { normal: [70, 25, 5, 0], hard: [50, 35, 13, 2], perilous: [30, 40, 24, 6] } satisfies Record<StageTier, readonly number[]>,
  /** Tinh anh giữa trận rơi một món với tỉ lệ này. Boss và tinh anh cuối thì chắc chắn rơi. */
  championChance: 0.5,
  /** Khả năng ra 1, 2, 3 món khi hạ tinh anh cuối và boss. Mỗi danh sách cộng lại bằng 1. */
  finaleCounts: [0.5, 0.5],
  bossCounts: [0.5, 0.35, 0.15],
  /** Sau chừng này boss Khó hoặc Hiểm liên tiếp không ra Địa trở lên thì món kế ít nhất là Địa. */
  pityAfter: 20,
} as const;

/** Ghép `count` món cùng ô cùng phẩm ra một món phẩm cao hơn. `cost` là Linh Thạch theo phẩm của nguyên liệu; phẩm Thiên không ghép nữa. */
export const GEAR_FUSE: Readonly<{ count: number; cost: Partial<Record<GearGrade, number>> }> = {
  count: 3,
  cost: { common: 500, spirit: 2000, earth: 8000 },
};

/** Số món túi chứa được, kể cả món đang mặc. */
export const GEAR_BAG_SIZE = 100;
/** Từ chừng này món thì báo túi gần đầy. */
export const GEAR_BAG_WARN = 90;
/** Khi túi đầy, chỉ những phẩm này được tự ghép và tự bán, xếp từ thấp lên. Địa và Thiên không bao giờ bị tự đụng tới. */
export const GEAR_AUTO_GRADES: readonly GearGrade[] = ['common', 'spirit'];

/** Chỉ số, điểm bốc được và phẩm của dòng. */
export type GearLine = readonly [stat: StatId, points: number, grade: GearGrade];

/** Phần chỉ số một dòng cộng thêm. */
export const lineValue = ([stat, points]: GearLine): number => Math.round(points * GEAR_POINT[stat] * 1000) / 1000;

export interface GearItem {
  /** Số riêng trong ô lưu. */
  uid: number;
  id: GearId;
  set: GearSetId;
  grade: GearGrade;
  /** Cảnh giới của món: 1 là Ngưng Khí. */
  realm: number;
  /** Cấp cường hoá, 0 tới `ENHANCE_MAX` (enhance.ts). */
  level: number;
  /** Điểm Huyền Tinh đã tiêu thành công vào món, để tách lấy lại; và số lần đập thất bại liên tiếp của cấp đang đập. */
  spent: number;
  fails: number;
  /** Điểm giá: số Linh Thạch nhận khi bán. */
  price: number;
  /** Dòng đầu là dòng cố định của ô (phẩm của món), sau đó là các dòng random từ Phàm lên. */
  lines: readonly GearLine[];
  locked: boolean;
}

export interface GearBag {
  items: readonly GearItem[];
  equipped: Readonly<Partial<Record<GearSlot, number>>>;
  /** Món không vừa túi lúc kết thúc ván, chờ người chơi đổi; rời bảng tổng kết thì tự bán. */
  overflow: readonly GearItem[];
  nextUid: number;
  /** Số boss Khó, Hiểm liên tiếp chưa ra Địa trở lên. */
  pity: number;
}

/**
 * Mốc kích hoạt bộ. Mốc 2 cộng chỉ số (`stats`, ngoài trần của món), mốc 4 thêm một hiệu ứng.
 * Liệt Hỏa: sát thương hệ Hỏa; quái đang cháy chết thì nổ, gây `share` máu tối đa của con đó. Huyền Thủy: hồi linh lực; đỡ hoàn hảo đóng băng quái quanh người.
 * Phượng Diệm (công): chí mạng; hạ đủ `kills` quái thì cầu lửa rơi xuống chỗ đông nhất. Thương Hải (thủ): máu và giảm thương;
 * định kỳ nhận khiên bằng `share` máu tối đa, khiên vỡ thì đẩy lùi và đóng băng quái quanh người.
 */
export const SET_BONUS = {
  pieces: [2, 4],
  fire: { stats: {}, elementDamage: 0.1, burst: { radius: 2.2, share: 0.25 } },
  water: { stats: { spirit: 0.1 }, freeze: { radius: 3.5, seconds: 1.5 } },
  phoenix: { stats: { critChance: 0.08, critDamage: 0.2 }, meteor: { kills: 25, count: 3, radius: 2.4, damage: 90, fall: 0.55 } },
  ocean: { stats: { maxHp: 0.12, finalReduce: 0.06 }, ward: { interval: 15, share: 0.15, radius: 3.5, damage: 20, knockback: 4, seconds: 1.5 } },
} as const;

/** Mốc đang đạt của từng bộ: 0, 2 hoặc 4. */
export type SetTiers = Readonly<Record<GearSetId, 0 | 2 | 4>>;

/** Chưa mặc bộ nào. */
export const NO_SETS: SetTiers = { fire: 0, water: 0, phoenix: 0, ocean: 0 };

export const emptyGearBag = (): GearBag => ({ items: [], equipped: {}, overflow: [], nextUid: 1, pity: 0 });
