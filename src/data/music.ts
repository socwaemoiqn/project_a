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

/** Giọng nói: lời dẫn phim, thoại, tiếng hô khi tung chiêu. Luật mỗi lúc một giọng nằm ở `VoicePlayer`. */
export const VOICE_MIX = {
  /** Độ to của giọng so với hiệu ứng khi hai thanh âm lượng bằng nhau. */
  gain: 1.7,
  /** Tiếng hô phải cách giọng trước đó ít nhất chừng này giây, không thì bỏ qua. Thoại cốt truyện không bị chặn. */
  cooldown: 2.5,
  /** Số giây tắt dần khi một giọng bị ngắt. */
  cut: 0.1,
  /** Lúc có thoại cốt truyện, nhạc nền còn chừng này, và số giây để nhỏ xuống rồi to lại. */
  music: 0.3,
  musicDown: 0.2,
  musicUp: 0.8,
} as const;
