/**
 * @file Cơ Duyên trong một trận: tới mốc nào thì được chọn, bốc và đổi thẻ, giữ thẻ đã lấy và chạy tác dụng của chúng.
 * Phần đánh và hình của các thẻ còn lại (vệt sét, kiếm khí, tàn hồn, phân thân, mưa kiếm…) ở BoonAttacks.ts.
 * `RunFlow` mở bảng khi `isDue`. Tác dụng đi qua `CharacterController.perks` và nguồn `boons` của `StatSheet`;
 * phần quái mạnh lên giao cho `DifficultySystem`. Số liệu ở src/data/boons.ts.
 */
import { BOON_BANS, BOON_IDS, BOON_POINTS, BOON_PRESSURE, BOONS, boonPointsOf, CO_DUYEN, type BoonEffect, type BoonId, type BoonTier } from '../../data/boons';
import type { ActiveModifier } from '../../data/stats';
import { boonModifiers } from './boonModifiers';
import { gameRandom } from '../core/gameRandom';
import type { CharacterController } from '../character/CharacterController';
import type { BoonAttacks } from './BoonAttacks';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { StatSheet } from './StatSheet';

export interface BoonContext {
  player: CharacterController;
  difficulty: Pick<DifficultySystem, 'progress' | 'isBossTime' | 'setBoonPoints'>;
  stats: StatSheet;
  attacks: BoonAttacks;
  /** Gọi thêm một tinh anh có rương khi đủ điểm. */
  summonChampion(): void;
}

type EffectOf<K extends BoonEffect['kind']> = Extract<BoonEffect, { kind: K }>;

const NONE: readonly ActiveModifier[] = [];
/** Chậm hơn mức này (đơn vị mỗi giây) thì tính là đứng yên. */
const STILL_SPEED = 0.2;

export class BoonSystem implements GameSystem {
  /** False thì bảng không tự mở theo thời gian của màn. Bài chơi thử dùng để đo riêng phần còn lại; không đặt lại theo ván. */
  isEnabled = true;
  private readonly owned: BoonId[] = [];
  private offered: BoonId[] = [];
  /** Số mốc đã xét, dù có gặp cơ duyên hay không. */
  private passed = 0;
  /** Đã gặp ở mốc vừa xét mà bảng chưa mở. */
  private isWaiting = false;
  /** Khả năng gặp ở mỗi mốc. Bài chơi thử đặt 1 để chắc chắn gặp. */
  chance: number = CO_DUYEN.chance;
  private tier: BoonTier = 'common';
  private hasSummoned = false;
  private hasSeenImmortal = false;
  private forcedTier: BoonTier | null = null;
  /** Chỉ số không đổi của thẻ (Pháp Thiên đi chậm), gộp chung nguồn `boons` với Thừa Thắng. */
  private lasting = NONE;
  private rerolls: number = CO_DUYEN.rerolls;
  private forced = false;

  private fury: EffectOf<'dashFury'> | null = null;
  private furyModifiers = NONE;
  private furyTime = 0;
  private wasDashing = false;
  private still: EffectOf<'stillPower'> | null = null;
  private stillModifiers = NONE;
  private stillTime = 0;
  private isCharged = false;
  private rest: EffectOf<'restRegen'> | null = null;
  private quietTime = 0;
  private regenTime = 0;
  private lastHp = 0;

  constructor(private readonly context: BoonContext) {}

  get taken(): readonly BoonId[] {
    return this.owned;
  }
  get points(): number {
    return boonPointsOf(this.owned);
  }
  get choices(): readonly BoonId[] {
    return this.offered;
  }
  /** Mốc của lần chọn này là mốc thứ mấy, đếm từ 1. */
  get turn(): number {
    return Math.max(1, this.passed);
  }
  get rerollsLeft(): number {
    return this.rerolls;
  }
  get canReroll(): boolean {
    // Phẩm Tiên không đổi được.
    return this.tier !== 'immortal' && this.rerolls > 0 && this.listTier().some((id) => !this.offered.includes(id));
  }
  /** Phòng thử xin mở bảng ngay. */
  get isForced(): boolean {
    return this.forced;
  }
  /** Xét mốc kế tiếp nếu đã tới giờ, và trả về true khi đang có một lần gặp chờ mở bảng. */
  checkDue(draw: () => number = gameRandom): boolean {
    if (!this.isEnabled || this.listLeft().length === 0) return false;
    const at = CO_DUYEN.at[this.passed];
    if (!this.isWaiting && at !== undefined && this.context.difficulty.progress >= at) {
      this.passed++;
      this.isWaiting = draw() < this.chance;
    }
    return this.isWaiting;
  }

  /** Đã gặp cơ duyên mà bảng chưa mở. */
  get isPending(): boolean {
    return this.isWaiting;
  }

  /** @param tier ép phẩm của lần bốc này, bỏ trống thì theo tỉ lệ */
  force(tier: BoonTier | null = null): void {
    this.forcedTier = tier;
    this.forced = this.listLeft().length > 0;
  }

  /** Bốc các thẻ khác nhau cho lần này. */
  roll(): readonly BoonId[] {
    this.forced = this.isWaiting = false;
    // Cả ba thẻ của một lần cùng phẩm.
    this.tier = this.forcedTier ?? this.rollTier();
    this.forcedTier = null;
    if (this.listTier().length === 0) this.tier = this.listLeft().some((id) => BOONS[id].tier === 'rare') ? 'rare' : 'common';
    this.hasSeenImmortal ||= this.tier === 'immortal';
    this.offered = this.draw([]);
    return this.offered;
  }

  /** Tốn lượt đổi để bốc lại, ưu tiên thẻ không có trong lần vừa rồi. Null nếu không đổi được. */
  reroll(): readonly BoonId[] | null {
    if (this.offered.length === 0 || !this.canReroll) return null;
    this.rerolls--;
    this.offered = this.draw(this.offered);
    return this.offered;
  }

  /** Nhận thẻ thứ `index` trong lần bốc gần nhất, có tác dụng ngay. */
  choose(index: number): BoonId | null {
    const id = this.offered[index];
    if (!id) return null;
    this.offered = [];
    this.owned.push(id);
    this.apply(BOONS[id].effect, id);
    this.context.difficulty.setBoonPoints(this.points);
    return id;
  }

  /** Trainer thêm hoặc bỏ thẳng một thẻ giữa trận, không tốn lượt chọn. Trả về false nếu không đổi gì (kể cả thẻ bị cấm đi cùng). */
  set(id: BoonId, isOn: boolean): boolean {
    if (this.owned.includes(id) === isOn || (isOn && this.isBanned(id))) return false;
    const next = isOn ? [...this.owned, id] : this.owned.filter((other) => other !== id);
    // Gỡ hết rồi lắp lại phần còn giữ, nên không thẻ nào phải biết cách tự tháo.
    this.clearEffects();
    this.owned.length = 0;
    for (const card of next) {
      this.owned.push(card);
      this.apply(BOONS[card].effect, card);
    }
    this.context.difficulty.setBoonPoints(this.points);
    return true;
  }

  /** Trainer lấy hoặc bỏ tất cả. Lấy từ phẩm cao xuống, thẻ bị cấm đi cùng thẻ đã lấy thì bỏ qua. */
  setAll(isOn: boolean): boolean {
    const before = this.owned.join();
    const ids = [...BOON_IDS].sort((a, b) => BOON_POINTS[BOONS[b].tier] - BOON_POINTS[BOONS[a].tier]);
    for (const id of isOn ? ids : [...this.owned]) this.set(id, isOn);
    return this.owned.join() !== before;
  }

  reset(): void {
    this.passed = 0;
    this.isWaiting = false;
    this.owned.length = 0;
    this.offered = [];
    this.rerolls = CO_DUYEN.rerolls;
    this.forced = false;
    this.hasSummoned = false;
    this.hasSeenImmortal = false;
    this.forcedTier = null;
    this.tier = 'common';
    this.clearEffects();
    this.context.difficulty.setBoonPoints(0);
  }

  /** Gỡ tác dụng của mọi thẻ đang giữ. */
  private clearEffects(): void {
    this.fury = this.rest = this.still = null;
    this.stillModifiers = NONE;
    this.stillTime = 0;
    this.isCharged = false;
    this.lasting = NONE;
    this.context.player.setBodyScale(1);
    this.context.attacks.clearCards();
    this.furyModifiers = NONE;
    this.furyTime = this.quietTime = this.regenTime = 0;
    this.wasDashing = false;
    this.context.player.resetPerks();
    this.context.stats.set('boons', NONE);
    this.context.player.refreshModifiers();
  }

  update(dt: number, { canFight }: FrameContext): void {
    if (!canFight) return;
    this.updateFury(dt);
    this.updateStill(dt);
    this.updateRest(dt);
    this.updateChampion();
  }

  private updateChampion(): void {
    const { points, at } = BOON_PRESSURE.champion;
    const { difficulty, summonChampion } = this.context;
    if (this.hasSummoned || this.points < points || difficulty.progress < at || difficulty.isBossTime) return;
    this.hasSummoned = true;
    summonChampion();
  }

  private updateFury(dt: number): void {
    const { player } = this.context;
    const { isDashing } = player;
    const hasEnded = this.wasDashing && !isDashing;
    this.wasDashing = isDashing;
    if (hasEnded && this.fury) {
      const wasCalm = this.furyTime <= 0;
      this.furyTime = this.fury.seconds;
      if (wasCalm) this.syncStats();
    } else if (this.furyTime > 0) {
      this.furyTime -= dt;
      if (this.furyTime <= 0) this.syncStats();
    }
  }

  /** Đứng yên đủ lâu thì tụ được khí, nhúc nhích là mất. Bị đẩy lùi không tính là di chuyển. */
  private updateStill(dt: number): void {
    const { still } = this;
    if (!still) return;
    const { player, attacks } = this.context;
    const isMoving = player.isDashing || player.heading.lengthSq() > STILL_SPEED ** 2;
    this.stillTime = isMoving ? 0 : this.stillTime + dt;
    const isCharged = this.stillTime >= still.seconds;
    if (isCharged === this.isCharged) return;
    this.isCharged = attacks.isCharged = isCharged;
    this.syncStats();
  }

  private syncStats(): void {
    const fury = this.furyTime > 0 ? this.furyModifiers : NONE;
    const still = this.isCharged ? this.stillModifiers : NONE;
    this.context.stats.set('boons', [...this.lasting, ...fury, ...still]);
  }

  private updateRest(dt: number): void {
    const { rest } = this;
    if (!rest) return;
    const { player } = this.context;
    // Mất máu vì bất cứ thứ gì thì đếm lại từ đầu; đỡ hoàn hảo không mất máu nên không tính.
    if (player.currentHp < this.lastHp) this.quietTime = this.regenTime = 0;
    else this.quietTime += dt;
    if (this.quietTime >= rest.delay) {
      this.regenTime += dt;
      if (this.regenTime >= 1) {
        this.regenTime -= 1;
        player.heal(rest.perSecond);
      }
    }
    this.lastHp = player.currentHp;
  }

  private apply(effect: BoonEffect, id: BoonId): void {
    const { perks } = this.context.player;
    switch (effect.kind) {
      case 'dashCost':
        perks.dashCost = effect.cost;
        break;
      case 'dashFury':
        this.fury = effect;
        this.furyModifiers = boonModifiers(id).modifiers;
        break;
      case 'stillPower':
        this.still = effect;
        this.stillModifiers = boonModifiers(id).modifiers;
        break;
      case 'lowHpGuard':
        perks.lowHpBelow = effect.below;
        perks.lowHpReduction = effect.reduction;
        break;
      case 'restRegen':
        this.rest = effect;
        this.lastHp = this.context.player.currentHp;
        break;
      case 'eliteBane':
        perks.eliteBane = effect.damage;
        break;
      case 'resonance':
        perks.resonance = effect.damage;
        break;
      case 'bloodCast':
        perks.bloodCost = effect.cost;
        break;
      case 'giant':
        this.context.player.setBodyScale(effect.scale);
        this.lasting = boonModifiers(id).modifiers;
        this.syncStats();
        // Hồi luôn phần máu tối đa vừa thêm.
        this.context.player.refreshModifiers();
        this.context.attacks.add(effect);
        break;
      default:
        this.context.attacks.add(effect);
    }
  }

  private listLeft(): BoonId[] {
    return BOON_IDS.filter((id) => !this.owned.includes(id) && !this.isBanned(id));
  }

  private isBanned(id: BoonId): boolean {
    return BOON_BANS.some(([a, b]) => (a === id && this.owned.includes(b)) || (b === id && this.owned.includes(a)));
  }

  private rollTier(): BoonTier {
    const chance = CO_DUYEN.tierChance[this.turn - 1];
    if (!chance) return 'common';
    const roll = gameRandom();
    if (roll < chance.immortal) return this.hasSeenImmortal ? 'rare' : 'immortal';
    return roll < chance.immortal + chance.rare ? 'rare' : 'common';
  }

  /** Thẻ còn lại đúng phẩm của lần này. */
  private listTier(): BoonId[] {
    return this.listLeft().filter((id) => BOONS[id].tier === this.tier);
  }

  /** @param avoid các thẻ chỉ được bốc lại khi không còn đủ thẻ khác */
  private draw(avoid: readonly BoonId[]): BoonId[] {
    const left = this.listTier();
    const groups = [left.filter((id) => !avoid.includes(id)), left.filter((id) => avoid.includes(id))];
    const picked: BoonId[] = [];
    for (const pool of groups) {
      while (picked.length < CO_DUYEN.offer && pool.length > 0) {
        picked.push(pool.splice(Math.floor(gameRandom() * pool.length), 1)[0]);
      }
    }
    return picked;
  }
}
