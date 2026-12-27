/**
 * @file Cơ Duyên trong một trận: tới mốc nào thì được chọn, bốc và đổi thẻ, giữ thẻ đã lấy và chạy tác dụng của chúng.
 * `RunFlow` mở bảng khi `isDue`. Tác dụng đi qua `CharacterController.perks` và nguồn `boons` của `StatSheet`;
 * phần quái mạnh lên giao cho `DifficultySystem`. Số liệu ở src/data/boons.ts.
 */
import { BOON_IDS, BOON_POINTS, BOON_PRESSURE, BOONS, CO_DUYEN, type BoonEffect, type BoonId } from '../../data/boons';
import type { ActiveModifier } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { StatSheet } from './StatSheet';

export interface BoonContext {
  player: CharacterController;
  difficulty: DifficultySystem;
  stats: StatSheet;
}

type EffectOf<K extends BoonEffect['kind']> = Extract<BoonEffect, { kind: K }>;

const NONE: readonly ActiveModifier[] = [];

export class BoonSystem implements GameSystem {
  /** False thì bảng không tự mở theo thời gian của màn. Bài chơi thử dùng để đo riêng phần còn lại; không đặt lại theo ván. */
  isEnabled = true;
  private readonly owned: BoonId[] = [];
  private offered: BoonId[] = [];
  private rerolls: number = CO_DUYEN.rerolls;
  private forced = false;

  private fury: EffectOf<'dashFury'> | null = null;
  private furyModifiers = NONE;
  private furyTime = 0;
  private wasDashing = false;
  private rest: EffectOf<'restRegen'> | null = null;
  private quietTime = 0;
  private regenTime = 0;
  private lastHp = 0;

  constructor(private readonly context: BoonContext) {}

  get taken(): readonly BoonId[] {
    return this.owned;
  }
  get points(): number {
    const total = this.owned.reduce((sum, id) => sum + BOON_POINTS[BOONS[id].tier], 0);
    return Math.min(BOON_PRESSURE.maxPoints, total);
  }
  get choices(): readonly BoonId[] {
    return this.offered;
  }
  /** Lần chọn kế tiếp là lần thứ mấy, đếm từ 1. */
  get turn(): number {
    return Math.min(CO_DUYEN.at.length, this.owned.length + 1);
  }
  get rerollsLeft(): number {
    return this.rerolls;
  }
  get canReroll(): boolean {
    return this.rerolls > 0 && this.listLeft().some((id) => !this.offered.includes(id));
  }
  /** Phòng thử xin mở bảng ngay. */
  get isForced(): boolean {
    return this.forced;
  }
  /** Đã tới mốc kế tiếp mà chưa chọn. */
  get isDue(): boolean {
    const at = CO_DUYEN.at[this.owned.length];
    return this.isEnabled && at !== undefined && this.context.difficulty.progress >= at && this.listLeft().length > 0;
  }

  force(): void {
    this.forced = this.owned.length < CO_DUYEN.at.length && this.listLeft().length > 0;
  }

  /** Bốc các thẻ khác nhau cho lần này. */
  roll(): readonly BoonId[] {
    this.forced = false;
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

  reset(): void {
    this.owned.length = 0;
    this.offered = [];
    this.rerolls = CO_DUYEN.rerolls;
    this.forced = false;
    this.fury = this.rest = null;
    this.furyModifiers = NONE;
    this.furyTime = this.quietTime = this.regenTime = 0;
    this.wasDashing = false;
    this.context.player.resetPerks();
    this.context.stats.set('boons', NONE);
    this.context.difficulty.setBoonPoints(0);
  }

  update(dt: number, { canFight }: FrameContext): void {
    if (!canFight) return;
    this.updateFury(dt);
    this.updateRest(dt);
  }

  private updateFury(dt: number): void {
    const { player, stats } = this.context;
    const { isDashing } = player;
    const hasEnded = this.wasDashing && !isDashing;
    this.wasDashing = isDashing;
    if (hasEnded && this.fury) {
      if (this.furyTime <= 0) stats.set('boons', this.furyModifiers);
      this.furyTime = this.fury.seconds;
    } else if (this.furyTime > 0) {
      this.furyTime -= dt;
      if (this.furyTime <= 0) stats.set('boons', NONE);
    }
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
        this.furyModifiers = [{ stat: 'damage', multiply: 1 + effect.damage, from: id }];
        break;
      case 'lowHpGuard':
        perks.lowHpBelow = effect.below;
        perks.lowHpReduction = effect.reduction;
        break;
      case 'restRegen':
        this.rest = effect;
        this.lastHp = this.context.player.currentHp;
        break;
      case 'parryReach':
        perks.parryScale = effect.scale;
        break;
    }
  }

  private listLeft(): BoonId[] {
    return BOON_IDS.filter((id) => !this.owned.includes(id));
  }

  /** @param avoid các thẻ chỉ được bốc lại khi không còn đủ thẻ khác */
  private draw(avoid: readonly BoonId[]): BoonId[] {
    const left = this.listLeft();
    const groups = [left.filter((id) => !avoid.includes(id)), left.filter((id) => avoid.includes(id))];
    const picked: BoonId[] = [];
    for (const pool of groups) {
      while (picked.length < CO_DUYEN.offer && pool.length > 0) {
        picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      }
    }
    return picked;
  }
}
