/**
 * @file Số liệu đường bay, động tác ra đòn và hình của boss Thanh Mộc Giao Long: cỡ rồng, độ uốn, hiệu ứng uy áp quanh thân, tiếng gầm, trời giông, và số đo từng phần hình.
 * Máu, sát thương và nhịp ra đòn nằm ở `thanh_moc_giao_long` trong enemies.json. `SerpentFlight` bay theo số ở đây, `SerpentDragon` và `SerpentAura` vẽ, `SerpentStorm` làm trời tối.
 */

/** Cỡ rồng và cách bay lượn. Khoảng cách theo đơn vị world, thời gian tính bằng giây, góc tính bằng radian. */
export const SERPENT_DRAGON = {
  /** Từ gáy tới chót đuôi, chưa tính đầu. */
  length: 13,
  /** Bề dày thân ở chỗ to nhất, không tính vây lưng. */
  thickness: 0.85,
  /** Độ cao của tâm thân so với mặt sàn. */
  hover: 1.3,
  /** Nhấp nhô chạy dọc thân: biên độ, tốc độ, và lệch pha trên mỗi đơn vị chiều dài. */
  bob: { height: 0.2, speed: 4, phase: 0.9 },
  /** Tốc độ bay chuẩn mà độ cong đường bay được chỉnh theo (tốc độ thật là `moveSpeed` trong enemies.json), tốc độ bẻ lái tối đa, và bẻ lái nhanh dần trong bao lâu. `turnEase` lớn thì vào cua mềm hơn nhưng rộng hơn. */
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

/** Động tác của từng đòn và lúc vào sân. Thời gian báo trước, bán kính và sát thương của đòn nằm ở `specials` trong enemies.json. */
export const SERPENT_MOVES = {
  /** Từ mây sà xuống trong `time` giây, bắt đầu lệch chừng này (x, độ cao, z) so với chỗ đáp. */
  arrival: { time: 1.2, from: [-11, 9, -3] },
  /** Thân và đầu dày bao nhiêu khi tính trúng đòn. Phần thấp hơn `floor` hoặc cao hơn `ceiling` thì không đánh tới được. */
  hit: { width: 0.48, head: 0.85, floor: -0.2, ceiling: 3.4 },
  /** Trở về độ cao bay lượn nhanh hay chậm. */
  rise: 2.2,
  /** Bị choáng thì chỉ còn trôi chậm bằng chừng này tốc độ thường. */
  stunnedPace: 0.12,
  /**
   * Bàn Long Tỏa: bay vòng với `speed`, tâm vòng đuổi theo người chơi với tốc độ `follow` (chậm hơn người chơi), lúc siết thì bay `closingSpeed`.
   * Tâm vòng cách mép sân ít nhất `margin`.
   */
  coil: { speed: 11, closingSpeed: 8.5, turnRate: 10, follow: 3.2, margin: 1.6 },
  /**
   * Thần Long Bãi Vĩ: lao tới chỗ cách người chơi `distance` với tốc độ tối đa `chase`, bẻ lái tối đa `turnRate`, rồi dừng lại trong `stop` giây.
   * Sát mép sân thì vùng quật được xoay vào trong tối đa `aside` radian, để thân bớt thò ra ngoài. Thân uốn chữ S với biên độ `wave` radian và `coils` khúc, nên càng uốn thì đuôi với càng ngắn.
   * Đuôi kéo lùi thêm `pull` radian để lấy đà, chót đuôi đi sau đầu `lag` phần của cú quật, và thân hạ thấp `drop`.
   */
  whip: { distance: 4, chase: 15, turnRate: 9, aside: 0.7, stop: 0.15, wave: 1.15, coils: 1.5, pull: 0.35, lag: 0.35, drop: 0.45 },
  /**
   * Tiềm Uyên: nhổm lên `hop` giây rồi chúi xuống. Bóng dưới sàn đuổi với tốc độ `chase`, thân còn trên mặt sàn bị kéo xuống với tốc độ `feed`.
   * Cú vọt cao `height`. Xong đòn thì trồi lên cách người chơi `surfaceDistance`.
   */
  dive: {
    speed: 10, hop: 0.22, hopPitch: 0.6, divePitch: 1.35, pitchRate: 6, depth: 2.2, chase: 6.5, feed: 13, height: 6.5,
    surfaceDistance: 6.5, surfaceDepth: 1.2, shadow: 2.4,
  },
  /** Long Uy Chấn Thiên: lúc dồn lực chỉ còn trôi bằng chừng này tốc độ thường. */
  rearPace: 0.12,
  /**
   * Long Châu Dẫn Lôi: rồng bay vòng quanh Long Châu, bẻ lái tối đa `turnRate`, vòng phập phồng `sway`. Long Châu trên sân có bán kính trúng đòn `radius`,
   * lơ lửng ở `height` và to gấp `scale` lần; bay về miệng trong `returnTime` giây, vỡ thì mọc lại trong `growTime` giây.
   */
  tether: { turnRate: 3.2, sway: 0.5 },
  orb: { radius: 0.75, height: 1, scale: 1.9, arc: 3, returnTime: 0.35, growTime: 0.8 },
  /**
   * Cửu Thiên Giáng Long: bay vút lên với tốc độ `climb`, rồi mỗi lượt lao cắt qua sân ở độ cao `low`, ngoài hai đầu làn thì cao dần theo `rise`.
   * Vào sân từ cách đầu làn `runUp`. Lượt cuối dừng ở `stop` phần chiều dài làn. Thân uốn `sway` sang hai bên.
   */
  strafe: { climb: 17, climbPitch: 1.25, ceiling: 40, low: 0.95, rise: 0.18, runUp: 10, stop: 0.52, sway: 0.4 },
  /** Kiệt sức (đang choáng) thì thân hạ thấp chừng này. */
  sag: 0.5,
  /** Chết thì tan biến và rơi xuống trong chừng này giây. */
  dissolveTime: 0.6,
} as const;

/**
 * Uy áp quanh rồng. Không dùng màu đỏ cho thứ nằm trên sàn hay quanh thân, vì đỏ là màu báo đòn đánh; chỉ vết nứt trên da (`rage`) là đỏ cam. Độ sáng trên 1 thì toả quầng ở mức đồ hoạ Cao.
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
  /** Hai tia sét qua Long Châu trên sân, chạy sát mặt sàn ở độ cao `height` để thấy đúng chỗ mất máu: dày bao nhiêu, và lệch ngẫu nhiên bao nhiêu. Tia đi qua đầu rồng dùng màu của `lightning`, tia quay ngược dùng `color` và `core`. */
  link: { width: 0.7, strength: 1, jitter: 0.32, height: 0.12, glow: 1.9, color: 0x9a5cff, core: 0xf0e2ff },
  /**
   * Vệt sét đọng trên sàn sau mỗi lượt lao của tuyệt kỹ. Hết đòn thì tắt dần trong `fade` giây. Không có khung đỏ, nên nửa bề ngang cộng `jitter`
   * phải xấp xỉ chỗ làm đau: nửa `trailWidth` của `skyFall` cộng nửa bán kính người chơi.
   */
  scar: { width: 0.8, strength: 0.9, jitter: 0.18, height: 0.12, fade: 0.3 },
  /**
   * Nổi giận từ nửa máu: vết nứt sáng đỏ cam chạy trên thân, mỗi mảnh vảy rộng `cell`, sáng `strength`, đập theo nhịp `pulse`. Hiện dần trong `fadeTime` giây.
   * Cứ hai tia sét quấn thân thì một tia ngả màu `arc`.
   */
  rage: { color: 0xff4a0c, strength: 1.9, cell: 0.42, pulse: 3.4, fadeTime: 1.1, arc: 0xff6a1a },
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
  /** Nghỉ bao lâu giữa hai lần gầm. Lần đầu là lúc vừa sà xuống sân. */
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
  /** Trong tuyệt kỹ trời tối thêm chừng này phần nữa, đổi dần trong `doomTime` giây. */
  doom: 0.4,
  doomTime: 0.8,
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
