/**
 * @file Kết hợp hệ: đòn Hỏa trúng con đang nhiều độc thì độc nổ lan ra xung quanh, đòn Thổ trúng con đang lạnh hoặc đóng băng thì vỡ băng.
 * `CombatSystem` sở hữu và gọi `trigger` sau mỗi đòn mang hệ. Số liệu ở `REACTIONS` trong afflictions.ts, số tầng đang có nằm ở `Afflictions`.
 */
import { REACTIONS, type ReactionId } from '../../data/afflictions';
import type { DamageElement } from '../../data/elements';
import type { DamageSource } from '../../data/skills';
import type { IncomingHit } from '../character/CharacterController';
import { Enemy } from '../entities/Enemy';
import type { DamageNumbers } from '../sandbox/DamageNumbers';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem, CombatTarget } from './CombatSystem';

/** Độ cao của số sát thương, trên số của đòn thường. */
const NUMBER_HEIGHT = 2.45;

export class ElementReactions {
  /** Sát thương của phản ứng không nhân lại khắc chế, không gây hiệu ứng hay phản ứng mới, và tự hiện số riêng ở `strike`. */
  private readonly hit: IncomingHit = { damage: 0, directionX: 0, directionZ: 0, knockback: 0, isFixed: true, isLingering: true };
  private readonly targets: CombatTarget[] = [];
  /** Còn được nổ mấy lần trong frame này. */
  private blastsLeft: number = REACTIONS.toxicBlast.perFrame;
  /** Đang xử lý một phản ứng. Quái chết vì nó có thể gây ra đòn khác, và đòn đó không được nổ tiếp. */
  private isReacting = false;

  constructor(
    private readonly combat: CombatSystem, private readonly vfx: VFXManager, private readonly numbers: DamageNumbers,
    private readonly onReact: (enemy: Enemy, id: ReactionId) => void,
    /** Phần sát thương cộng thêm cho phản ứng (thẻ Ngũ Hành Cộng Minh). */
    private readonly bonus: () => number,
  ) {}

  /** Gọi đầu mỗi frame. */
  beginFrame(): void {
    this.blastsLeft = REACTIONS.toxicBlast.perFrame;
  }

  /**
   * Con này vừa trúng một đòn mang hệ, có thể đã chết vì đòn đó. Gọi trước khi đòn để lại hiệu ứng của chính nó.
   * @param damage sát thương thật của đòn, đã nhân mọi hệ số
   */
  trigger(enemy: Enemy, element: DamageElement, damage: number, source: DamageSource): void {
    if (this.isReacting) return;
    this.isReacting = true;
    if (element === 'fire') this.explode(enemy, source);
    else if (element === 'earth') this.shatter(enemy, damage, source);
    this.isReacting = false;
  }

  /** Con chết vì chính đòn lửa vẫn nổ. */
  private explode(enemy: Enemy, source: DamageSource): void {
    const { stacks, seconds, radius, sparks, color } = REACTIONS.toxicBlast;
    if (this.blastsLeft === 0 || enemy.afflictions.poisonStacks < stacks) return;
    this.blastsLeft--;
    const { hit, targets, combat, vfx } = this;
    const { x, z } = enemy.serpent?.hitPoint ?? enemy.position;
    hit.damage = enemy.afflictions.releasePoison(seconds) * (1 + this.bonus());
    combat.findTouching(x, z, radius, targets);
    for (const target of targets) this.strike(target, color, source);
    vfx.shockwave(x, z, radius, color);
    vfx.sparkBurst(x, 0.7, z + 0.2, 0, sparks, color);
    this.onReact(enemy, 'toxicBlast');
  }

  private shatter(enemy: Enemy, damage: number, source: DamageSource): void {
    const { stacks, ratio, rest, color, sparks } = REACTIONS.shatter;
    if (!enemy.isAlive || (!enemy.isIced && enemy.afflictions.chillStacks < stacks)) return;
    if (enemy.isIced) enemy.unfreeze();
    enemy.afflictions.thaw(rest);
    const { hit, vfx } = this;
    const { x, z } = enemy.serpent?.hitPoint ?? enemy.position;
    hit.damage = damage * ratio * (1 + this.bonus());
    vfx.impact(x, 0.8, z + 0.3, 0, color, 1);
    vfx.sparkBurst(x, 0.7, z + 0.2, 0, sparks, color);
    this.strike(enemy, color, source);
    this.onReact(enemy, 'shatter');
  }

  /** Số của phản ứng nằm cao hơn và có màu riêng, để không đè lên số của đòn vừa gây ra nó. */
  private strike(target: CombatTarget, color: number, source: DamageSource): void {
    const { x, z } = (target instanceof Enemy && target.serpent?.hitPoint) || target.position;
    if (this.combat.hurt(target, this.hit, color, source)) this.numbers.spawn(x, NUMBER_HEIGHT, z + 0.3, this.hit.damage, color, 0.9);
  }
}
