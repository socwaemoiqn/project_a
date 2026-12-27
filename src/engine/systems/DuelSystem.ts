/**
 * @file Luật của trận đấu một đối một (Tâm ma): ghép chiêu của người chơi vào đòn của đối thủ, gọi nó ra lúc vào trận và đếm số lần người chơi trúng đòn.
 * `SandboxEngine` bật `isActive` theo `RunFlow.isDuel` và gọi `count` mỗi khi người chơi nhận đòn. Báo ra UI qua `duel:change`. Số liệu ở src/data/tamMa.ts.
 */
import { ENEMIES, MIMIC_SPELL_IDS, type EnemyDefinition, type EnemySpecial, type MimicSpellId } from '../../data/enemies';
import { SPELLS } from '../../data/spells';
import { MIMIC, TAM_MA } from '../../data/tamMa';
import type { HitResult } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { BossSystem } from './BossSystem';
import type { FrameContext, GameSystem } from './GameSystem';

/** Những gì người chơi mang vào trận và đã mở trong kho, để Tâm ma mượn. */
export interface DuelKit {
  equipped: readonly string[];
  unlocked: readonly string[];
}

const isMimic = (id: string): id is MimicSpellId => (MIMIC_SPELL_IDS as readonly string[]).includes(id);

/** Đòn `mimic` của một chiêu. */
function mimicSpecial(spell: MimicSpellId): EnemySpecial {
  const definition = spell === 'sword' ? null : SPELLS[spell];
  const { windup, damage } = MIMIC.forms[definition?.kind ?? 'slash'];
  // Hình quạt và vòng quanh người chỉ tung khi người chơi đã ở trong tầm.
  const maxRange = definition?.kind === 'cone' ? definition.reach * 0.9
    : definition?.kind === 'eruption' ? definition.radius * MIMIC.forms.eruption.scale * 0.9 : Infinity;
  return {
    kind: 'mimic', spell, windup, damage, maxRange, minRange: 0, knockback: MIMIC.knockback, cooldown: MIMIC.cooldown,
    breakStun: 1, isMajor: true, sound: 'bossDash',
  };
}

/**
 * Chọn chiêu cho một trận rồi xen vào đòn sẵn có của Tâm ma. Chiêu đang mang được ưu tiên: ra trước và ra hai lần mỗi vòng;
 * thêm vài chiêu bốc ngẫu nhiên từ kho đã mở.
 */
function compose({ equipped, unlocked }: DuelKit): EnemyDefinition {
  const boss = ENEMIES[TAM_MA.boss];
  const own = equipped.filter(isMimic);
  const spare = unlocked.filter(isMimic).filter((id) => !own.includes(id));
  const extra: MimicSpellId[] = [];
  while (extra.length < MIMIC.extra && spare.length > 0) extra.push(...spare.splice(Math.floor(Math.random() * spare.length), 1));
  const order = [...own, ...extra, ...own];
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

  constructor(private readonly bus: EventBus, private readonly boss: BossSystem, private readonly kit: () => DuelKit) {}

  get hitCount(): number {
    return this.hits;
  }

  reset(): void {
    this.hits = 0;
    this.isCalled = false;
    this.report();
  }

  update(_: number, { canFight }: FrameContext): void {
    if (!this.isActive || this.isCalled || !canFight) return;
    this.isCalled = true;
    this.boss.summon(TAM_MA.boss, TAM_MA.scale, compose(this.kit()));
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
