/**
 * @file Độ kiếp và trận Tâm ma (Phase 9A mục 4B): điều kiện độ kiếp, sân đấu, đối thủ, bản của Tâm ma cho chiêu người chơi và các mốc phẩm theo số lần trúng đòn.
 * `TribulationRite` kiểm điều kiện, `DuelSystem` gọi đối thủ, `LoadingFlow` tải sân, `DuelHUD`, `DuelResult` và `SeclusionDialog` chấm phẩm. Đòn của Tâm ma ở `tam_ma` trong enemies.json.
 */
import type { ArenaId } from './arenas';
import { CULTIVATION, CULTIVATION_PHASES } from './cultivation';
import type { BossId } from './enemies';

export const TAM_MA = {
  boss: 'tam_ma',
  /** Bản thử mượn sân Hậu sơn, chưa có sân riêng. */
  arena: 'hau_son',
  /** Chỉ số lấy thẳng từ enemies.json, không theo đường cong độ khó của màn. */
  scale: { hp: 1, damage: 1, speed: 1 },
} as const satisfies { boss: BossId; arena: ArenaId; scale: { hp: number; damage: number; speed: number } };

/**
 * Bản của Tâm ma cho chiêu của người chơi (đòn `mimic`). Hình và tầm lấy từ chiêu gốc; sát thương, thời gian lấy đà và cỡ vùng đặt riêng
 * ở đây theo kiểu chiêu (`slash` là Nhất Kiếm Trảm). `scale` nhân vào bán kính gốc, để người chơi còn kịp chạy ra.
 */
export const MIMIC = {
  forms: {
    slash: { windup: 0.75, damage: 12, scale: 1 },
    cone: { windup: 0.8, damage: 12, scale: 1 },
    eruption: { windup: 0.95, damage: 12, scale: 0.75 },
    snare: { windup: 0.9, damage: 9, scale: 1 },
    drop: { windup: 1, damage: 16, scale: 0.65 },
    gather: { windup: 0.6, damage: 14, scale: 1 },
    /** Giáng Long Chưởng bay thẳng, không xoay quanh người; mỗi lần tung trúng nhiều nhất một lần. */
    dragon: { windup: 1, damage: 18, scale: 1 },
  },
  /**
   * Hoán Vũ của Tâm ma: không gây sát thương và không làm người chơi chậm, chỉ cho Tâm ma chạy nhanh thêm (nhân `haste`).
   * Cơn đầu tới sau `first` giây, `cooldown` tính từ lúc mưa tạnh.
   */
  rain: { first: 10, duration: 8, cooldown: 25, haste: 1.3 },
  knockback: 4,
  /** Nghỉ sau một chiêu mượn. */
  cooldown: 1,
  /** Số chiêu bốc thêm từ kho ngoài hai chiêu đang mang. */
  extra: 2,
  /** Dây leo của Tâm ma giữ chân người chơi chừng này giây. */
  root: 0.4,
  /** Trận hồn kéo người chơi về tâm nhanh chừng này, chậm hơn hẳn tốc độ chạy. */
  pull: 1.6,
  /** Chém kiếm khí xong thì chừng này giây sau Tâm ma mới làm việc khác. */
  slashRecovery: 0.3,
} as const;

/** Bậc tu luyện phải tới mới được độ kiếp: tầng cuối, Hậu kì. */
export const TRIBULATION_STEP = CULTIVATION.layers * CULTIVATION_PHASES.length - 1;

/** Xếp từ thấp lên cao. */
export const TAM_MA_GRADES = ['pham', 'nhan', 'dia', 'thien'] as const;
export type TamMaGrade = (typeof TAM_MA_GRADES)[number];

/** Phẩm cao hơn trong hai phẩm. Thành tích đã đạt không bao giờ tụt. */
export const bestTamMaGrade = (old: TamMaGrade | null, next: TamMaGrade): TamMaGrade =>
  (old && TAM_MA_GRADES.indexOf(old) > TAM_MA_GRADES.indexOf(next) ? old : next);

/** Trúng tối đa `maxHits` lần thì được phẩm đó, xét từ cao xuống. Quá mốc cuối là Phàm. Mốc dự kiến, chốt sau khi người dùng chơi thử. */
const GRADES: readonly { grade: TamMaGrade; maxHits: number }[] = [
  { grade: 'thien', maxHits: 5 },
  { grade: 'dia', maxHits: 7 },
  { grade: 'nhan', maxHits: 10 },
];

/** Số đòn nhiều nhất được trúng để đạt phẩm này, null là chỉ cần thắng. */
export const tamMaMaxHits = (grade: TamMaGrade): number | null => GRADES.find((entry) => entry.grade === grade)?.maxHits ?? null;

export const tamMaGrade = (hits: number): TamMaGrade => GRADES.find(({ maxHits }) => hits <= maxHits)?.grade ?? 'pham';
