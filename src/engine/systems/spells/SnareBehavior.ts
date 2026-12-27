/**
 * @file Kiểu chiêu giữ chân (Thanh Đằng Thuật): dây leo mọc ở chỗ ngắm, mỗi nhịp siết một lần, gây sát thương rồi giữ chân con nào chưa bị giữ.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, giữ chân bằng `Enemy.root` (luật ở `ROOT` trong afflictions.ts), hình ở `VineArt`.
 */
import type { SnareSpell, SpellId } from '../../../data/spells';
import { Enemy } from '../../entities/Enemy';
import type { CombatTarget } from '../CombatSystem';
import { PointBehavior } from './PointBehavior';
import type { SpellContext } from './SpellBehavior';
import { VineArt } from './VineArt';

/** Dây héo xong sau nhịp cuối chừng này giây. Đủ dài để con bị giữ ở nhịp cuối vẫn còn dây quanh chân. */
const AFTERGLOW = 1.2;
const LIGHT = 5;

export class SnareBehavior extends PointBehavior<SnareSpell> {
  private readonly art: VineArt;
  private readonly caught: CombatTarget[] = [];

  constructor(id: SpellId, spell: SnareSpell, context: SpellContext) {
    super(id, spell, context, AFTERGLOW);
    this.art = new VineArt(spell.radius, (spell.pulses - 1) * spell.interval + AFTERGLOW);
    this.group.add(this.art.object);
  }

  protected override begin(): void {
    super.begin();
    this.art.grow(this.x, this.z, this.context.arena.halfSize);
    this.context.vfx.mistRing(this.x, this.z, this.spell.radius * 0.5, 10);
  }

  protected pulse(): void {
    const { x, z, caught, spell: { radius, damage, knockback, color, root }, context: { combat, vfx } } = this;
    this.art.squeeze();
    vfx.flashLight(x, 1, z, color, LIGHT);
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'special');
    combat.findTargets(x, z, radius, caught);
    for (const target of caught) if (target instanceof Enemy) target.root(root);
    caught.length = 0;
  }

  protected draw(dt: number): void {
    this.art.update(dt);
  }

  protected clear(): void {
    this.art.clear();
  }
}
