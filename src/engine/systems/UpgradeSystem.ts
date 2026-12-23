import type { PresetId } from '../../data/characterConfig';
import {
  CHOICE_COUNT, PASSIVES, WEAPON_WEIGHT, XP_CURVE, type PassiveId, type UpgradeChoice,
} from '../../data/upgrades';
import { STARTING_WEAPON, WEAPONS, type WeaponId } from '../../data/weapons';

const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];

/**
 * Tiến trình tu luyện: XP, cấp độ, cấp của từng vũ khí và tu vi bị động. Chỉ có luật, không biết gì về Three.js
 * hay UI; `SandboxEngine` dừng game và hỏi người chơi khi `hasPending`.
 */
export class UpgradeSystem {
  /** Hệ số nhân của từng tu vi, gốc là 1. Cùng một object suốt vòng đời, nên nơi khác giữ tham chiếu được. */
  readonly stats: Record<PassiveId, number> = { damage: 1, moveSpeed: 1, maxHp: 1, magnet: 1, cooldown: 1 };
  readonly weaponLevels: Record<WeaponId, number> = { ngu_kiem: 0, kiem_tran: 0, thanh_lien: 0 };

  private readonly passiveLevels: Record<PassiveId, number> = {
    damage: 0, moveSpeed: 0, maxHp: 0, magnet: 0, cooldown: 0,
  };
  private currentLevel = 1;
  private currentXp = 0;
  private pending = 0;
  private offered: readonly UpgradeChoice[] = [];

  constructor(preset: PresetId) {
    this.reset(preset);
  }

  get level(): number {
    return this.currentLevel;
  }
  get xp(): number {
    return this.currentXp;
  }
  get xpNeeded(): number {
    const n = this.currentLevel - 1;
    return Math.round(XP_CURVE.base + XP_CURVE.linear * n + XP_CURVE.quadratic * n * n);
  }
  /** Còn lần lên cấp chưa chọn thẻ. */
  get hasPending(): boolean {
    return this.pending > 0;
  }

  /** Tu luyện lại từ đầu với vũ khí khởi đầu của nhân vật. */
  reset(preset: PresetId): void {
    this.currentLevel = 1;
    this.currentXp = this.pending = 0;
    this.offered = [];
    for (const id of WEAPON_IDS) this.weaponLevels[id] = 0;
    for (const id of PASSIVE_IDS) this.passiveLevels[id] = 0;
    this.weaponLevels[STARTING_WEAPON[preset]] = 1;
    this.refreshStats();
  }

  /** Một viên có thể đủ cho nhiều cấp. Mỗi cấp được chọn thẻ một lần. */
  addXp(amount: number): void {
    this.currentXp += amount;
    while (this.currentXp >= this.xpNeeded) {
      this.currentXp -= this.xpNeeded;
      this.currentLevel++;
      this.pending++;
    }
  }

  /** Bốc các thẻ khác nhau theo trọng số. Trả về mảng rỗng, và bỏ lần chọn này, khi mọi thứ đã đạt cấp tối đa. */
  roll(): readonly UpgradeChoice[] {
    const pool: { choice: UpgradeChoice; weight: number }[] = [];
    for (const id of WEAPON_IDS) {
      const level = this.weaponLevels[id];
      if (level >= WEAPONS[id].levels.length) continue;
      pool.push({
        choice: { kind: 'weapon', id, level: level + 1 },
        weight: level === 0 ? WEAPON_WEIGHT.unlock : WEAPON_WEIGHT.upgrade,
      });
    }
    for (const id of PASSIVE_IDS) {
      const level = this.passiveLevels[id];
      if (level < PASSIVES[id].maxLevel) {
        pool.push({ choice: { kind: 'passive', id, level: level + 1 }, weight: PASSIVES[id].weight });
      }
    }
    const choices: UpgradeChoice[] = [];
    while (choices.length < CHOICE_COUNT && pool.length > 0) {
      let pick = Math.random() * pool.reduce((sum, { weight }) => sum + weight, 0);
      const found = pool.findIndex(({ weight }) => (pick -= weight) < 0);
      choices.push(pool.splice(found < 0 ? pool.length - 1 : found, 1)[0].choice);
    }
    if (choices.length === 0) this.pending--;
    this.offered = choices;
    return choices;
  }

  /** Nhận thẻ thứ `index` trong lần bốc gần nhất. Trả về false nếu không có thẻ đó. */
  choose(index: number): boolean {
    const choice = this.offered[index];
    if (!choice) return false;
    if (choice.kind === 'weapon') this.weaponLevels[choice.id] = choice.level;
    else this.passiveLevels[choice.id] = choice.level;
    this.offered = [];
    this.pending--;
    this.refreshStats();
    return true;
  }

  private refreshStats(): void {
    for (const id of PASSIVE_IDS) this.stats[id] = 1 + PASSIVES[id].perLevel * this.passiveLevels[id];
  }
}
