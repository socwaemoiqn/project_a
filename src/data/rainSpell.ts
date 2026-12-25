/**
 * @file Chỉ số của Hoán Vũ: mưa kéo dài bao lâu, nhân vật nhanh lên, quái chậm lại và nhận thêm bao nhiêu sát thương.
 * `RainSystem` chạy chiêu và vẽ mưa, `CharacterController` giữ hồi chiêu.
 */
import type { EnemyRank } from './difficulty';

/** Thời gian tính bằng giây. */
export const RAIN_SPELL = {
  /** Mưa rơi trên cả sân trong chừng này giây. */
  duration: 10,
  /** Tính từ lúc mưa tạnh. */
  cooldown: 15,
  /** Nhân với tốc độ chạy của nhân vật. */
  moveSpeed: 1.4,
  /** Nhân với tốc độ đi của quái theo hạng. Không đổi tốc độ của đòn lao tới. */
  enemyPace: { minion: 0.65, elite: 0.65, champion: 0.65, boss: 0.85 } satisfies Record<EnemyRank, number>,
  /** Nhân với mọi sát thương lên quái, trừ sát thương theo phần trăm máu của Định Thân Thuật. */
  damageTaken: 1.25,
  /** Mưa đổ xuống và tạnh dần trong chừng này giây. */
  fadeTime: 0.6,
  color: 0x7fc8ff,
} as const;
