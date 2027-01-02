/**
 * @file Dữ liệu lên cấp: tu vi bị động, Thẻ Nghịch Thiên (tối đa `PACT_LIMIT` mỗi trận, có thẻ cho sống lại), trọng số bốc thẻ, lượt đổi thẻ và bỏ qua, và Linh Khí.
 * `UpgradeSystem` bốc thẻ, `PickupSystem` và `XPOrb` dùng phần Linh Khí, `LevelUpModal` hiển thị.
 */
import type { StatId, StatModifier } from './stats';
import type { SkillId } from './skills';

/** Tu vi bị động: sát thương, tốc độ, máu tối đa, tầm hút Linh Khí, hồi chiêu, hồi máu, chí mạng và linh lực. */
export type PassiveId = 'damage' | 'moveSpeed' | 'maxHp' | 'magnet' | 'cooldown' | 'regen' | 'critChance' | 'spirit';

export interface PassiveDefinition {
  /** Chỉ số được tăng. */
  stat: StatId;
  /** Mỗi cấp cộng thêm chừng này vào hệ số gốc là 1. Âm là giảm. */
  perLevel: number;
  maxLevel: number;
  /** Trọng số khi bốc thẻ. Lớn hơn thì hay ra hơn. */
  weight: number;
}

export const PASSIVES: Readonly<Record<PassiveId, PassiveDefinition>> = {
  damage: { stat: 'damage', perLevel: 0.08, maxLevel: 5, weight: 6 },
  moveSpeed: { stat: 'moveSpeed', perLevel: 0.04, maxLevel: 5, weight: 5 },
  maxHp: { stat: 'maxHp', perLevel: 0.15, maxLevel: 5, weight: 5 },
  magnet: { stat: 'magnet', perLevel: 0.3, maxLevel: 5, weight: 4 },
  cooldown: { stat: 'cooldown', perLevel: -0.06, maxLevel: 5, weight: 5 },
  // Nhân với `HP_REGEN`: mỗi cấp cộng thêm đúng bằng mức hồi máu gốc.
  regen: { stat: 'regen', perLevel: 1, maxLevel: 5, weight: 5 },
  // Gốc 0, nên cộng thẳng vào tỉ lệ chí mạng.
  critChance: { stat: 'critChance', perLevel: 0.03, maxLevel: 5, weight: 5 },
  spirit: { stat: 'maxSpirit', perLevel: 0.1, maxLevel: 5, weight: 4 },
};

export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];

/** Trọng số của thẻ kỹ năng: nhận kỹ năng mới, nâng kỹ năng đang có, và lên tối thượng. */
export const SKILL_WEIGHT = { unlock: 6, upgrade: 9, ultimate: 40 } as const;

/** Thẻ Nghịch Thiên: rất mạnh nhưng có giá, mỗi thẻ lấy được một lần và cộng một bậc Thiên Phạt (tribulation.ts). */
export type PactId = 'huyet_te' | 'cuong_tam' | 'ma_khu' | 'pha_khong' | 'nghich_menh' | 'sat_luc_dao' | 'hu_anh' | 'phe_linh' | 'bat_diet';

/** Mọi dòng đều nhân sau tu vi, nên phần được và phần mất luôn đúng như ghi trên thẻ. */
export const PACTS: Readonly<Record<PactId, readonly StatModifier[]>> = {
  huyet_te: [{ stat: 'damage', multiply: 1.4 }, { stat: 'maxHp', multiply: 0.8 }],
  cuong_tam: [{ stat: 'cooldown', multiply: 0.75 }, { stat: 'moveSpeed', multiply: 0.85 }],
  ma_khu: [{ stat: 'maxHp', multiply: 1.4 }, { stat: 'cooldown', multiply: 1.15 }],
  pha_khong: [{ stat: 'moveSpeed', multiply: 1.3 }, { stat: 'cooldown', multiply: 0.85 }, { stat: 'maxHp', multiply: 0.75 }],
  nghich_menh: [{ stat: 'damage', multiply: 1.25 }, { stat: 'magnet', multiply: 0.4 }],
  sat_luc_dao: [{ stat: 'critChance', add: 0.15 }, { stat: 'maxHp', multiply: 0.75 }],
  hu_anh: [{ stat: 'dodge', add: 0.22 }, { stat: 'damage', multiply: 0.85 }],
  phe_linh: [{ stat: 'damage', multiply: 1.6 }, { stat: 'regen', multiply: 0 }],
  bat_diet: [{ stat: 'maxHp', multiply: 0.75 }],
};

/** Thẻ cho sống lại một lần mỗi trận, với chừng này phần máu tối đa. */
export const PACT_REVIVE: Readonly<Partial<Record<PactId, number>>> = { bat_diet: 0.5 };

/** Số Thẻ Nghịch Thiên nhiều nhất lấy được trong một trận, cũng là bậc Thiên Phạt cao nhất. */
export const PACT_LIMIT = 5;

/** Thẻ chặn hồi máu: tự hồi, rương, linh tuyền, thẻ Cơ Duyên và bỏ qua thẻ. Đan Dược nhặt trên sân vẫn hồi, Bất Diệt vẫn cho đứng dậy. */
export const PACT_NO_HEAL: readonly PactId[] = ['phe_linh'];

/** Vừa đứng dậy thì chừng này giây không nhận gì cả. */
export const REVIVE_GUARD = 2;

export const PACT_IDS = Object.keys(PACTS) as PactId[];

/** Từ cấp này, mỗi lần bốc thẻ có chừng này xác suất một thẻ thường được thay bằng Thẻ Nghịch Thiên. */
export const PACT_OFFER = { minLevel: 4, chance: 0.35 } as const;

/** Số thẻ mỗi lần lên cấp. */
export const CHOICE_COUNT = 3;

/** Tu vi đi kèm phải đạt cấp này thì kỹ năng ở cấp tối đa mới lên tối thượng được. */
export const ULTIMATE_PASSIVE_LEVEL = 1;

/**
 * Tới `fromLevel` thì mỗi cấp mở bảng thẻ một lần. Sau đó đủ `size` thẻ chờ bảng mới tự mở, để đỡ ngắt nhịp. Người chơi mở sớm
 * được bằng phím F; boss sắp ra hoặc đã đạt cấp tối đa thì bảng mở dù chưa đủ thẻ.
 */
export const CARD_BATCH = { fromLevel: 5, size: 2 } as const;

/** Số lượt đổi thẻ và bỏ qua trong một ván. Bỏ qua thì hồi `SKIP_HEAL` phần máu. */
export const REROLLS = 3;
export const SKIPS = 3;
export const SKIP_HEAL = 0.2;

/** Khi mọi thứ đã đạt cấp tối đa thì lên cấp chỉ hồi chừng này phần máu, và game không dừng. */
export const MAXED_HEAL = 0.25;

/** Linh Khí rơi ra từ quái. */
export const XP_ORB = {
  /** Số viên tối đa trên sân. Đầy thì XP dồn vào một viên có sẵn. */
  maxAlive: 240,
  /** Bán kính hút gốc, đo từ tâm người chơi. */
  magnetRadius: 2.2,
  collectRadius: 0.5,
  /** Viên bị hút tăng tốc dần cho tới `maxSpeed`. Gia tốc lúc đầu, và phần tăng thêm sau mỗi giây bay. */
  acceleration: 10,
  accelerationGain: 80,
  maxSpeed: 17,
  /** Góc lệch khỏi người chơi lúc bắt đầu bay, tính bằng radian. Trên π/2 thì viên đá bật ra ngoài một chút. */
  curveAngle: 2.2,
  /** Góc lệch về 0 sau chừng này giây, cộng thêm theo mỗi đơn vị khoảng cách để viên ở xa cũng lượn. */
  curveTime: 0.45,
  curveTimePerUnit: 0.02,
  /** Văng khỏi chỗ quái chết một khoảng ngẫu nhiên giữa hai số này. */
  scatterMin: 0.35,
  scatterMax: 0.8,
} as const;

/** Màu và cỡ theo lượng XP của viên, xếp từ thấp đến cao: lam, ngọc, kim. */
export const ORB_TIERS = [
  { minXp: 0, color: 0x59e6ff, size: 0.34 },
  { minXp: 3, color: 0x4dff9a, size: 0.42 },
  { minXp: 10, color: 0xffc93d, size: 0.54 },
] as const;

/** Một thẻ để chọn khi lên cấp. `level` là cấp sẽ đạt được; kỹ năng ở cấp 1 là kỹ năng mới, quá cấp cuối là tối thượng. */
export type UpgradeChoice =
  | { kind: 'skill'; id: SkillId; level: number }
  | { kind: 'passive'; id: PassiveId; level: number }
  | { kind: 'pact'; id: PactId; level: 1 };
