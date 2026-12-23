import type { PresetId } from '../../data/characterConfig';
import {
  CHOICE_COUNT, EVOLUTION_PASSIVE_LEVEL, PASSIVES, REROLLS, SKIPS, WEAPON_WEIGHT, type PassiveId, type UpgradeChoice,
} from '../../data/upgrades';
import { STARTING_WEAPON, WEAPON_SLOTS, WEAPONS, type WeaponId } from '../../data/weapons';
import type { DifficultySystem } from './DifficultySystem';

const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];

interface Card {
  choice: UpgradeChoice;
  weight: number;
}

/** Rút tối đa `count` thẻ khác nhau theo trọng số. Rút xong thì thẻ rời khỏi `pool`. */
function pickCards(pool: Card[], count: number): UpgradeChoice[] {
  const picked: UpgradeChoice[] = [];
  while (picked.length < count && pool.length > 0) {
    let pick = Math.random() * pool.reduce((sum, { weight }) => sum + weight, 0);
    const found = pool.findIndex(({ weight }) => (pick -= weight) < 0);
    picked.push(pool.splice(found < 0 ? pool.length - 1 : found, 1)[0].choice);
  }
  return picked;
}

/**
 * Tiến trình tu luyện: XP, cấp độ, cấp của từng vũ khí và tu vi bị động. Chỉ có luật, không biết gì về Three.js
 * hay UI; `SandboxEngine` dừng game và hỏi người chơi khi `hasPending`.
 */
export class UpgradeSystem {
  /** Hệ số nhân của từng tu vi, gốc là 1. Cùng một object suốt vòng đời, nên nơi khác giữ tham chiếu được. */
  readonly stats: Record<PassiveId, number> = { damage: 1, moveSpeed: 1, maxHp: 1, magnet: 1, cooldown: 1 };
  readonly weaponLevels: Record<WeaponId, number> = {
    ngu_kiem: 0, kiem_tran: 0, thanh_lien: 0, thien_loi: 0, phong_luan: 0,
  };

  private readonly passiveLevels: Record<PassiveId, number> = {
    damage: 0, moveSpeed: 0, maxHp: 0, magnet: 0, cooldown: 0,
  };
  private currentLevel = 1;
  private currentXp = 0;
  private pending = 0;
  private offered: readonly UpgradeChoice[] = [];
  private rerolls = 0;
  private skips = 0;
  /** Còn thẻ nào khác ngoài các thẻ đang đưa ra không. Không còn thì đổi thẻ là vô ích. */
  private hasOtherCards = false;

  constructor(preset: PresetId, private readonly difficulty: DifficultySystem) {
    this.reset(preset);
  }

  get level(): number {
    return this.currentLevel;
  }
  get xp(): number {
    return this.currentXp;
  }
  /** Bằng 0 khi đã ở cấp tối đa của màn. */
  get xpNeeded(): number {
    return this.difficulty.xpNeeded(this.currentLevel);
  }
  get isMaxLevel(): boolean {
    return this.currentLevel >= this.difficulty.maxLevel;
  }
  get rerollsLeft(): number {
    return this.rerolls;
  }
  get skipsLeft(): number {
    return this.skips;
  }
  get canReroll(): boolean {
    return this.rerolls > 0 && this.hasOtherCards;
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
    this.rerolls = REROLLS;
    this.skips = SKIPS;
    for (const id of WEAPON_IDS) this.weaponLevels[id] = 0;
    for (const id of PASSIVE_IDS) this.passiveLevels[id] = 0;
    this.weaponLevels[STARTING_WEAPON[preset]] = 1;
    this.refreshStats();
  }

  /** Một viên có thể đủ cho nhiều cấp. Mỗi cấp được chọn thẻ một lần. Ở cấp tối đa thì XP thừa bị bỏ. */
  addXp(amount: number): void {
    if (this.isMaxLevel) return;
    this.currentXp += amount;
    while (!this.isMaxLevel && this.currentXp >= this.xpNeeded) {
      this.currentXp -= this.xpNeeded;
      this.currentLevel++;
      this.pending++;
    }
    if (this.isMaxLevel) this.currentXp = 0;
  }

  /** Bốc các thẻ khác nhau theo trọng số. Trả về mảng rỗng, và bỏ lần chọn này, khi mọi thứ đã đạt cấp tối đa. */
  roll(): readonly UpgradeChoice[] {
    this.offered = this.draw([]);
    if (this.offered.length === 0) this.pending--;
    return this.offered;
  }

  /** Tốn một lượt để bốc lại, ưu tiên các thẻ không có trong lần vừa rồi. Trả về null nếu không đổi được. */
  reroll(): readonly UpgradeChoice[] | null {
    if (this.offered.length === 0 || !this.canReroll) return null;
    this.rerolls--;
    this.offered = this.draw(this.offered);
    return this.offered;
  }

  /** Tốn một lượt để không nhận thẻ nào. Trả về false nếu đã hết lượt. */
  skip(): boolean {
    if (this.offered.length === 0 || this.skips === 0) return false;
    this.skips--;
    this.offered = [];
    this.pending--;
    return true;
  }

  /** @param avoid các thẻ chỉ được bốc lại khi không còn đủ thẻ khác */
  private draw(avoid: readonly UpgradeChoice[]): UpgradeChoice[] {
    const pool = this.listCards();
    const isAvoided = ({ choice }: Card): boolean => avoid.some(({ id }) => id === choice.id);
    const fresh = pool.filter((card) => !isAvoided(card));
    const choices = pickCards(fresh, CHOICE_COUNT);
    choices.push(...pickCards(pool.filter(isAvoided), CHOICE_COUNT - choices.length));
    this.hasOtherCards = pool.length > choices.length;
    return choices;
  }

  /** Mọi thẻ có thể ra lúc này, kèm trọng số. */
  private listCards(): Card[] {
    const cards: Card[] = [];
    const hasFreeSlot = WEAPON_IDS.filter((id) => this.weaponLevels[id] > 0).length < WEAPON_SLOTS;
    for (const id of WEAPON_IDS) {
      const level = this.weaponLevels[id];
      const { levels, evolution } = WEAPONS[id];
      const choice: UpgradeChoice = { kind: 'weapon', id, level: level + 1 };
      if (level === 0) {
        if (hasFreeSlot) cards.push({ choice, weight: WEAPON_WEIGHT.unlock });
      } else if (level < levels.length) {
        cards.push({ choice, weight: WEAPON_WEIGHT.upgrade });
      } else if (level === levels.length && this.passiveLevels[evolution.passive] >= EVOLUTION_PASSIVE_LEVEL) {
        cards.push({ choice, weight: WEAPON_WEIGHT.evolve });
      }
    }
    for (const id of PASSIVE_IDS) {
      const level = this.passiveLevels[id];
      if (level < PASSIVES[id].maxLevel) {
        cards.push({ choice: { kind: 'passive', id, level: level + 1 }, weight: PASSIVES[id].weight });
      }
    }
    return cards;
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
