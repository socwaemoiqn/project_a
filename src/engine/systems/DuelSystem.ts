/**
 * @file Luật của trận đấu một đối một (Tâm ma): ghép chiêu của người chơi vào đòn của đối thủ, gọi nó ra lúc vào trận và đếm số lần người chơi trúng đòn.
 * `SandboxEngine` bật `isActive` theo `RunFlow.isDuel` và gọi `count` mỗi khi người chơi nhận đòn. Báo ra UI qua `duel:change`. Số liệu ở src/data/tamMa.ts.
 */
import { DRAGON_PALM } from '../../data/dragonPalm';
import { ENEMIES, MIMIC_SPELL_IDS, type EnemyDefinition, type EnemySpecial, type MimicSpellId } from '../../data/enemies';
import { SPELLS } from '../../data/spells';
import { MIMIC, TAM_MA } from '../../data/tamMa';
import type { HitResult } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { BossSystem } from './BossSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { RainSystem } from './RainSystem';

/** Những gì người chơi mang vào trận và đã mở trong kho, để Tâm ma mượn. */
export interface DuelKit {
  equipped: readonly string[];
  unlocked: readonly string[];
}

const isMimic = (id: string): id is MimicSpellId => (MIMIC_SPELL_IDS as readonly string[]).includes(id);

/** Đòn `mimic` của một chiêu. */
function mimicSpecial(spell: MimicSpellId): EnemySpecial {
  const definition = spell === 'sword' || spell === 'dragon' ? null : SPELLS[spell];
  const { windup, damage } = MIMIC.forms[spell === 'dragon' ? 'dragon' : definition?.kind ?? 'slash'];
  // Hình quạt và vòng quanh người chỉ tung khi người chơi đã ở trong tầm.
  const maxRange = definition?.kind === 'cone' ? definition.reach * 0.9
    : definition?.kind === 'eruption' ? definition.radius * MIMIC.forms.eruption.scale * 0.9
    : spell === 'dragon' ? DRAGON_PALM.distance : Infinity;
  return {
    kind: 'mimic', spell, windup, damage, maxRange, minRange: 0, knockback: MIMIC.knockback, cooldown: MIMIC.cooldown,
    breakStun: 1, isMajor: true, sound: 'bossDash',
  };
}

/**
 * Chọn chiêu cho một trận rồi xen vào đòn sẵn có của Tâm ma. Chiêu đang mang được ưu tiên: ra trước và ra hai lần mỗi vòng;
 * thêm vài chiêu bốc ngẫu nhiên từ kho đã mở. Giáng Long Chưởng thì trận nào cũng có, dù người chơi không mang.
 */
function compose({ equipped, unlocked }: DuelKit): EnemyDefinition {
  const boss = ENEMIES[TAM_MA.boss];
  const own = equipped.filter(isMimic);
  const spare = unlocked.filter(isMimic).filter((id) => !own.includes(id) && id !== 'dragon');
  const extra: MimicSpellId[] = [];
  while (extra.length < MIMIC.extra && spare.length > 0) extra.push(...spare.splice(Math.floor(Math.random() * spare.length), 1));
  const order: MimicSpellId[] = [...own, ...extra, ...own];
  if (!order.includes('dragon')) order.push('dragon');
  const base = boss.specials ?? [];
  const specials: EnemySpecial[] = [];
  for (let i = 0; i < Math.max(order.length, base.length); i++) {
    if (i < order.length) specials.push(mimicSpecial(order[i]));
    if (i < base.length) specials.push(base[i]);
  }
  return { ...boss, specials };
}

export class DuelSystem implements GameSystem {
  /** Đang ở trận một đối một. Đặt trước khi ván được đưa về đầu, nên `reset` không xoá. */
  isActive = false;
  private hits = 0;
  private isCalled = false;
  /** Số giây tới cơn mưa kế, đếm khi trời đang tạnh. */
  private rainIn: number = MIMIC.rain.first;

  /**
   * @param rain cơn mưa riêng của đối thủ, không đụng tới chỉ số người chơi
   * @param onRain đối thủ vừa gọi mưa
   */
  constructor(
    private readonly bus: EventBus,
    private readonly boss: BossSystem,
    private readonly kit: () => DuelKit,
    private readonly rain: Pick<RainSystem, 'cast' | 'isRaining'>,
    private readonly onRain: () => void,
  ) {}

  get hitCount(): number {
    return this.hits;
  }

  reset(): void {
    this.hits = 0;
    this.isCalled = false;
    this.rainIn = MIMIC.rain.first;
    this.report();
  }

  update(dt: number, { canFight }: FrameContext): void {
    if (!this.isActive || !canFight) return;
    if (!this.isCalled) {
      this.isCalled = true;
      this.boss.summon(TAM_MA.boss, TAM_MA.scale, compose(this.kit()));
      return;
    }
    this.updateRain(dt);
  }

  /** Mưa làm đối thủ chạy nhanh hơn. Đối thủ ngã thì không gọi thêm. */
  private updateRain(dt: number): void {
    const foe = this.boss.current;
    if (!foe?.isAlive) return;
    const { duration, cooldown, haste } = MIMIC.rain;
    foe.haste = this.rain.isRaining ? haste : 1;
    if (this.rain.isRaining) return;
    this.rainIn -= dt;
    if (this.rainIn > 0) return;
    this.rainIn = cooldown;
    this.rain.cast(duration);
    this.onRain();
  }

  /** Chỉ đòn làm mất máu mới tính. Né được hoặc đỡ được thì không. */
  count(result: Exclude<HitResult, 'IGNORED'>): void {
    if (!this.isActive || (result !== 'HIT' && result !== 'CRUSHED')) return;
    this.hits++;
    this.report();
  }

  private report(): void {
    this.bus.emit('duel:change', this.isActive ? { hits: this.hits } : null);
  }
}
