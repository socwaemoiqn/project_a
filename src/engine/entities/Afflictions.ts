/**
 * @file Hiệu ứng bất lợi đang có trên một con quái: cháy, trúng độc mấy tầng, lạnh mấy tầng, choáng, phá giáp mấy tầng. Chỉ là vài con số, không cấp phát lúc chơi.
 * `Enemy` sở hữu và xoá lúc sinh ra. `CombatSystem` gọi `apply` và đọc `damageTaken`, `AfflictionSystem` gọi `advance`, `SpawnSystem` đọc `pace`. Số liệu ở afflictions.ts.
 */
import {
  AFFLICTION_MARK, AFFLICTION_RESIST, type AfflictionEffect, type AfflictionKind, type BurnEffect, type ChillEffect, type PoisonEffect, POISON_POWER, type StunEffect,
} from '../../data/afflictions';
import type { EnemyRank } from '../../data/difficulty';
import type { DamageSource } from '../../data/skills';
import { DamageOverTime } from './DamageOverTime';

export class Afflictions {
  readonly burn = new DamageOverTime();
  readonly poison = new DamageOverTime();
  /** Số tầng lạnh đang có. */
  chillStacks = 0;
  /** Số tầng độc đang có, và sát thương mỗi nhịp của một tầng. */
  poisonStacks = 0;
  private venom = 0;
  private slow = 0;
  private chillTime = 0;
  /** Còn chừng này giây mới cộng tầng lạnh tiếp, hoặc choáng tiếp. */
  private chillRest = 0;
  private stunRest = 0;
  private stunTime = 0;
  private sunderTime = 0;
  /** Số tầng phá giáp đang có. */
  sunderStacks = 0;
  private sunder = 0;

  /** Nhân với tốc độ đi. */
  get pace(): number {
    return 1 - this.slow;
  }

  /** Phần sát thương nhận thêm vì bị phá giáp. */
  get extraDamage(): number {
    return this.sunder;
  }

  /** Hiệu ứng hiện trên đầu quái, mỗi con chỉ một cái để màn hình không rối. Choáng rất ngắn nên đứng đầu. Thứ đang làm mất máu đứng trước thứ chỉ làm yếu đi. */
  get visible(): AfflictionKind | null {
    if (this.stunTime > 0) return 'stun';
    if (this.burn.isActive) return 'burn';
    if (this.poison.isActive) return 'poison';
    if (this.chillStacks > 0) return 'chill';
    return this.sunderTime > 0 ? 'sunder' : null;
  }

  /** Số tầng ghi trên biểu tượng, 0 là hiệu ứng này không có tầng. */
  stacksOf(kind: AfflictionKind): number {
    switch (kind) {
      case 'poison':
        return this.poisonStacks;
      case 'chill':
        return this.chillStacks;
      case 'sunder':
        return this.sunderStacks;
      default:
        return 0;
    }
  }

  /** Độ đậm của biểu tượng, 0..1: mờ dần khi sắp hết, 0 là không dính. */
  strengthOf(kind: AfflictionKind): number {
    switch (kind) {
      case 'burn':
        return this.burn.isActive ? fade(this.burn.time) : 0;
      case 'poison':
        return this.poison.isActive ? fade(this.poison.time) : 0;
      case 'chill':
        return fade(this.chillTime);
      case 'sunder':
        return fade(this.sunderTime);
      case 'stun':
        return this.stunTime > 0 ? 1 : 0;
    }
  }

  clear(): void {
    this.burn.clear();
    this.poison.clear();
    this.poisonStacks = this.venom = this.chillStacks = this.slow = this.chillTime = this.chillRest = 0;
    this.stunTime = this.stunRest = this.sunderTime = this.sunderStacks = this.sunder = 0;
  }

  /**
   * Vừa trúng một đòn mang hệ. Mọi khoảng thời gian ngắn đi theo kháng của hạng quái, riêng độc thì yếu đi.
   * @param damage sát thương thật của đòn, đã nhân mọi hệ số
   * @returns số giây phải đóng băng hoặc choáng, 0 là không
   */
  apply(effect: AfflictionEffect, damage: number, rank: EnemyRank, source: DamageSource): number {
    const share = 1 - AFFLICTION_RESIST[rank];
    switch (effect.kind) {
      case 'burn':
        this.ignite(effect, damage, share, source);
        return 0;
      case 'poison':
        this.envenom(effect, damage, share, source);
        return 0;
      case 'chill':
        return this.chill(effect, rank, share);
      case 'stun':
        return this.daze(effect, rank, share);
      case 'sunder':
        this.sunderStacks = Math.min(effect.stacks, this.sunderStacks + 1);
        this.sunder = effect.bonus * this.sunderStacks;
        this.sunderTime = effect.seconds * share;
        return 0;
    }
  }

  /** Độc nổ: tan hết. @returns lượng máu nó gây ra trong `seconds` giây */
  releasePoison(seconds: number): number {
    const damage = this.poison.perSecond * seconds;
    this.poison.clear();
    this.poisonStacks = this.venom = 0;
    return damage;
  }

  /** Đã đóng băng hoặc vỡ băng xong: bỏ hết tầng và nghỉ chừng này giây. */
  thaw(rest: number): void {
    this.chillStacks = this.slow = this.chillTime = 0;
    this.chillRest = rest;
  }

  /** Chạy đồng hồ của những hiệu ứng không gây sát thương. `burn` và `poison` do `AfflictionSystem` chạy, vì cần báo sát thương ra ngoài. */
  advance(dt: number): void {
    this.chillRest = Math.max(0, this.chillRest - dt);
    this.stunRest = Math.max(0, this.stunRest - dt);
    this.stunTime = Math.max(0, this.stunTime - dt);
    if (this.chillStacks > 0) {
      this.chillTime -= dt;
      if (this.chillTime <= 0) this.chillStacks = this.slow = this.chillTime = 0;
    }
    if (this.sunderTime > 0) {
      this.sunderTime -= dt;
      if (this.sunderTime <= 0) this.sunder = this.sunderStacks = this.sunderTime = 0;
    }
  }

  private ignite({ ratio, seconds, interval }: BurnEffect, damage: number, share: number, source: DamageSource): void {
    const each = (damage * ratio * interval) / seconds;
    if (this.burn.isActive && each < this.burn.damage) return;
    this.burn.start(each, seconds * share, interval);
    this.burn.source = source;
  }

  /** Mọi tầng cùng mạnh bằng đòn độc mạnh nhất đã trúng, và cùng tan một lúc. */
  private envenom({ ratio, seconds, interval, stacks }: PoisonEffect, damage: number, share: number, source: DamageSource): void {
    if (!this.poison.isActive) this.poisonStacks = this.venom = 0;
    const each = damage * ratio * interval * share * (POISON_POWER[source] ?? 1);
    if (each >= this.venom) {
      this.venom = each;
      this.poison.source = source;
    }
    this.poisonStacks = Math.min(stacks, this.poisonStacks + 1);
    this.poison.start(this.venom * this.poisonStacks, seconds, interval);
  }

  private chill({ slow, stacks, seconds, freeze, maxSlow }: ChillEffect, rank: EnemyRank, share: number): number {
    if (this.chillRest > 0) return 0;
    this.chillStacks = Math.min(stacks, this.chillStacks + 1);
    this.slow = Math.min(maxSlow[rank], this.chillStacks * slow);
    this.chillTime = seconds * share;
    return this.chillStacks === stacks ? freeze[rank] * share : 0;
  }

  private daze({ seconds, rest }: StunEffect, rank: EnemyRank, share: number): number {
    if (this.stunRest > 0 || seconds[rank] === 0) return 0;
    this.stunTime = seconds[rank] * share;
    this.stunRest = rest;
    return this.stunTime;
  }
}

const fade = (time: number): number => Math.min(1, time / AFFLICTION_MARK.fade);
