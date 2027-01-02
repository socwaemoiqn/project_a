/**
 * @file Luật cân bằng chung, áp dụng bởi `DifficultySystem`. Mọi loại quái và boss đều đi qua các đường cong này, nên nội dung mới
 * tự khó dần theo màn mà không phải chỉnh riêng. Chỉ số trong `enemies.json` luôn là chỉ số lúc mở màn. Đường cong tính theo
 * mức áp lực `n`, xem `PRESSURE`: `base + linear * n + quadratic * n * n`. Thời lượng và cấp tối đa của màn ở stages.ts.
 */

export interface Curve {
  base: number;
  linear: number;
  quadratic: number;
}

/** `minion` là quái thường, `elite` là quái to và ít, `champion` là tinh anh ra theo lịch của màn, `boss` đứng một mình. */
export type EnemyRank = 'minion' | 'elite' | 'champion' | 'boss';

/** Hệ số nhân máu và sát thương của quái theo mức áp lực. */
export const POWER_CURVE: Readonly<Record<'hp' | 'damage', Curve>> = {
  hp: { base: 1, linear: 0, quadratic: 0.0108 },
  damage: { base: 1, linear: 0.01, quadratic: 0 },
};

/** Phần tăng thêm của `POWER_CURVE` nhân với hệ số này, theo hạng. 1 là đúng bằng đường cong. */
export const RANK_GROWTH: Readonly<Record<EnemyRank, Readonly<Record<'hp' | 'damage', number>>>> = {
  minion: { hp: 1, damage: 1 },
  elite: { hp: 1.15, damage: 1 },
  // Tinh anh bị cả bộ kỹ năng dồn vào, mà sát thương của người chơi tăng nhanh hơn máu quái thường nhiều.
  champion: { hp: 6, damage: 0.8 },
  // Boss dùng lại ở đợt sau phải trâu hơn hẳn, nhưng không được giết người chơi bằng một đòn.
  boss: { hp: 1.3, damage: 0.7 },
};

/**
 * Nhân máu, mọi sát thương và tốc độ chạy theo hạng, ở mọi thời điểm của mọi màn. Không đụng tới nhịp ra đòn, tốc độ đạn và
 * thời gian báo trước của đòn. XP và số con mỗi đợt cũng không đổi theo.
 */
export const RANK_BOOST: Readonly<Record<EnemyRank, number>> = { minion: 1, elite: 1, champion: 1.3, boss: 1.3 };

/**
 * Cách tạo ra một đợt. Mỗi đợt có một ngân sách, và chia cho các loại quái theo `spawn.share`; mỗi con tốn đúng độ
 * nguy hiểm của nó (`threatOf`), nên quái mạnh tự ra ít con.
 */
export const WAVE_RULES = {
  /**
   * Số lượng quái của mọi màn, 1 là mức gốc. Muốn đông hay thưa hơn thì chỉ sửa số này: mỗi đợt, giới hạn
   * `HORDE.maxAlive` và XP cần cho từng cấp đều tự tính theo, nên nhịp lên cấp giữ nguyên.
   */
  quantity: 1.32,
  /**
   * Từ đợt `fromWave`, số con mỗi đợt nhân với `quantity` (XP mỗi con tự bù, nên tổng XP không đổi). Quái ra theo đợt
   * (`minion`, `elite`) cũng được nhân tốc độ chạy, máu và sát thương với `speed`, `hp`, `damage`. Tinh anh và boss không đổi.
   */
  late: { fromWave: 10, quantity: 0.8, speed: 1.1, hp: 1.2, damage: 1.2 },
  budget: { base: 10, linear: 10, quadratic: 1.15 },
  /** Loại quái mới tăng dần tới đủ `share` trong chừng này mức áp lực. */
  ramp: 3,
  /** Hết `duration` giây thì đợt kế tiếp tới, dù quái cũ còn hay hết. */
  duration: { base: 16, linear: 2, max: 32 },
  /** Quái của một đợt ra hết trong phần này của `duration`. */
  spawnWindow: 0.6,
  /** Hai tốp không ra sát nhau hơn mức này, tính bằng giây. */
  minPackInterval: 0.1,
  /** Nút thả thêm quái dùng tỉ lệ các loại ở mức áp lực này. */
  burstPressure: 6,
} as const;

/**
 * Độ nguy hiểm của một con: `(maxHp / hpUnit) ^ hpWeight * (contactDamage / damageUnit) ^ (1 - hpWeight)`. Một đơn vị
 * là một con Âm Hồn. Cũng là số XP nó rơi ra, sau khi làm tròn.
 */
export const THREAT = { hpUnit: 10, damageUnit: 5, hpWeight: 0.8 } as const;

/**
 * Độ khó đi theo phần thời gian đã qua của màn, không theo số đợt: `n = mức cuối màn * tiến độ ^ exponent`. Hết giờ thì
 * giữ nguyên mức cuối. Mức cuối là `full` ở màn có `maxLevel` bằng `fullAtLevel`, và cao hay thấp theo số thẻ người
 * chơi nhận được: `full * ((maxLevel - 1) / (fullAtLevel - 1)) ^ levelExponent`.
 */
export const PRESSURE = { full: 21, fullAtLevel: 25, levelExponent: 0.8, exponent: 1 } as const;

/**
 * Nhịp lên cấp. XP cần cho từng cấp tự tính từ lượng XP mà quái của màn mang theo: với `demand` bằng 1, người chơi đạt
 * `maxLevel` khi màn đã qua `finishAt`. Rồi mọi cấp được nhân với `demand`.
 */
export const LEVEL_PACE = {
  /** Lớn hơn 1 thì mọi cấp đều chậm lại, và phần lớn ván kết thúc trước khi đạt `maxLevel`. */
  demand: 1.71,
  finishAt: 0.97,
  /** Lớn hơn 1 thì các cấp đầu lên nhanh, các cấp sau chậm dần. */
  exponent: 1.28,
  /** Phần XP mà người chơi thật sự nhặt được. */
  collected: 0.9,
  /** Không cấp nào cần ít XP hơn mức này. */
  minXp: 5,
} as const;

/** Chơi chung 2 người: quái và boss thêm chừng này lần máu, sát thương giữ nguyên. */
export const COOP_HP = 1.6;
