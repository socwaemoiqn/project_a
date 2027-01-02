/**
 * @file Luật lên cấp: cộng XP, bốc và đổi thẻ, bỏ qua, giữ cấp của kỹ năng, tu vi và Thẻ Nghịch Thiên (kể cả giới hạn số thẻ và lượt sống lại), mở hai ô kỹ năng đặc biệt theo cấp, và bốc phần thưởng của rương tinh anh (`grant`).
 * Không biết Three.js hay UI. `RunFlow` gọi khi có XP hoặc người chơi chọn thẻ; số liệu ở upgrades.ts và skills.json.
 */
import { gameRandom } from '../core/gameRandom';
import {
  CARD_BATCH, CHOICE_COUNT, ULTIMATE_PASSIVE_LEVEL, PACT_IDS, PACT_LIMIT, PACT_NO_HEAL, PACT_OFFER, PACT_REVIVE, PACTS, PASSIVE_IDS, PASSIVES, REROLLS, SKIPS, SKILL_WEIGHT,
  type PactId, type PassiveId, type UpgradeChoice,
} from '../../data/upgrades';
import {
  DEFAULT_LOADOUT, SKILL_IDS, SKILLS, SPECIAL_SLOT_LEVELS,
  type SkillId, type SlotLevels, type SpecialLoadout, type SpecialSkillId,
} from '../../data/skills';
import { BASE_SKILL_SLOTS } from '../../data/unlocks';
import type { ActiveModifier, StatId } from '../../data/stats';
import type { ChestOpening } from '../core/EventBus';
import { fillRecord } from '../core/records';
import type { DifficultySystem } from './DifficultySystem';
import type { StatSheet } from './StatSheet';

interface Card {
  choice: UpgradeChoice;
  weight: number;
}

/** Rút tối đa `count` thẻ khác nhau theo trọng số. Rút xong thì thẻ rời khỏi `pool`. */
function pickCards(pool: Card[], count: number): UpgradeChoice[] {
  const picked: UpgradeChoice[] = [];
  while (picked.length < count && pool.length > 0) {
    let pick = gameRandom() * pool.reduce((sum, { weight }) => sum + weight, 0);
    const found = pool.findIndex(({ weight }) => (pick -= weight) < 0);
    picked.push(pool.splice(found < 0 ? pool.length - 1 : found, 1)[0].choice);
  }
  return picked;
}

/**
 * Tiến trình tu luyện: XP, cấp độ, cấp của từng kỹ năng và tu vi bị động. Chỉ có luật, không biết gì về Three.js
 * hay UI; `SandboxEngine` dừng game và hỏi người chơi khi `hasPending`.
 */
export class UpgradeSystem {
  readonly skillLevels: Record<SkillId, number> = fillRecord(SKILL_IDS, 0);

  readonly passiveLevels: Record<PassiveId, number> = fillRecord(PASSIVE_IDS, 0);
  /** Các Thẻ Nghịch Thiên đã lấy, theo thứ tự. Số thẻ cũng là bậc Thiên Phạt. */
  private readonly takenPacts: PactId[] = [];
  /** Đã dùng lượt sống lại của thẻ trong trận này. */
  private hasRevived = false;
  private currentLevel = 1;
  private currentXp = 0;
  private pending = 0;
  private offered: readonly UpgradeChoice[] = [];
  private rerolls = 0;
  /** Lượt đổi thẻ có thêm từ ngoài ván (Trúc Cơ). Không bị `reset` xoá. */
  bonusRerolls = 0;
  /** Trận chơi chung không ra Thẻ Nghịch Thiên: chưa có Thiên Phạt cho hai người. */
  hasPacts = true;
  private skips = 0;
  /** Còn thẻ nào khác ngoài các thẻ đang đưa ra không. Không còn thì đổi thẻ là vô ích. */
  private hasOtherCards = false;
  /** Cấp ở lần chọn thẻ gần nhất, để biết kỹ năng đặc biệt nào vừa mở thêm. */
  private settledLevel = 1;
  /** Hai chiêu mang theo. Là lựa chọn của người chơi chứ không phải trạng thái của ván, nên `reset` không đụng tới. */
  loadout: SpecialLoadout = DEFAULT_LOADOUT;
  /** Hai ô chiêu mở ở cấp nào. Ải Luyện tập mở ngay từ đầu. */
  slotLevels: SlotLevels = SPECIAL_SLOT_LEVELS;
  /** Bộ kỹ năng thường mang vào màn: kỹ năng mới chỉ bốc trong đây. Cũng là lựa chọn của người chơi như `loadout`. */
  bag: readonly SkillId[] = SKILL_IDS;
  /** Số kỹ năng thường học được trong một ván. `RunFlow` đặt cùng lúc với `bag`, theo mốc của ô lưu. */
  slots = BASE_SKILL_SLOTS;

  /** @param stats tu vi là một nguồn của bảng này, tên là `passives` */
  constructor(private readonly difficulty: DifficultySystem, private readonly stats: StatSheet) {
    this.reset();
  }

  get level(): number {
    return this.currentLevel;
  }
  /** Số nguyên để hiện trên HUD; phần lẻ (XP bị chia khi có thẻ Cơ Duyên) vẫn được cộng dồn. */
  get xp(): number {
    return Math.floor(this.currentXp);
  }
  /** Bằng 0 khi đã ở cấp tối đa của màn. */
  get xpNeeded(): number {
    return this.difficulty.xpNeeded(this.currentLevel);
  }
  get isMaxLevel(): boolean {
    return this.currentLevel >= this.difficulty.maxLevel;
  }
  get pacts(): readonly PactId[] {
    return this.takenPacts;
  }
  /** Chỉ số cuối cùng và từng dòng tạo ra nó, cho bảng chỉ số. */
  get statReport(): { values: Record<StatId, number>; modifiers: ActiveModifier[] } {
    return { values: { ...this.stats.values }, modifiers: this.stats.listModifiers() };
  }
  get rerollsLeft(): number {
    return this.rerolls + this.bonusRerolls;
  }
  get skipsLeft(): number {
    return this.skips;
  }
  get canReroll(): boolean {
    return this.rerollsLeft > 0 && this.hasOtherCards;
  }
  /** Kỹ năng đặc biệt vừa mở kể từ lần chọn thẻ trước. */
  get newSpecials(): readonly SpecialSkillId[] {
    return this.loadout.filter((id, slot) => this.slotLevels[slot] > this.settledLevel && this.isUnlocked(id));
  }
  /** Còn lần lên cấp chưa chọn thẻ. */
  get hasPending(): boolean {
    return this.pending > 0;
  }

  /** Số lần chọn thẻ đang chờ. */
  get pendingCount(): number {
    return this.pending;
  }
  /** Đã tới lúc bảng thẻ tự mở, xem `CARD_BATCH`. */
  get isDue(): boolean {
    return this.hasPending && (this.currentLevel <= CARD_BATCH.fromLevel || this.pending >= CARD_BATCH.size || this.isMaxLevel);
  }

  /** Dùng được kỹ năng đặc biệt này chưa: chiêu riêng luôn được, chiêu khác phải đang mang theo và ô của nó đã mở. */
  isUnlocked(id: SpecialSkillId): boolean {
    if (id === 'slam') return true;
    const slot = this.loadout.indexOf(id);
    return slot >= 0 && this.currentLevel >= this.slotLevels[slot];
  }

  /** Tu luyện lại từ đầu, chưa có kỹ năng thường nào. */
  reset(): void {
    this.currentLevel = this.settledLevel = 1;
    this.currentXp = this.pending = 0;
    this.offered = [];
    this.rerolls = REROLLS;
    this.skips = SKIPS;
    for (const id of SKILL_IDS) this.skillLevels[id] = 0;
    for (const id of PASSIVE_IDS) this.passiveLevels[id] = 0;
    this.takenPacts.length = 0;
    this.hasRevived = false;
    this.refreshStats();
  }

  /** Tặng một lần chọn thẻ không tốn XP, như mốc tu luyện cho chọn ngay một thẻ lúc vào trận. */
  addCard(): void {
    this.pending++;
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
    if (this.offered.length === 0) this.settle();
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
    this.settle();
    return true;
  }

  /** @param avoid các thẻ chỉ được bốc lại khi không còn đủ thẻ khác */
  private draw(avoid: readonly UpgradeChoice[]): UpgradeChoice[] {
    const cards = this.listCards();
    // Vào ván tay không, nên chừng nào chưa có kỹ năng thường thì bảng thẻ chỉ ra kỹ năng.
    const hasSkill = SKILL_IDS.some((id) => this.skillLevels[id] > 0);
    const pool = hasSkill ? cards : cards.filter(({ choice }) => choice.kind === 'skill');
    const isAvoided = ({ choice }: Card): boolean => avoid.some(({ id }) => id === choice.id);
    const fresh = pool.filter((card) => !isAvoided(card));
    const choices = pickCards(fresh, CHOICE_COUNT);
    choices.push(...pickCards(pool.filter(isAvoided), CHOICE_COUNT - choices.length));
    const pact = this.drawPact(avoid);
    // Thay thẻ cuối chứ không chiếm cả lượt, nên luôn còn thẻ thường để chọn.
    if (pact && choices.length > 0) {
      if (choices.length === CHOICE_COUNT) choices.pop();
      choices.push(pact);
    }
    this.hasOtherCards = pool.length > choices.filter(({ kind }) => kind !== 'pact').length;
    return choices;
  }

  private drawPact(avoid: readonly UpgradeChoice[]): UpgradeChoice | null {
    if (!this.hasPacts || this.takenPacts.length >= PACT_LIMIT || this.currentLevel < PACT_OFFER.minLevel || SKILL_IDS.every((id) => this.skillLevels[id] === 0) || gameRandom() >= PACT_OFFER.chance) return null;
    const left = PACT_IDS.filter((id) => !this.takenPacts.includes(id) && !avoid.some((choice) => choice.id === id));
    return left.length > 0 ? { kind: 'pact', id: left[Math.floor(gameRandom() * left.length)], level: 1 } : null;
  }

  /** Mọi thẻ có thể ra lúc này, kèm trọng số. */
  private listCards(): Card[] {
    const cards: Card[] = [];
    const hasFreeSlot = SKILL_IDS.filter((id) => this.skillLevels[id] > 0).length < this.slots;
    for (const id of SKILL_IDS) {
      const level = this.skillLevels[id];
      const { levels, ultimate } = SKILLS[id];
      const choice: UpgradeChoice = { kind: 'skill', id, level: level + 1 };
      if (level === 0) {
        if (hasFreeSlot && this.bag.includes(id)) cards.push({ choice, weight: SKILL_WEIGHT.unlock });
      } else if (level < levels.length) {
        cards.push({ choice, weight: SKILL_WEIGHT.upgrade });
      } else if (level === levels.length && this.passiveLevels[ultimate.passive] >= ULTIMATE_PASSIVE_LEVEL) {
        cards.push({ choice, weight: SKILL_WEIGHT.ultimate });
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

  /** Nhận thẻ thứ `index` trong lần bốc gần nhất. Trả về thẻ đó, hoặc null nếu không có. */
  choose(index: number): UpgradeChoice | null {
    const choice = this.offered[index];
    if (!choice) return null;
    this.apply(choice);
    this.offered = [];
    this.settle();
    this.refreshStats();
    return choice;
  }

  /** Lấy ngay Thẻ Nghịch Thiên kế tiếp chưa có, dùng để thử. Trả về false khi đã lấy hết. */
  takeNextPact(): boolean {
    const id = PACT_IDS.find((candidate) => !this.takenPacts.includes(candidate));
    return id !== undefined && this.setPact(id, true);
  }

  /** Trainer thêm hoặc bỏ thẳng một Thẻ Nghịch Thiên. Trả về false nếu không đổi gì (kể cả khi đã đủ `PACT_LIMIT`). */
  setPact(id: PactId, isOn: boolean): boolean {
    const index = this.takenPacts.indexOf(id);
    if (index >= 0 === isOn || (isOn && this.takenPacts.length >= PACT_LIMIT)) return false;
    if (isOn) this.takenPacts.push(id);
    else this.takenPacts.splice(index, 1);
    this.refreshStats();
    return true;
  }

  /** Đang có thẻ chặn mọi nguồn hồi máu. */
  get blocksHealing(): boolean {
    return this.takenPacts.some((id) => PACT_NO_HEAL.includes(id));
  }

  /**
   * Người chơi vừa nhận đòn chí mạng.
   * @returns phần máu tối đa để đứng dậy, 0 nếu không có thẻ sống lại hoặc đã dùng trong trận này
   */
  useRevive(): number {
    const ratio = this.hasRevived ? 0 : Math.max(0, ...this.takenPacts.map((id) => PACT_REVIVE[id] ?? 0));
    if (ratio > 0) this.hasRevived = true;
    return ratio;
  }

  /**
   * Phần thưởng của rương: nhận ngay tối đa `count` cấp, từ kỹ năng đang có và mọi tu vi chưa tối đa (kể cả tu vi chưa lấy).
   * Rương không dạy kỹ năng mới. Kỹ năng nào đủ điều kiện lên tối thượng thì được chọn trước. Không tính là một lần chọn thẻ. `rewards` ít hơn, hoặc rỗng, khi không còn gì để nâng;
   * `candidates` là mọi thứ đã được đưa vào bốc.
   */
  grant(count: number): Pick<ChestOpening, 'rewards' | 'candidates'> {
    const rewards: UpgradeChoice[] = [];
    const candidates = new Map<UpgradeChoice['id'], UpgradeChoice>();
    while (rewards.length < count) {
      const open = this.listCards().filter(({ choice }) => choice.kind === 'passive' || choice.level > 1);
      for (const { choice } of open) candidates.set(choice.id, choice);
      const ultimates = open.filter(({ choice }) => choice.kind === 'skill' && choice.level > SKILLS[choice.id].levels.length);
      const [choice] = pickCards(ultimates.length > 0 ? ultimates : open, 1);
      if (!choice) break;
      this.apply(choice);
      rewards.push(choice);
    }
    this.refreshStats();
    return { rewards, candidates: [...candidates.values()] };
  }

  private apply(choice: UpgradeChoice): void {
    if (choice.kind === 'skill') this.skillLevels[choice.id] = choice.level;
    else if (choice.kind === 'passive') this.passiveLevels[choice.id] = choice.level;
    else this.takenPacts.push(choice.id);
  }

  /** Xong một lần chọn thẻ. */
  private settle(): void {
    this.pending--;
    this.settledLevel = this.currentLevel;
  }

  private refreshStats(): void {
    this.stats.set('passives', PASSIVE_IDS.filter((id) => this.passiveLevels[id] > 0).map((id) => (
      { stat: PASSIVES[id].stat, add: PASSIVES[id].perLevel * this.passiveLevels[id], from: id }
    )));
    this.stats.set('pacts', this.takenPacts.flatMap((id) => PACTS[id].map((line) => ({ ...line, from: id }))));
  }
}
