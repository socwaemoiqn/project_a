/**
 * @file Chỉ số của Định Thân Thuật: tốc độ của vòng khí, thời gian quái đứng yên, sát thương lúc hết giờ và hồi chiêu.
 * `FreezeSystem` chạy chiêu, `Enemy.freeze` giữ quái đứng yên, `CharacterController` giữ hồi chiêu.
 */
import type { EnemyRank } from './difficulty';

export interface FreezeEffect {
  /** Số giây đứng yên. */
  seconds: number;
  /** Phần máu mất khi hết giờ đứng yên. */
  damageRatio: number;
  /** `damageRatio` tính theo máu tối đa hay máu hiện tại. */
  basis: 'max' | 'current';
}

const COMMON: FreezeEffect = { seconds: 3, damageRatio: 0.3, basis: 'max' };
const MIGHTY: FreezeEffect = { seconds: 1.5, damageRatio: 0.2, basis: 'current' };

/** Khoảng cách theo đơn vị world, thời gian tính bằng giây. */
export const FREEZE_SPELL = {
  /** Tính từ lúc tung chiêu. */
  cooldown: 15,
  /**
   * Tốc độ lan của vòng khí, đơn vị world mỗi giây. Vòng khí phủ hết sân, và từ góc này sang góc kia phải lan nhanh hơn
   * thời gian đứng yên ngắn nhất trong `effects`, nếu không con vừa hết giờ sẽ bị giữ lại lần nữa.
   */
  speed: 32,
  /** Vòng khí tan trong chừng này giây sau khi phủ hết sân. */
  fadeTime: 0.35,
  /** Tác dụng lên từng hạng quái. Sát thương này không nhân với chỉ số nào của người chơi. */
  effects: { minion: COMMON, elite: COMMON, champion: MIGHTY, boss: MIGHTY } satisfies Record<EnemyRank, FreezeEffect>,
  color: 0xa6ffe6,
} as const;
