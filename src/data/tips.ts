/**
 * @file Nhịp hiện mẹo chơi trong trận và điều kiện của từng mẹo.
 * `GameTips` đọc và quyết định lúc hiện. Lời của từng mẹo ở `tips` trong locale.ts.
 */

/** Xếp theo thứ tự ưu tiên khi nhiều mẹo cùng tới lúc. Mỗi mẹo chỉ hiện một lần mỗi ván. */
export const TIP_IDS = ['guard', 'champion', 'tribulation', 'ultimate', 'special', 'dash', 'block', 'stats'] as const;

/**
 * Hai mẹo hiện ngay khi có chuyện, không chờ lượt và không bị ngắt: `cards` giải thích việc gom thẻ, `crush` dạy đỡ đòn không né được của boss.
 */
export const URGENT_TIP_IDS = ['cards', 'crush'] as const;
export type TipId = (typeof TIP_IDS)[number] | (typeof URGENT_TIP_IDS)[number];

/** Mọi thời gian tính bằng giây của ván, nên đứng yên khi game dừng. */
export const TIP_RULES = {
  /** Một mẹo hiện trong chừng này giây. */
  duration: 5,
  /** Thẻ giới thiệu chiêu vừa mở. */
  unlockDuration: 5,
  /** Nghỉ ít nhất chừng này giây giữa hai mẹo. */
  gap: 40,
  /** Mẹo đầu tiên không ra sớm hơn mức này. */
  firstAt: 12,
  /** Linh lực còn dưới phần này thì nhắc về linh lực. */
  lowGuard: 0.3,
  /** Chiêu hồi xong mà để không chừng này giây thì nhắc phím. */
  idleSpecial: 25,
  /** Chưa lướt lần nào tới lúc này thì nhắc. Hai mẹo sau chỉ chờ tới giờ. */
  dashAt: 20,
  blockAt: 75,
  statsAt: 150,
} as const;
