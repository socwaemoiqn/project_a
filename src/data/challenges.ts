/**
 * @file Thử thách và thành tựu (Phase 6C mục 4): danh sách, điều kiện và phần thưởng của từng thử thách.
 * `engine/systems/Challenges.ts` xét điều kiện và trao thưởng một lần; đạt rồi thì ô lưu có mốc `challenge:<mã>` (unlocks.ts), nên chiêu mở
 * qua `SKILL_UNLOCKS` như mọi mốc khác. Skin thưởng được ghi vào trường `skins` của ô lưu. `ChallengeBoard` hiện ở bảng Nhân vật, chữ ở `challenges` trong locale.ts.
 */
import type { AnomalyId } from './anomalies';
import type { PresetId } from './characterConfig';
import type { GearGrade } from './gear';
import type { StageId } from './stages';
import type { StageTier } from './tiers';
import type { CollectibleId } from './unlocks';

/** Được ghi vào bản lưu (trong mốc), nên đổi mã thì phải nâng cấp bản lưu. */
export const CHALLENGE_IDS = [
  'no_dash', 'few_hits', 'two_skills', 'win_hard', 'win_perilous', 'chapter_stars', 'tam_ma', 'foundation', 'co_dam_perilous', 'cuu_u_perilous',
  'slay_horde', 'slay_legion', 'boss_unhurt', 'one_skill', 'boss_fast', 'blood_moon', 'mist', 'pacts', 'five_elements',
  'cultivation_top', 'heaven_foundation', 'vuong_body', 'full_set', 'heaven_gear', 'first_fuse',
  'chapter_perilous', 'dragon_clean', 'total_kills', 'total_wins',
  'first_brew', 'brew_master', 'all_recipes', 'three_pills', 'no_pills', 'enhance_4', 'enhance_8', 'enhance_10', 'enhance_all',
  'first_transfer', 'first_extract', 'crystal_5', 'crystal_10',
] as const;
export type ChallengeId = (typeof CHALLENGE_IDS)[number];

/** Bộ đếm cộng dồn của ô lưu, chỉ đếm ván được tính. */
export type TallyId = 'kills' | 'wins' | 'fuses' | 'brews' | 'transfers' | 'extracts';

/** Nhóm trên bảng Thử thách. Thử thách thưởng skin hay chiêu đứng riêng, không theo nhóm. */
export const CHALLENGE_GROUPS = ['combat', 'growth', 'craft', 'milestone'] as const;
export type ChallengeGroup = (typeof CHALLENGE_GROUPS)[number];

export type ChallengeGoal =
  /** Xét lúc thắng một ải từ `CHALLENGE_FIRST_STAGE` trở đi, bậc nào cũng được: số lần lướt, số đòn trúng hoặc số kỹ năng thường học trong trận không quá `max`. */
  | { kind: 'run'; limit: 'dashes' | 'hits' | 'skills'; max: number; hasBoss?: true; stage?: StageId }
  /** Một việc làm được trong một trận thắng, ải nào cũng được: hạ đủ quái, hạ boss đủ nhanh, lấy đủ thẻ Nghịch Thiên, gặp dị tượng, đủ ngũ hành. */
  | { kind: 'kills'; min: number }
  | { kind: 'bossTime'; max: number; stages: readonly StageId[] }
  | { kind: 'pacts'; min: number }
  | { kind: 'anomaly'; id: AnomalyId }
  | { kind: 'fiveElements' }
  /** Thắng trận đã uống đủ `min` viên đan; hoặc thắng một ải Chương 2 mà không uống viên nào. */
  | { kind: 'pills'; min: number }
  | { kind: 'noPills'; region: 'chapter_2' }
  /** Đã học đủ mọi đan phương. */
  | { kind: 'recipes' }
  /** Có `pieces` món đạt cấp cường hóa `level`: một món thì ở đâu cũng được, nhiều món thì phải đang mặc. */
  | { kind: 'enhance'; level: number; pieces: number }
  /** Đang có một viên Huyền Tinh từ cấp `level` trở lên. */
  | { kind: 'crystal'; level: number }
  /** Trạng thái đang có trong ô lưu, nên được công nhận cả khi đạt từ trước. */
  /** Ngưng Khí viên mãn: tầng cuối, Hậu kì. */
  | { kind: 'cultivation' }
  | { kind: 'vuongBody' }
  | { kind: 'gearSet'; pieces: number }
  | { kind: 'gearGrade'; grade: GearGrade }
  | { kind: 'tally'; stat: TallyId; min: number }
  /** Thắng sạch bậc Hiểm ở mọi ải thật. */
  | { kind: 'allTier'; tier: 'perilous' }
  /** Thắng bậc này, không dùng Thiên Nghịch Châu. `stage` bỏ trống là ải nào cũng được. */
  | { kind: 'tier'; tier: Exclude<StageTier, 'normal'>; stage?: StageId }
  /** Đủ `stars` sao bậc Thường ở mọi ải thật. */
  | { kind: 'stars'; stars: number }
  /** Thắng Tâm ma lúc độ kiếp mà trúng không quá `maxHits` đòn. */
  | { kind: 'tamMa'; maxHits: number }
  | { kind: 'foundation'; grade?: 'thien' };

/** Đúng một trong ba: Linh Thạch một lần, skin, hoặc chiêu (mở ở `SKILL_UNLOCKS`). */
export type ChallengeReward = { stones: number; skin?: undefined; art?: undefined }
  | { skin: PresetId; stones?: undefined; art?: undefined }
  | { art: CollectibleId; stones?: undefined; skin?: undefined };

export interface ChallengeDefinition {
  goal: ChallengeGoal;
  reward: ChallengeReward;
  /** Bỏ trống với thử thách thưởng skin hay chiêu. */
  group?: ChallengeGroup;
}

/** Ba thử thách trong một trận chỉ tính từ ải này trở đi theo thứ tự của `STAGES`. */
export const CHALLENGE_FIRST_STAGE: StageId = 'stage_1';

/** Người dùng duyệt ngày 2026-12-29. Mức Linh Thạch chấm theo độ khó, chưa đo bằng máy chơi thử. */
export const CHALLENGES: Readonly<Record<ChallengeId, ChallengeDefinition>> = {
  no_dash: { goal: { kind: 'run', limit: 'dashes', max: 0 }, reward: { stones: 2000 }, group: 'combat' },
  few_hits: { goal: { kind: 'run', limit: 'hits', max: 10 }, reward: { stones: 1500 }, group: 'combat' },
  two_skills: { goal: { kind: 'run', limit: 'skills', max: 2 }, reward: { stones: 1500 }, group: 'combat' },
  win_hard: { goal: { kind: 'tier', tier: 'hard' }, reward: { stones: 1500 }, group: 'milestone' },
  win_perilous: { goal: { kind: 'tier', tier: 'perilous' }, reward: { stones: 3000 }, group: 'milestone' },
  chapter_stars: { goal: { kind: 'stars', stars: 3 }, reward: { stones: 5000 }, group: 'milestone' },
  tam_ma: { goal: { kind: 'tamMa', maxHits: 7 }, reward: { stones: 2000 }, group: 'growth' },
  foundation: { goal: { kind: 'foundation' }, reward: { skin: 'bachBao' } },
  co_dam_perilous: { goal: { kind: 'tier', tier: 'perilous', stage: 'co_dam' }, reward: { skin: 'hacBao' } },
  // Ải của Cửu U Yêu Vương là Hậu sơn.
  cuu_u_perilous: { goal: { kind: 'tier', tier: 'perilous', stage: 'stage_1' }, reward: { art: 'bagua' } },
  // Thêm ngày 2026-12-30. Ngưỡng và mức thưởng là ước chừng, chưa đo.
  slay_horde: { goal: { kind: 'kills', min: 1000 }, reward: { stones: 500 }, group: 'combat' },
  slay_legion: { goal: { kind: 'kills', min: 2200 }, reward: { stones: 1000 }, group: 'combat' },
  boss_unhurt: { goal: { kind: 'run', limit: 'hits', max: 5, hasBoss: true }, reward: { stones: 1500 }, group: 'combat' },
  one_skill: { goal: { kind: 'run', limit: 'skills', max: 1 }, reward: { stones: 1000 }, group: 'combat' },
  boss_fast: { goal: { kind: 'bossTime', max: 60, stages: ['stage_1', 'co_dam'] }, reward: { stones: 1000 }, group: 'combat' },
  blood_moon: { goal: { kind: 'anomaly', id: 'bloodMoon' }, reward: { stones: 750 }, group: 'combat' },
  mist: { goal: { kind: 'anomaly', id: 'mist' }, reward: { stones: 750 }, group: 'combat' },
  pacts: { goal: { kind: 'pacts', min: 3 }, reward: { stones: 1250 }, group: 'combat' },
  five_elements: { goal: { kind: 'fiveElements' }, reward: { stones: 1250 }, group: 'combat' },
  cultivation_top: { goal: { kind: 'cultivation' }, reward: { stones: 1000 }, group: 'growth' },
  heaven_foundation: { goal: { kind: 'foundation', grade: 'thien' }, reward: { stones: 1500 }, group: 'growth' },
  vuong_body: { goal: { kind: 'vuongBody' }, reward: { stones: 750 }, group: 'growth' },
  full_set: { goal: { kind: 'gearSet', pieces: 4 }, reward: { stones: 500 }, group: 'growth' },
  heaven_gear: { goal: { kind: 'gearGrade', grade: 'heaven' }, reward: { stones: 1000 }, group: 'growth' },
  first_fuse: { goal: { kind: 'tally', stat: 'fuses', min: 1 }, reward: { stones: 250 }, group: 'growth' },
  chapter_perilous: { goal: { kind: 'allTier', tier: 'perilous' }, reward: { stones: 2500 }, group: 'milestone' },
  dragon_clean: { goal: { kind: 'run', limit: 'hits', max: 10, stage: 'co_dam' }, reward: { stones: 1250 }, group: 'milestone' },
  total_kills: { goal: { kind: 'tally', stat: 'kills', min: 30000 }, reward: { stones: 1500 }, group: 'milestone' },
  total_wins: { goal: { kind: 'tally', stat: 'wins', min: 50 }, reward: { stones: 1500 }, group: 'milestone' },
  // Chế tạo và luyện đan, người dùng duyệt ngày 2027-01-01. Mức thưởng chưa đo.
  first_brew: { goal: { kind: 'tally', stat: 'brews', min: 1 }, reward: { stones: 300 }, group: 'craft' },
  brew_master: { goal: { kind: 'tally', stat: 'brews', min: 20 }, reward: { stones: 1500 }, group: 'craft' },
  all_recipes: { goal: { kind: 'recipes' }, reward: { stones: 2000 }, group: 'craft' },
  three_pills: { goal: { kind: 'pills', min: 3 }, reward: { stones: 750 }, group: 'craft' },
  no_pills: { goal: { kind: 'noPills', region: 'chapter_2' }, reward: { stones: 1500 }, group: 'craft' },
  enhance_4: { goal: { kind: 'enhance', level: 4, pieces: 1 }, reward: { stones: 500 }, group: 'craft' },
  enhance_8: { goal: { kind: 'enhance', level: 8, pieces: 1 }, reward: { stones: 1500 }, group: 'craft' },
  enhance_10: { goal: { kind: 'enhance', level: 10, pieces: 1 }, reward: { stones: 3000 }, group: 'craft' },
  enhance_all: { goal: { kind: 'enhance', level: 4, pieces: 6 }, reward: { stones: 2000 }, group: 'craft' },
  first_transfer: { goal: { kind: 'tally', stat: 'transfers', min: 1 }, reward: { stones: 250 }, group: 'craft' },
  first_extract: { goal: { kind: 'tally', stat: 'extracts', min: 1 }, reward: { stones: 250 }, group: 'craft' },
  crystal_5: { goal: { kind: 'crystal', level: 5 }, reward: { stones: 750 }, group: 'craft' },
  crystal_10: { goal: { kind: 'crystal', level: 10 }, reward: { stones: 3000 }, group: 'craft' },
};
