/**
 * @file Ba bậc độ khó của một ải: Thường, Khó, Hiểm. Hệ số máu, sát thương, tốc độ chạy, Linh Thạch, XP, trần cấp, số tinh anh thêm và luật mở bậc.
 * `DifficultySystem` nhân máu, sát thương và lấy lịch tinh anh (`championsOf`), `RunFlow` nhân Linh Thạch, XP và kiểm tra mở khoá,
 * `StageDialog` cho chọn bậc. Ải Luyện tập, trận Tâm ma và Phòng thử luôn ở bậc Thường. Cốt truyện chỉ cần bậc Thường.
 */
import type { ChampionId } from './champions';
import type { StageDefinition, StageId } from './stages';

export type StageTier = 'normal' | 'hard' | 'perilous';
/** Các bậc trên Thường. Sao của chúng lưu riêng, xem `SaveData.tierStars`. */
export type HigherTier = Exclude<StageTier, 'normal'>;

/** Theo thứ tự mở. */
export const STAGE_TIERS: readonly StageTier[] = ['normal', 'hard', 'perilous'];
export const HIGHER_TIERS: readonly HigherTier[] = ['hard', 'perilous'];

export interface TierDefinition {
  /** Nhân với máu của mọi quái, tinh anh và boss. */
  hp: number;
  /** Nhân với mọi sát thương của chúng. */
  damage: number;
  /** Nhân với tốc độ chạy của quái, tinh anh và boss. Không đụng tới đòn lao, đạn hay nhịp ra đòn. */
  speed: number;
  /** Nhân với Linh Thạch kiếm được trong trận, cộng dồn với hệ số khi thắng. */
  stones: number;
  /** Số tinh anh thêm ngoài lịch của ải. */
  champions: number;
  /** Nhân với XP nhặt được. XP cần cho từng cấp không đổi. */
  xp: number;
  /** Số cấp thêm vào `maxLevel` của ải. */
  levels: number;
}

export const TIERS: Readonly<Record<StageTier, TierDefinition>> = {
  normal: { hp: 1, damage: 1, speed: 1, stones: 1, champions: 0, xp: 1, levels: 0 },
  hard: { hp: 1.4, damage: 1.4, speed: 1.05, stones: 1.25, champions: 1, xp: 1.15, levels: 3 },
  perilous: { hp: 1.7, damage: 1.7, speed: 1.1, stones: 1.5, champions: 2, xp: 1.3, levels: 5 },
};

/**
 * Chỗ xếp tinh anh thêm: mốc nằm trong `from`..`to` của thời gian màn, xa nhất khỏi các tinh anh đã có, lúc mở màn và lúc boss ra.
 * `fallback` dùng cho ải không có tinh anh nào để lặp lại (Ngoại môn dậy sóng).
 */
export const TIER_CHAMPION_PLAN: { from: number; to: number; step: number; fallback: ChampionId } = {
  from: 0.2, to: 0.8, step: 0.025, fallback: 'chap_phap',
};

/**
 * Lịch tinh anh của ải ở bậc này. Con thêm lấy trong số tinh anh sẵn có của ải (kể cả tinh anh cuối), nên không mở sớm
 * kỹ năng nào so với bậc Thường.
 */
export function championsOf({ champions, finale }: StageDefinition, tier: StageTier): StageDefinition['champions'] {
  const extra = TIERS[tier].champions;
  if (extra === 0) return champions;
  const { from, to, step, fallback } = TIER_CHAMPION_PLAN;
  const own = [...new Set([...champions.map(({ id }) => id), ...(finale ? [finale] : [])])];
  const pool = own.length > 0 ? own : [fallback];
  const list = [...champions];
  for (let i = 0; i < extra; i++) {
    const taken = [0, 1, ...list.map(({ at }) => at)];
    let best: number = from;
    let room = -1;
    for (let k = 0; from + k * step <= to + 1e-9; k++) {
      const at = from + k * step;
      const gap = Math.min(...taken.map((other) => Math.abs(other - at)));
      if (gap > room + 1e-9) {
        room = gap;
        best = at;
      }
    }
    list.push({ at: best, id: pool[i % pool.length] });
  }
  return list.sort((a, b) => a.at - b.at);
}

/** Số phút đánh quái của ải ở bậc này. */
export const minutesOf = (stage: StageDefinition, tier: StageTier): number =>
  (tier === 'normal' ? undefined : stage.tierPlan?.[tier]?.durationMinutes) ?? stage.durationMinutes;

/** Trần cấp của ải ở bậc này. */
export const maxLevelOf = (stage: StageDefinition, tier: StageTier): number =>
  (tier === 'normal' ? undefined : stage.tierPlan?.[tier]?.maxLevel) ?? stage.maxLevel + TIERS[tier].levels;

/** Số sao của các bậc trên Thường, theo bậc rồi theo ải. Thắng là có ít nhất một sao. */
export type TierStars = Record<HigherTier, Partial<Record<StageId, number>>>;

/** Bậc kế tiếp, null nếu đã là bậc cao nhất. */
export const nextTier = (tier: StageTier): HigherTier | null => (tier === 'normal' ? 'hard' : tier === 'hard' ? 'perilous' : null);

/**
 * Bậc này của ải đã mở chưa: đã thắng Thường thì mở Khó, đã thắng Khó thì mở Hiểm.
 * @param hasWonNormal ô lưu đã từng thắng ải này
 */
export function isTierOpen(tier: StageTier, stage: StageId, hasWonNormal: boolean, tierStars: TierStars | undefined): boolean {
  if (tier === 'normal') return true;
  if (tier === 'hard') return hasWonNormal;
  return (tierStars?.hard[stage] ?? 0) > 0;
}
