/**
 * @file Số liệu của bản bay thử Thanh Mộc Giao Long: cỡ rồng, độ uốn, đường bay, hiệu ứng uy áp quanh thân, tiếng gầm, trời giông, và số đo từng phần hình.
 * Chưa phải boss, chưa có máu và đòn đánh. `SerpentDragon` vẽ, `SerpentAura` vẽ hiệu ứng, `SerpentPreview` lái và cho gầm, `SerpentStorm` làm trời tối; bật bằng ô trong bảng Debug.
 */

/** Rồng bay thử. Khoảng cách theo đơn vị world, thời gian tính bằng giây, góc tính bằng radian. */
export const SERPENT_DRAGON = {
  /** Từ gáy tới chót đuôi, chưa tính đầu. */
  length: 13,
  /** Bề dày thân ở chỗ to nhất, không tính vây lưng. */
  thickness: 0.85,
  /** Độ cao của tâm thân so với mặt sàn. */
  hover: 1.3,
  /** Nhấp nhô chạy dọc thân: biên độ, tốc độ, và lệch pha trên mỗi đơn vị chiều dài. */
  bob: { height: 0.2, speed: 4, phase: 0.9 },
  /** Tốc độ bay, tốc độ bẻ lái tối đa, và bẻ lái nhanh dần trong bao lâu. `turnEase` lớn thì vào cua mềm hơn nhưng rộng hơn. */
  speed: 5.8,
  turnRate: 2.2,
  turnEase: 0.3,
  /** Đầu đảo sang hai bên quanh hướng bay: góc và nhịp. Góc lớn thì uốn rộng, nhịp nhanh thì nhiều khúc uốn hơn. */
  weave: { angle: 0.95, speed: 4.2 },
  /** Đầu xoay từ bên này sang bên kia trong bao lâu khi rồng đổi hướng trái phải. */
  headTurnTime: 0.55,
  /** Bay vòng quanh nhân vật ở khoảng cách này. */
  orbitRadius: 5.5,
  /** Cứ bay vòng chừng này giây thì lao cắt qua sân rồi đổi chiều vòng. */
  orbitTime: 5,
  /** Hướng của các cú lao cắt, lần lượt: ngang, dọc màn hình, rồi chéo. */
  sweepAngles: [0, Math.PI / 2, Math.PI * 0.75, -Math.PI / 2],
} as const;

/**
 * Uy áp quanh rồng. Không dùng màu đỏ, vì đỏ là màu báo đòn đánh. Độ sáng trên 1 thì toả quầng ở mức đồ hoạ Cao.
 */
export const SERPENT_AURA = {
  /** Khói giông quấn quanh thân, mỗi cụm có màu nằm giữa `color` và `crest`. `reach` là khoảng cách tới trục thân lúc mới sinh và lúc tan, 1 là vừa chạm da. */
  storm: { puffs: 110, color: 0x14212b, crest: 0x4c6673, flash: 0x8ff0e0, opacity: 0.7, size: 1.35, swirl: 1.1, reach: [0.7, 2.1] },
  /** Nhuộm tối thân, vây và chân, để mắt và sét nổi lên. */
  bodyTint: 0xb4c4c8,
  /** Mây vẽ tay bám trên thân: màu nhuộm lên hình gốc, phần tự sáng, và màu khi sét rọi tới. */
  cloud: { tint: 0x6d8794, glow: 0x18242c, flash: 0x7fe8d8 },
  /** Sét chạy từ đuôi lên đầu: mất `travel` giây, phủ `span` phần thân mỗi phía, rồi nghỉ ngẫu nhiên trong khoảng `gap`. */
  lightning: {
    travel: 0.85, gap: [1.6, 3], span: 0.17, jitterTime: 0.07,
    color: 0x2fe0c0, core: 0xd8fff4, width: 0.2, strength: 1.1, branchLength: 2.8,
  },
  /**
   * Tia sét nhỏ lúc nào cũng quấn quanh thân, màu lấy từ `lightning`. `count` tia rải đều từ gáy tới đuôi, mỗi tia dài `span` phần thân,
   * quấn `wrap` radian, sống `life` giây rồi hiện lại ở chỗ khác gần đó.
   */
  arcs: { count: 9, span: [0.07, 0.13], wrap: [2, 3.2], life: [0.35, 0.8], width: 0.15, strength: 0.9 },
  /** Mắt rực lửa và vệt sáng kéo theo khi đầu lướt. */
  eyes: { color: 0xff5a00, core: 0xffb040, size: 0.62, trailLength: 2.8, trailWidth: 0.2, trailStrength: 0.7 },
  /** Bụi và lá bị gió dưới thân cuốn đi. `rate` là số hạt mỗi giây. */
  dust: { count: 40, rate: 26, color: 0xb9bda2, opacity: 0.6, size: [0.8, 1.7], life: [0.8, 1.4] },
  leaves: { count: 36, rate: 13, colors: [0x9cc04a, 0x7fa53c, 0xd0a840, 0xb8863a], size: [0.26, 0.42], life: [1.6, 2.6] },
} as const;

/**
 * Tiếng gầm: rồng bay chậm lại và ngẩng đầu trong `windup` giây, gầm `hold` giây, rồi hạ đầu trong `settle` giây.
 * Chỉ là hình ảnh và âm thanh, không gây sát thương.
 */
export const SERPENT_ROAR = {
  /** Vào sân bao lâu thì gầm lần đầu, và nghỉ bao lâu giữa hai lần. */
  first: 1.6,
  rest: 11,
  windup: 0.55,
  hold: 1.25,
  settle: 0.7,
  /** Tốc độ bay còn lại chừng này lúc đang gầm. */
  pace: 0.22,
  /** Gáy nâng cao thêm `height`, thấp dần tới chỗ cách gáy `reach`, và đầu ngửa thêm `pitch` radian. */
  lift: { height: 1.7, reach: 4.2, pitch: 0.42 },
  /** Đầu to lên và rung lúc gầm. */
  swell: 0.1,
  tremble: 0.05,
  /** Sóng khí từ miệng: `count` lớp cách nhau `gap` giây, mỗi lớp lan tới `reach` trong `life` giây, xoè `spread` radian mỗi phía. */
  waves: { count: 5, gap: 0.2, life: 0.75, reach: 5.5, spread: 0.85, width: 0.5, color: 0x3fd8c8, core: 0xd8fff4, strength: 0.75 },
  /** Vòng sóng lan trên sàn quanh rồng: bán kính từng vòng, cách nhau `ringGap` giây. */
  rings: [5, 7.5, 9.5],
  ringGap: 0.28,
  /** Bụi và lá bị thổi dạt ra nhanh chừng này. */
  gust: 7,
  /** Rung màn hình lúc bật tiếng gầm, và lúc tiếng gầm còn kéo dài. */
  shake: 0.5,
  rumble: 0.34,
  /** Long Châu loé lên: to thêm bao nhiêu, cỡ quầng sáng, và ánh sáng hắt lên sân. */
  orb: { swell: 0.35, glow: 2.6, color: 0x2ff0b0, core: 0xc8ffe8, light: 14 },
} as const;

/** Trời giông khi rồng có mặt. Không ngả đỏ, vì đỏ là màu báo đòn đánh. */
export const SERPENT_STORM = {
  /** Tối dần khi rồng tới và quang dần khi rồng đi, trong chừng này giây. */
  fadeTime: 1.8,
  /** Ánh sáng lên nhân vật, quái và rồng còn lại chừng này. Để cao hơn `scenery` thì họ nổi trên nền tối. */
  light: 0.98,
  /** Độ sáng của sân và cảnh vật còn lại chừng này. */
  scenery: 0.44,
  /** Đèn ngả sang màu lạnh này bao nhiêu, và màu trời cùng sương. */
  tint: 0x7c9cff,
  tintStrength: 0.6,
  sky: 0x0a1424,
  /** Chớp xa: nghỉ ngẫu nhiên trong khoảng `gap` giây, sấm tới sau `thunderDelay` giây. `light`, `scenery` và `sky` là sáng thêm bao nhiêu. */
  flash: { gap: [3.5, 7], thunderDelay: 0.7, light: 0.35, scenery: 0.75, sky: 0.45, color: 0x8fb4e8 },
} as const;

/** Hình các phần của rồng, tạo bằng `scripts/build-dragon-art.mjs`. */
export const SERPENT_ART = {
  folder: '/assets/enemies/thanh_moc_giao_long/',
  /** Bề dày thân trong ảnh, tính bằng pixel. Mọi phần khác to nhỏ theo tỉ lệ này. */
  bodyPixels: 118,
  /** Khớp nối của từng phần với thân, 0..1 từ góc dưới bên trái ảnh: gáy, háng. */
  headJoint: [0.39, 0.375],
  legJoint: [0.4, 0.76],
  /** Con mắt trên hình đầu, cùng hệ toạ độ với khớp nối. */
  eye: [0.652, 0.447],
  /** Miệng, nơi sóng khí phát ra. */
  mouth: [0.9, 0.38],
} as const;
