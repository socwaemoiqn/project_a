import {
  POWER_CURVE, RANK_GROWTH, STAGES, THREAT, WAVE_RULES, type Curve, type EnemyRank, type StageId,
} from '../../data/difficulty';
import { ENEMIES, HORDE, type EnemyDefinition, type EnemyId } from '../../data/enemies';

export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];
const RANKS = Object.keys(RANK_GROWTH) as EnemyRank[];

/** Hệ số nhân với chỉ số gốc của quái. */
export interface PowerScale {
  hp: number;
  damage: number;
}

const evaluate = (curve: Curve, n: number): number => curve.base + curve.linear * n + curve.quadratic * n * n;

/** Độ nguy hiểm của một con ở đợt 1, xem `THREAT`. Luôn từ 1 trở lên sau khi làm tròn. */
export function threatOf({ maxHp, contactDamage }: Pick<EnemyDefinition, 'maxHp' | 'contactDamage'>): number {
  const { hpUnit, damageUnit, hpWeight } = THREAT;
  return (maxHp / hpUnit) ** hpWeight * (contactDamage / damageUnit) ** (1 - hpWeight);
}

/** XP rơi ra khi diệt một con. */
export const xpOf = (definition: EnemyDefinition): number => Math.max(1, Math.round(threatOf(definition)));

/**
 * Nơi duy nhất biến số đợt và màn thành độ khó: quái mạnh lên bao nhiêu, mỗi đợt có những con nào, ra nhanh hay
 * chậm. Quái trong bầy, và boss sau này, đều lấy hệ số từ `scaleFor`.
 */
export class DifficultySystem {
  /** Cập nhật tại chỗ mỗi khi sang đợt. */
  private readonly scales: Readonly<Record<EnemyRank, PowerScale>> = {
    minion: { hp: 1, damage: 1 }, elite: { hp: 1, damage: 1 }, boss: { hp: 1, damage: 1 },
  };

  constructor(private readonly stage: StageId) {
    this.setWave(1);
  }

  /** Quái sinh ra từ lúc này dùng độ khó của đợt `wave`. Con đang sống giữ nguyên chỉ số. */
  setWave(wave: number): void {
    const n = Math.max(0, wave - 1);
    const { power } = STAGES[this.stage];
    for (const rank of RANKS) {
      const { hp, damage } = POWER_CURVE;
      const growth = RANK_GROWTH[rank];
      this.scales[rank].hp = power * (hp.base + (evaluate(hp, n) - hp.base) * growth.hp);
      this.scales[rank].damage = power * (damage.base + (evaluate(damage, n) - damage.base) * growth.damage);
    }
  }

  scaleFor(rank: EnemyRank): Readonly<PowerScale> {
    return this.scales[rank];
  }

  /** Ghi số con mỗi loại của đợt `wave` vào `out`. Loại không có `spawn`, như boss, luôn bằng 0. */
  composeWave(wave: number, out: Record<EnemyId, number>): void {
    const budget = STAGES[this.stage].budget * evaluate(WAVE_RULES.budget, Math.max(0, wave - 1));
    let total = 0;
    for (const id of ENEMY_IDS) total += shareAt(id, wave);
    for (const id of ENEMY_IDS) {
      const share = shareAt(id, wave);
      // Loại đã tới đợt của nó thì có ít nhất một con, dù ngân sách còn nhỏ.
      out[id] = share > 0 ? Math.max(1, Math.round((budget * share) / total / threatOf(ENEMIES[id]))) : 0;
    }
  }

  /** Số giây trước khi đợt kế tiếp tới. */
  durationOf(wave: number): number {
    const { base, perWave, max } = WAVE_RULES.duration;
    return Math.min(max, base + perWave * Math.max(0, wave - 1));
  }

  /** Khoảng cách giữa hai tốp, để `count` con của đợt ra hết trong `spawnWindow`. */
  packIntervalOf(wave: number, count: number): number {
    const packs = Math.max(1, Math.ceil(count / HORDE.packSize));
    return Math.max(WAVE_RULES.minPackInterval, (this.durationOf(wave) * WAVE_RULES.spawnWindow) / packs);
  }
}

/** Phần ngân sách một loại quái được chia ở đợt `wave`, chưa chuẩn hoá. */
function shareAt(id: EnemyId, wave: number): number {
  const { spawn } = ENEMIES[id];
  if (!spawn || wave < spawn.fromWave) return 0;
  return spawn.share * Math.min(1, (wave - spawn.fromWave + 1) / WAVE_RULES.rampWaves);
}
