/**
 * @file Các bản nhạc nền: file, độ dài vòng lặp và độ to.
 * `MusicPlayer` và `AudioSFX` phát nhạc theo bảng này. File do `npm run music` tạo từ scripts/music/.
 */

/** Nhạc nền: màn hình bắt đầu, trong màn, và lúc đánh boss. */
export type MusicId = 'menu' | 'stage' | 'boss';

/**
 * `file` nằm trong `public/`, do `npm run music` tạo ra từ `scripts/music/tracks.ts`. `seconds` là độ dài một vòng lặp, và phải
 * khớp với bản nhạc: lệnh đó báo lỗi nếu lệch.
 */
export const MUSIC: Readonly<Record<MusicId, { file: string; seconds: number }>> = {
  menu: { file: 'assets/music/menu.aac', seconds: (20 * 4 * 60) / 104 },
  stage: { file: 'assets/music/stage.aac', seconds: (32 * 4 * 60) / 138 },
  boss: { file: 'assets/music/boss.aac', seconds: (32 * 4 * 60) / 152 },
};

/** Mỗi file có thêm chừng này giây đầu bản ở cuối. Vòng lặp chạy từ giữa đoạn đó, nên độ trễ của bộ nén không gây hở tiếng. */
export const MUSIC_OVERLAP = 0.5;

export const MUSIC_MIX = {
  /** Độ to của nhạc so với hiệu ứng khi hai thanh âm lượng bằng nhau. */
  gain: 0.55,
  /** Nhạc còn chừng này khi tạm dừng hoặc chọn thẻ. */
  ducked: 0.35,
  /** Số giây mờ dần khi chuyển bản. */
  fade: 1.2,
} as const;
