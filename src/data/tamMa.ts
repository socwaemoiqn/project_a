/**
 * @file Trận Tâm ma (bản thử, Phase 9A mục 4B): sân đấu, đối thủ và các mốc phẩm theo số lần trúng đòn.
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

export type TamMaGrade = 'thien' | 'dia' | 'nhan' | 'pham';

/** Trúng tối đa `maxHits` lần thì được phẩm đó, xét từ cao xuống. Quá mốc cuối là Phàm. Mốc dự kiến, chốt sau khi người dùng chơi thử. */
const GRADES: readonly { grade: TamMaGrade; maxHits: number }[] = [
  { grade: 'thien', maxHits: 2 },
  { grade: 'dia', maxHits: 5 },
  { grade: 'nhan', maxHits: 10 },
];

export const tamMaGrade = (hits: number): TamMaGrade => GRADES.find(({ maxHits }) => hits <= maxHits)?.grade ?? 'pham';
