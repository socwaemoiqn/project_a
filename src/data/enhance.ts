/**
 * @file Số liệu Huyền Tinh và cường hoá trang bị (Chương 2 đợt 2): điểm của mỗi cấp Huyền Tinh, điểm cần để lên cấp, phí, tỉ lệ,
 * phần chỉ số mỗi cấp cộng thêm, và số Huyền Tinh rơi trong trận. Luật ở src/engine/systems/Enhance.ts; chữ ở `craft` trong locale.ts.
 * File này không import giá trị nào để script kiểm tra đọc thẳng được.
 */
import type { GearSlot } from './gear';
import type { StatId } from './stats';

/** Số cấp Huyền Tinh, và cấp cường hoá cao nhất. */
export const CRYSTAL_LEVELS = 10;
export const ENHANCE_MAX = 10;

/** Bậc cảnh giới của Huyền Tinh, cùng số với bậc món đồ: 1 Ngưng Khí, 2 Trúc Cơ. Viên bậc nào dùng cho đồ bậc đó trở xuống. */
export const CRYSTAL_REALMS = [1, 2] as const;
export type CrystalRealm = (typeof CRYSTAL_REALMS)[number];

/** Số viên theo `[bậc - 1][cấp - 1]`. */
export type CrystalBag = readonly (readonly number[])[];
export const noCrystals = (): number[][] => CRYSTAL_REALMS.map(() => Array.from({ length: CRYSTAL_LEVELS }, () => 0));

/** Ghép chừng này viên cùng cấp, cùng bậc ra một viên cấp kế; điểm của viên cấp kế cũng gấp chừng đó. */
export const CRYSTAL_FUSE = 3;
export const crystalPoints = (level: number): number => CRYSTAL_FUSE ** (level - 1);

export const ENHANCE = {
  /** Hệ số nhân điểm cần của mọi cấp, mọi bậc. Muốn cường hoá khó hơn hay dễ hơn thì chỉ sửa số này. */
  needRate: 1.8,
  /** Điểm gốc để lên +1 tới +10 với đồ Trúc Cơ; `realmNeed` nhân vào cho bậc khác, rồi nhân `needRate`. */
  need: [10, 30, 80, 200, 450, 1000, 2200, 5000, 12000, 28000],
  realmNeed: { 1: 1 / 2, 2: 1, 3: 3, 4: 9 } as Readonly<Record<number, number>>,
  /** Tỉ lệ thành công thấp nhất được phép đập. */
  minRate: 0.25,
  /** Thất bại thì hoàn Linh Thạch và Huyền Tinh theo bậc tỉ lệ lúc đập: `[tỉ lệ từ, phần hoàn]`, từ cao xuống. */
  refundBands: [[0.9, 0.8], [0.8, 0.7], [0.7, 0.6], [0.6, 0.5], [0.5, 0.4], [0.4, 0.3], [0.3, 0.2], [0, 0.1]],
  /** Tách thì hoàn phần này của Huyền Tinh đã tiêu. */
  extractRefund: 0.7,
  /** Linh Thạch: phí đập, tách, chuyển đều nhân với số cấp. */
  fee: 100,
  extractFee: 100,
  transferFee: 200,
  /** Phần chỉ số mỗi cấp cộng thêm vào mọi dòng của món. */
  bonus: [0.04, 0.04, 0.04, 0.04, 0.06, 0.06, 0.06, 0.1, 0.1, 0.1],
} as const;

/**
 * Tỉ lệ thành công và phần hoàn khi bỏ vào `share` phần điểm cần. Tỉ lệ thấp hơn phần điểm đã bỏ đúng bằng mức để hoàn không thành lời:
 * trung bình lên một cấp luôn tốn ít nhất bằng đập thẳng 100%. Bậc lấy theo tỉ lệ; giữa hai bậc thì giữ ngay dưới bậc trên.
 */
export function rateOf(share: number): { rate: number; refund: number } {
  if (share >= 1) return { rate: 1, refund: 0 };
  let ceiling = 1;
  for (const [from, refund] of ENHANCE.refundBands) {
    const rate = (share * (1 - refund)) / (1 - share * refund);
    if (rate >= from - 1e-9) return { rate: Math.max(0, Math.min(rate, ceiling - 0.001)), refund };
    ceiling = from;
  }
  return { rate: 0, refund: 0 };
}

/** Phần điểm cần phải bỏ để đạt tỉ lệ `rate`: ngược của `rateOf`. */
export function shareFor(rate: number): number {
  if (rate >= 1) return 1;
  const refund = ENHANCE.refundBands.find(([from]) => rate >= from - 1e-9)?.[1] ?? 0;
  return rate / (1 - refund + rate * refund);
}

/** Hệ số nhân chỉ số của món ở cấp cường hoá này. */
export const enhanceScale = (level: number): number => 1 + ENHANCE.bonus.slice(0, level).reduce((total, add) => total + add, 0);

/** Điểm cần để lên từ `level - 1` tới `level` với món bậc `realm`. */
export const needOf = (level: number, realm: number): number => Math.max(1, Math.round(ENHANCE.need[level - 1] * (ENHANCE.realmNeed[realm] ?? 1) * ENHANCE.needRate));

/** Tổng điểm đã "nằm" trong một món ở cấp này, nếu mỗi cấp đều bỏ đủ 100%. */
export const totalNeed = (level: number, realm: number): number =>
  Array.from({ length: level }, (_, index) => needOf(index + 1, realm)).reduce((total, points) => total + points, 0);

/** Thương Các bán một ít Huyền Tinh Trúc Cơ cấp thấp, chỉ khi đã Trúc Cơ; giá đắt để đồ rơi vẫn là nguồn chính. */
/**
 * Dòng kích hoạt: mỗi ô có ba dòng cố định mở ở `ACTIVATION_LEVELS`. Kiếm, ngọc bội thiên công; đạo quan, đạo bào thiên thủ;
 * hộ uyển, đạo hài tiện ích. Cộng ngoài trần của trang bị. Số ghi cho đồ Trúc Cơ, bậc khác nhân `ACTIVATION_REALM`; hồi chiêu ghi số dương.
 */
export const ACTIVATION_LEVELS = [4, 8, 10] as const;
export const ACTIVATIONS: Readonly<Record<GearSlot, readonly (readonly [StatId, number])[]>> = {
  sword: [['damage', 0.06], ['critChance', 0.05], ['finalAmp', 0.05]],
  pendant: [['accuracy', 0.05], ['critDamage', 0.15], ['cooldown', 0.06]],
  crown: [['bossReduce', 0.04], ['regen', 0.15], ['maxHp', 0.1]],
  robe: [['maxHp', 0.08], ['finalReduce', 0.05], ['dodge', 0.05]],
  bracer: [['spirit', 0.1], ['healing', 0.08], ['cooldown', 0.05]],
  boots: [['moveSpeed', 0.06], ['magnet', 0.2], ['moveSpeed', 0.08]],
};
export const ACTIVATION_REALM: Readonly<Record<number, number>> = { 1: 2 / 3, 2: 1 };

export const activationsOf = (slot: GearSlot, realm: number, level: number) => ACTIVATIONS[slot].map(([stat, value], index) => ({
  level: ACTIVATION_LEVELS[index], stat, value: Math.round(value * (ACTIVATION_REALM[realm] ?? 1) * 1000) / 1000, isOn: level >= ACTIVATION_LEVELS[index],
}));

export const CRYSTAL_SHOP = { realm: 2, level: 1, pricePerPoint: 500 } as const;

/** Bậc của viên rơi trong trận là bậc đồ của ải (`gearRealm` trong stages.ts): Chương 1 ra Ngưng Khí, Chương 2 ra Trúc Cơ. */
export const CRYSTAL_DROP = {
  /** Quái con: khả năng rơi một viên, và cấp thấp nhất, cao nhất. */
  minion: { chance: 0.03, count: [1, 1], level: [1, 2] },
  champion: { count: [3, 5], level: [2, 4] },
  /** Boss và tinh anh cuối. Ải khó nhất rơi cấp cao hơn một bậc (`hardStage`). */
  boss: { count: [5, 8], level: [3, 5] },
  hardStage: { difficulty: 5, bonus: 1 },
  /** Số viên cộng thêm của boss theo bậc của ải. */
  tierCount: { normal: 0, hard: 2, perilous: 4 },
} as const;
