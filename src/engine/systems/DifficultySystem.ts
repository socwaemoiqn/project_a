/**
 * @file Nơi duy nhất biến thời gian đã qua của màn thành độ khó: sức mạnh quái, thành phần và nhịp mỗi đợt, XP cho từng cấp.
 * `SpawnSystem`, `BossSystem`, `PickupSystem` và `UpgradeSystem` hỏi nó. Đường cong ở difficulty.ts, thời lượng màn ở stages.ts.
 * Điểm thẻ Cơ Duyên (`setBoonPoints`) làm quái đông và quái thường trâu thêm từ đợt kế tiếp, số ở boons.ts.
 * Bậc độ khó của ải (`setTier`, số ở tiers.ts) nhân thêm máu, sát thương, tốc độ chạy và thêm tinh anh vào lịch và nâng trần cấp.
 * Dị tượng của trận (`setAnomaly`, anomalies.ts) nhân thêm tốc độ chạy và sát thương, không đụng máu và XP.
 * Các đợt muộn theo `WAVE_RULES.late`: thưa hơn (XP mỗi con `xpShare` tự bù), còn quái của đợt thì nhanh, trâu và đau hơn.
 */
import { gameRandom } from '../core/gameRandom';
import { ANOMALIES, type AnomalyId } from '../../data/anomalies';
import { BOON_PRESSURE } from '../../data/boons';
import type { ChampionId } from '../../data/champions';
import {
  LEVEL_PACE, POWER_CURVE, PRESSURE, RANK_BOOST, RANK_GROWTH, THREAT, WAVE_RULES, type Curve, type EnemyRank,
} from '../../data/difficulty';
import { ENEMIES, ENEMY_IDS, HORDE, UPGRADED_ENEMIES, type BossId, type EnemyDefinition, type EnemyId, type MinionId } from '../../data/enemies';
import type { StageDefinition } from '../../data/stages';
import { championsOf, maxLevelOf, minutesOf, STAGE_TIERS, TIERS, type StageTier } from '../../data/tiers';

/** Số bước khi cộng dồn XP của cả màn. */
const XP_STEPS = 600;
const RANKS = Object.keys(RANK_GROWTH) as EnemyRank[];

/** Hệ số nhân với chỉ số gốc của quái. */
export interface PowerScale {
  hp: number;
  damage: number;
  /** Tốc độ chạy. */
  speed: number;
}

/** Ngân sách một đợt ở mức áp lực `n`, chưa nhân `budget` của màn. */
const waveBudget = (n: number): number => WAVE_RULES.quantity * evaluate(WAVE_RULES.budget, n);

const evaluate = (curve: Curve, n: number): number => curve.base + curve.linear * n + curve.quadratic * n * n;

/** Độ nguy hiểm của một con lúc mở màn, xem `THREAT`. Luôn từ 1 trở lên sau khi làm tròn. */
export function threatOf({ maxHp, contactDamage }: Pick<EnemyDefinition, 'maxHp' | 'contactDamage'>): number {
  const { hpUnit, damageUnit, hpWeight } = THREAT;
  return (maxHp / hpUnit) ** hpWeight * (contactDamage / damageUnit) ** (1 - hpWeight);
}

/** XP rơi ra khi diệt một con. */
export const xpOf = (definition: EnemyDefinition): number => Math.max(1, Math.round(threatOf(definition)));

/**
 * Nơi duy nhất biến thời gian đã qua của màn thành độ khó: quái mạnh lên bao nhiêu, mỗi đợt có những con nào, ra nhanh
 * hay chậm, và mỗi cấp cần bao nhiêu XP. Quái trong bầy và boss đều lấy hệ số từ `scaleFor`.
 */
export class DifficultySystem {
  /** Cập nhật tại chỗ mỗi khi sang đợt. */
  private readonly scales: Readonly<Record<EnemyRank, PowerScale>> = {
    minion: { hp: 1, damage: 1, speed: 1 }, elite: { hp: 1, damage: 1, speed: 1 },
    champion: { hp: 1, damage: 1, speed: 1 }, boss: { hp: 1, damage: 1, speed: 1 },
  };
  /** XP để lên từ cấp `i + 1` sang cấp kế. */
  private xpTable: readonly number[] = [];
  private elapsed = 0;
  /** Mức áp lực của đợt hiện tại, đứng yên cho tới đợt kế. */
  private pressure = 0;

  /** Điểm thẻ Cơ Duyên đang có, và hệ số số quái đã chốt cho đợt hiện tại. */
  private boonPoints = 0;
  /** Nhân máu mọi quái theo số người chơi. */
  private partyHp = 1;
  private quantity = 1;
  /** Phần sát thương của quái tăng thêm vì đợt muộn. */
  private lateDamage = 1;

  private tier: StageTier = 'normal';
  /** Hệ số của dị tượng đang có. */
  private anomaly = { speed: 1, damage: 1 };
  /** Lịch tinh anh của ải ở bậc đang chơi. */
  private schedule: StageDefinition['champions'] = [];

  constructor(private stage: StageDefinition) {
    this.load(stage);
  }

  /** Số liệu của ải đang đánh: kháng, điểm yếu, né tránh, hệ số Linh Thạch và trang bị. */
  get rules(): StageDefinition {
    return this.stage;
  }

  /** Định nghĩa cho một con sắp ra: ải bật `hasUpgradedMoves` thì dùng đòn mới. Gọi một lần cho mỗi con, vì `share` chọn ngẫu nhiên. */
  definitionOf(id: EnemyId): EnemyDefinition {
    const share = ENEMIES[id].upgrade?.share ?? 1;
    const isUpgraded = this.stage.hasUpgradedMoves && (share >= 1 || gameRandom() < share);
    return (isUpgraded ? UPGRADED_ENEMIES : ENEMIES)[id];
  }

  /** Trần cấp của ải ở bậc đang chơi. */
  get maxLevel(): number {
    return maxLevelOf(this.stage, this.tier);
  }
/** Giây phải trụ trước boss không hạ được của màn, null nếu boss hạ được. */
  get surviveSeconds(): number | null {
    return this.stage.surviveSeconds ?? null;
  }

  get durationMinutes(): number {
    return minutesOf(this.stage, this.tier);
  }

  /** Boss cuối màn; trận ngắn thì không có. */
  get boss(): BossId | undefined {
    return this.stage.boss;
  }
  /** Tinh anh cuối của trận ngắn. */
  get finale(): ChampionId | undefined {
    return this.stage.finale;
  }
  /** Số giây đã qua của ván, tính cả trận boss. Đứng yên khi tắt bầy quái. */
  get time(): number {
    return this.elapsed;
  }
  /** Phần đã qua của màn, quá 1 là đang đánh boss. */
  get progress(): number {
    return this.elapsed / (this.durationMinutes * 60);
  }
  /** Các loại quái ra theo đợt ở màn này. */
  get roster(): readonly MinionId[] {
    return this.stage.enemies;
  }
  /** Lịch tinh anh của màn. */
  get champions(): StageDefinition['champions'] {
    return this.schedule;
  }
  /** Đã hết phần đánh quái, tới lượt boss. */
  get isBossTime(): boolean {
    return this.elapsed >= this.durationMinutes * 60;
  }

  /** Quái mạnh thêm theo điểm thẻ Cơ Duyên, có hiệu lực từ đợt kế tiếp. */
  setBoonPoints(points: number): void {
    this.boonPoints = points;
  }

  /** Phần XP mỗi con, để tổng XP không đổi khi quái đông thêm vì thẻ Cơ Duyên hoặc thưa đi ở các đợt muộn. */
  get xpShare(): number {
    return 1 / this.quantity;
  }

  /** Hệ số cho đòn của trời (Thiên Phạt): mạnh theo quái thường, nhưng không ăn phần tăng của đợt muộn. */
  get stormDamage(): number {
    return this.scales.minion.damage / this.lateDamage / this.anomaly.damage;
  }

  /** Đổi bậc độ khó, có hiệu lực từ lúc này. Gọi trước `load` hoặc `restart` của ván. */
  setTier(tier: StageTier): void {
    this.tier = tier;
    this.schedule = championsOf(this.stage, tier);
  }

  /** Đổi dị tượng. Có hiệu lực ngay với mọi con ra sau lúc này. */
  setAnomaly(id: AnomalyId | null): void {
    const { speed, damage } = id ? ANOMALIES[id] : { speed: 1, damage: 1 };
    for (const rank of RANKS) {
      this.scales[rank].speed *= speed / this.anomaly.speed;
      this.scales[rank].damage *= damage / this.anomaly.damage;
    }
    this.anomaly = { speed, damage };
  }

  /** Chuyển sang màn khác và bắt đầu lại từ đầu. */
  load(stage: StageDefinition, partyHp = 1): void {
    this.partyHp = partyHp;
    // Không con nào ra được lúc mở màn thì đợt đầu trống và người chơi không có XP.
    if (!stage.enemies.some((id) => shareAt(id, 0) > 0)) throw new Error('Stage has no enemy that spawns from the start');
    this.stage = stage;
    this.schedule = championsOf(stage, this.tier);
    this.xpTable = planXp(stage);
    this.restart();
  }

  restart(): void {
    this.elapsed = 0;
    this.beginWave();
  }

  /** Chỉ gọi khi đợt quái đang chạy, để thời gian của màn dừng theo game. */
  advance(dt: number): void {
    this.elapsed += dt;
  }

  /** Chốt độ khó cho đợt số `wave` sắp ra. Con đang sống giữ nguyên chỉ số. */
  beginWave(wave = 1): void {
    this.pressure = pressureAt(this.progress, this.stage.maxLevel);
    const { hp, damage } = POWER_CURVE;
    for (const rank of RANKS) {
      const growth = RANK_GROWTH[rank];
      const boost = RANK_BOOST[rank];
      const power = this.stage.power * boost;
      const tier = TIERS[this.tier];
      this.scales[rank].speed = boost * tier.speed * this.anomaly.speed;
      this.scales[rank].hp = tier.hp * power * (hp.base + (evaluate(hp, this.pressure) - hp.base) * growth.hp);
      this.scales[rank].damage =
        this.anomaly.damage * tier.damage * power * (damage.base + (evaluate(damage, this.pressure) - damage.base) * growth.damage);
    }
    this.scales.boss.hp *= this.stage.bossHp ?? 1;
    for (const rank of RANKS) this.scales[rank].damage *= this.stage.damage ?? 1;
    this.scales.champion.damage *= this.stage.championDamage ?? 1;
    // Chỉ quái thường trâu thêm vì thẻ; tinh anh, boss và sát thương giữ nguyên.
    const { late } = WAVE_RULES;
    const isLate = wave >= late.fromWave;
    this.quantity = (1 + BOON_PRESSURE.count * this.boonPoints) * (isLate ? late.quantity : 1);
    this.lateDamage = isLate ? late.damage : 1;
    const toughness = 1 + BOON_PRESSURE.hp * this.boonPoints;
    this.scales.minion.hp *= toughness;
    this.scales.elite.hp *= toughness;
    for (const rank of RANKS) this.scales[rank].hp *= this.partyHp;
    if (!isLate) return;
    for (const rank of ['minion', 'elite'] as const) {
      this.scales[rank].speed *= late.speed;
      this.scales[rank].hp *= late.hp;
      this.scales[rank].damage *= late.damage;
    }
  }

  scaleFor(rank: EnemyRank): Readonly<PowerScale> {
    return this.scales[rank];
  }

  /** Ghi số con mỗi loại của một đợt vào `out`. Loại không có trong màn, và boss, luôn bằng 0. */
  composeWave(out: Record<EnemyId, number>, pressure = this.pressure): void {
    const budget = this.stage.budget * waveBudget(pressure) * this.quantity;
    let total = 0;
    for (const id of ENEMY_IDS) out[id] = 0;
    for (const id of this.roster) total += shareAt(id, pressure);
    for (const id of this.roster) {
      const share = shareAt(id, pressure);
      // Loại đã tới lượt thì có ít nhất một con, dù ngân sách còn nhỏ.
      out[id] = share > 0 ? Math.max(1, Math.round((budget * share) / total / threatOf(ENEMIES[id]))) : 0;
    }
  }

  /** Số giây trước khi đợt kế tiếp tới. */
  get waveDuration(): number {
    return durationAt(this.pressure);
  }

  /** Khoảng cách giữa hai tốp, để `count` con của đợt ra hết trong `spawnWindow`. */
  packIntervalOf(count: number): number {
    const packs = Math.max(1, Math.ceil(count / HORDE.packSize));
    return Math.max(WAVE_RULES.minPackInterval, (this.waveDuration * WAVE_RULES.spawnWindow) / packs);
  }

  /** XP để lên cấp kế. Bằng 0 khi đã ở cấp tối đa. */
  xpNeeded(level: number): number {
    return level < this.maxLevel ? this.xpTable[level - 1] ?? 0 : 0;
  }
}

/** @param progress phần đã qua của màn. Quá 1 thì độ khó đứng yên. */
function pressureAt(progress: number, maxLevel: number): number {
  const { full, fullAtLevel, levelExponent, exponent } = PRESSURE;
  return full * ((maxLevel - 1) / (fullAtLevel - 1)) ** levelExponent * Math.min(1, progress) ** exponent;
}

const durationAt = (pressure: number): number =>
  Math.min(WAVE_RULES.duration.max, WAVE_RULES.duration.base + WAVE_RULES.duration.linear * pressure);

/** Phần ngân sách một loại quái được chia, chưa chuẩn hoá. */
function shareAt(id: EnemyId, pressure: number): number {
  const { spawn } = ENEMIES[id];
  if (!spawn || pressure < spawn.from) return 0;
  return spawn.share * Math.min(1, (pressure - spawn.from + 1) / WAVE_RULES.ramp);
}

/**
 * Chia XP mà quái của cả màn mang theo cho các cấp, theo `LEVEL_PACE`. Ngân sách của đợt tính bằng độ nguy hiểm, mà XP
 * cũng là độ nguy hiểm, nên ngân sách mỗi giây chính là XP mỗi giây. Các cấp vượt `maxLevel` (bậc Khó, Hiểm) kéo dài
 * cùng đường cong, theo đà của đoạn cuối; XP của các cấp cũ không đổi.
 */
function planXp(stage: StageDefinition): number[] {
  const { durationMinutes, maxLevel, budget } = stage;
  // Đủ dài cho bậc có trần cao nhất. XP cần cho từng cấp vẫn tính theo thời lượng của bậc Thường.
  const levels = Math.max(...STAGE_TIERS.map((tier) => maxLevelOf(stage, tier)));
  const { demand, finishAt, exponent, collected, minXp } = LEVEL_PACE;
  const stepSeconds = (durationMinutes * 60) / XP_STEPS;
  const earned = [0];
  for (let i = 0; i < XP_STEPS; i++) {
    const pressure = pressureAt((i + 0.5) / XP_STEPS, maxLevel);
    earned.push(earned[i] + (budget * waveBudget(pressure) * collected * stepSeconds) / durationAt(pressure));
  }
  const earnedBy = (level: number): number => {
    const step = finishAt * ((level - 1) / (maxLevel - 1)) ** exponent * XP_STEPS;
    const index = Math.min(XP_STEPS - 1, Math.floor(step));
    return earned[index] + (earned[index + 1] - earned[index]) * (step - index);
  };
  return Array.from({ length: levels - 1 }, (_, i) => Math.max(minXp, Math.round(demand * (earnedBy(i + 2) - earnedBy(i + 1)))));
}
