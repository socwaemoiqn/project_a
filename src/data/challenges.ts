/**
 * @file Thử thách và thành tựu (Phase 6C mục 4): danh sách, điều kiện và phần thưởng của từng thử thách.
 * `engine/systems/Challenges.ts` xét điều kiện và trao thưởng một lần; đạt rồi thì ô lưu có mốc `challenge:<mã>` (unlocks.ts), nên chiêu mở
 * qua `SKILL_UNLOCKS` như mọi mốc khác. Skin thưởng được ghi vào trường `skins` của ô lưu. `ChallengeBoard` hiện ở bảng Nhân vật, chữ ở `challenges` trong locale.ts.
 */
import type { PresetId } from './characterConfig';
import type { StageId } from './stages';
import type { StageTier } from './tiers';
import type { CollectibleId } from './unlocks';

/** Được ghi vào bản lưu (trong mốc), nên đổi mã thì phải nâng cấp bản lưu. */
export const CHALLENGE_IDS = [
  'no_dash', 'few_hits', 'two_skills', 'win_hard', 'win_perilous', 'chapter_stars', 'tam_ma', 'foundation', 'co_dam_perilous', 'cuu_u_perilous',
] as const;
export type ChallengeId = (typeof CHALLENGE_IDS)[number];

export type ChallengeGoal =
  /** Xét lúc thắng một ải từ `CHALLENGE_FIRST_STAGE` trở đi, bậc nào cũng được: số lần lướt, số đòn trúng hoặc số kỹ năng thường mang vào không quá `max`. */
  | { kind: 'run'; limit: 'dashes' | 'hits' | 'skills'; max: number }
  /** Thắng bậc này, không dùng Thiên Nghịch Châu. `stage` bỏ trống là ải nào cũng được. */
  | { kind: 'tier'; tier: Exclude<StageTier, 'normal'>; stage?: StageId }
  /** Đủ `stars` sao bậc Thường ở mọi ải thật. */
  | { kind: 'stars'; stars: number }
  /** Thắng Tâm ma lúc độ kiếp mà trúng không quá `maxHits` đòn. */
  | { kind: 'tamMa'; maxHits: number }
  | { kind: 'foundation' };

/** Đúng một trong ba: Linh Thạch một lần, skin, hoặc chiêu (mở ở `SKILL_UNLOCKS`). */
export type ChallengeReward = { stones: number; skin?: undefined; art?: undefined }
  | { skin: PresetId; stones?: undefined; art?: undefined }
  | { art: CollectibleId; stones?: undefined; skin?: undefined };

export interface ChallengeDefinition {
  goal: ChallengeGoal;
  reward: ChallengeReward;
}

/** Ba thử thách trong một trận chỉ tính từ ải này trở đi theo thứ tự của `STAGES`. */
export const CHALLENGE_FIRST_STAGE: StageId = 'stage_1';

/** Người dùng duyệt ngày 2026-12-29. Mức Linh Thạch chấm theo độ khó, chưa đo bằng máy chơi thử. */
export const CHALLENGES: Readonly<Record<ChallengeId, ChallengeDefinition>> = {
  no_dash: { goal: { kind: 'run', limit: 'dashes', max: 0 }, reward: { stones: 2000 } },
  few_hits: { goal: { kind: 'run', limit: 'hits', max: 10 }, reward: { stones: 1500 } },
  two_skills: { goal: { kind: 'run', limit: 'skills', max: 2 }, reward: { stones: 1500 } },
  win_hard: { goal: { kind: 'tier', tier: 'hard' }, reward: { stones: 1500 } },
  win_perilous: { goal: { kind: 'tier', tier: 'perilous' }, reward: { stones: 3000 } },
  chapter_stars: { goal: { kind: 'stars', stars: 3 }, reward: { stones: 5000 } },
  tam_ma: { goal: { kind: 'tamMa', maxHits: 5 }, reward: { stones: 2000 } },
  foundation: { goal: { kind: 'foundation' }, reward: { skin: 'bachBao' } },
  co_dam_perilous: { goal: { kind: 'tier', tier: 'perilous', stage: 'co_dam' }, reward: { skin: 'hacBao' } },
  // Ải của Cửu U Yêu Vương là Hậu sơn.
  cuu_u_perilous: { goal: { kind: 'tier', tier: 'perilous', stage: 'stage_1' }, reward: { art: 'bagua' } },
};
