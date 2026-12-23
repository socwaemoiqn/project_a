/**
 * Luật cân bằng chung. Mọi loại quái và boss đều đi qua các đường cong này, nên nội dung mới tự khó dần theo đợt mà
 * không phải chỉnh riêng. Chỉ số trong `enemies.ts` luôn là chỉ số ở đợt 1 của màn đầu. Đường cong tính theo `n` là
 * số đợt đã qua: `base + linear * n + quadratic * n * n`.
 */

export interface Curve {
  base: number;
  linear: number;
  quadratic: number;
}

/** `minion` là quái thường, `elite` là quái to và ít, `boss` đứng một mình. */
export type EnemyRank = 'minion' | 'elite' | 'boss';

/** Hệ số nhân máu và sát thương của quái theo đợt. */
export const POWER_CURVE: Readonly<Record<'hp' | 'damage', Curve>> = {
  hp: { base: 1, linear: 0, quadratic: 0.008 },
  damage: { base: 1, linear: 0.01, quadratic: 0 },
};

/** Phần tăng thêm của `POWER_CURVE` nhân với hệ số này, theo hạng. 1 là đúng bằng đường cong. */
export const RANK_GROWTH: Readonly<Record<EnemyRank, Readonly<Record<'hp' | 'damage', number>>>> = {
  minion: { hp: 1, damage: 1 },
  elite: { hp: 1.15, damage: 1 },
  // Boss dùng lại ở đợt sau phải trâu hơn hẳn, nhưng không được giết người chơi bằng một đòn.
  boss: { hp: 1.3, damage: 0.7 },
};

/**
 * Cách tạo ra một đợt. Mỗi đợt có một ngân sách, và chia cho các loại quái theo `spawn.share`; mỗi con tốn đúng độ
 * nguy hiểm của nó (`threatOf`), nên quái mạnh tự ra ít con.
 */
export const WAVE_RULES = {
  budget: { base: 10, linear: 10, quadratic: 1.15 },
  /** Loại quái mới tăng dần tới đủ `share` sau chừng này đợt. */
  rampWaves: 3,
  /** Hết `duration` giây thì đợt kế tiếp tới, dù quái cũ còn hay hết. */
  duration: { base: 16, perWave: 2, max: 32 },
  /** Quái của một đợt ra hết trong phần này của `duration`. */
  spawnWindow: 0.6,
  /** Hai tốp không ra sát nhau hơn mức này, tính bằng giây. */
  minPackInterval: 0.1,
  /** Nút thả thêm quái dùng tỉ lệ các loại của đợt này. */
  burstWave: 7,
} as const;

/**
 * Độ nguy hiểm của một con: `(maxHp / hpUnit) ^ hpWeight * (contactDamage / damageUnit) ^ (1 - hpWeight)`. Một đơn vị
 * là một con Âm Hồn. Cũng là số XP nó rơi ra, sau khi làm tròn.
 */
export const THREAT = { hpUnit: 10, damageUnit: 5, hpWeight: 0.8 } as const;

export type StageId = 'stage_1';

export interface StageDefinition {
  /** Nhân với máu và sát thương của mọi quái trong màn. */
  power: number;
  /** Nhân với ngân sách của mọi đợt. */
  budget: number;
}

/** Độ khó riêng của từng màn. */
export const STAGES: Readonly<Record<StageId, StageDefinition>> = {
  stage_1: { power: 1, budget: 1 },
};
