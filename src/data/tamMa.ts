/**
 * @file Trận Tâm ma (bản thử, Phase 9A mục 4B): sân đấu, đối thủ, bản của Tâm ma cho chiêu người chơi và các mốc phẩm theo số lần trúng đòn.
 * `DuelSystem` gọi đối thủ, `LoadingFlow` tải sân, `DuelHUD` và `DuelResult` chấm phẩm. Đòn của Tâm ma ở `tam_ma` trong enemies.json.
 */
import type { ArenaId } from './arenas';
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
  },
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

export type TamMaGrade = 'thien' | 'dia' | 'nhan' | 'pham';

/** Trúng tối đa `maxHits` lần thì được phẩm đó, xét từ cao xuống. Quá mốc cuối là Phàm. Mốc dự kiến, chốt sau khi người dùng chơi thử. */
const GRADES: readonly { grade: TamMaGrade; maxHits: number }[] = [
  { grade: 'thien', maxHits: 2 },
  { grade: 'dia', maxHits: 5 },
  { grade: 'nhan', maxHits: 10 },
];

export const tamMaGrade = (hits: number): TamMaGrade => GRADES.find(({ maxHits }) => hits <= maxHits)?.grade ?? 'pham';
