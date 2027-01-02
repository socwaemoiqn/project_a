/**
 * @file Số liệu của bảng xếp hạng: hai bảng (cảnh giới, lực chiến), số người hiện trên mỗi bảng và phím mở ở thôn.
 * Dùng ở `cloudApi`, `CloudSync` và `LeaderboardDialog`. Bảng trên máy chủ ở docs/supabase/leaderboard.sql.
 */
export const LEADERBOARD_IDS = ['realm', 'power'] as const;
export type LeaderboardId = (typeof LEADERBOARD_IDS)[number];

export const LEADERBOARD = {
  /** Số người đứng đầu được hiện. Người chơi đứng ngoài số này vẫn thấy hạng của mình ở đáy bảng. */
  size: 50,
  /** Phím mở bảng khi đang ở thôn. */
  villageKey: 'KeyX',
} as const;
