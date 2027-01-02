/**
 * @file Lực chiến: một con số gộp các chỉ số của người chơi, chỉ để so sánh trước và sau khi đổi đồ, không tham gia tính sát thương.
 * Bảng Nhân vật (`CharacterSheet`, `GearSheet`) hiện, và Chọn Ải so với mức đề xuất của ải (`advisedPower`).
 */
import type { GearSetId, SetTiers } from './gear';
import type { StatId } from './stats';
import type { StageTier } from './tiers';

/** Công lực của người chưa có nguồn chỉ số nào. */
export const POWER_BASE = 1000;
/** Mỗi phần cộng thêm của chỉ số phụ đáng bao nhiêu trong lực chiến. */
export const POWER_UTILITY: Readonly<Partial<Record<StatId, number>>> = { moveSpeed: 0.1, spirit: 0.1, maxSpirit: 0.1, resist: 0.1, recovery: 0.05, regen: 0.05, magnet: 0.02 };

/** Điểm cố định của hiệu ứng kích hoạt bộ không nằm trong chỉ số, theo mốc 2 và 4 món. Mốc 2 Huyền Thủy đã tính qua hồi linh lực. */
export const POWER_SET: Readonly<Record<GearSetId, Readonly<Record<2 | 4, number>>>> = {
  fire: { 2: 20, 4: 60 }, water: { 2: 0, 4: 60 }, phoenix: { 2: 0, 4: 80 }, ocean: { 2: 0, 4: 80 },
};
/** Tỉ lệ lực chiến trên mức đề xuất: từ `easy` là Dễ, từ `fit` là Vừa sức, thấp hơn là Khó. */
export const POWER_BANDS = { easy: 1.15, fit: 0.9 } as const;
export type PowerRating = 'easy' | 'fit' | 'hard';

export const powerRating = (power: number, advised: number): PowerRating =>
  (power >= advised * POWER_BANDS.easy ? 'easy' : power >= advised * POWER_BANDS.fit ? 'fit' : 'hard');

export function setPower(tiers: SetTiers): number {
  return (Object.keys(POWER_SET) as GearSetId[]).reduce((sum, set) => sum + (tiers[set] >= 2 ? POWER_SET[set][2] : 0) + (tiers[set] >= 4 ? POWER_SET[set][4] : 0), 0);
}

/** Căn của (sức đánh × sức chịu), nhân phần chỉ số phụ, cộng điểm kích hoạt bộ. Hệ số nhân gốc 1, phần trăm gốc 0, như `StatSheet.values`. */
export function combatPower(values: Readonly<Record<StatId, number>>, tiers?: SetTiers): number {
  const { damage, finalAmp, critChance, critDamage, cooldown, maxHp, dodge, finalReduce, accuracy } = values;
  const offense = (damage * (1 + finalAmp) * (1 + critChance * (critDamage - 1)) * (1 + accuracy)) / cooldown;
  const defence = maxHp / ((1 - dodge) * (1 - finalReduce));
  let utility = 1;
  for (const [stat, weight] of Object.entries(POWER_UTILITY) as [StatId, number][]) {
    const isRatio = stat === 'resist' || stat === 'recovery';
    utility += (values[stat] - (isRatio ? 0 : 1)) * weight;
  }
  return Math.round(POWER_BASE * Math.sqrt(offense * defence) * utility) + (tiers ? setPower(tiers) : 0);
}

/** Mức đề xuất của bậc Khó, Hiểm so với bậc Thường. Tự đề xuất, chưa đo (người dùng đồng ý ngày 2026-12-30). */
export const ADVISED_TIER: Readonly<Record<StageTier, number>> = { normal: 1, hard: 1.5, perilous: 2 };
