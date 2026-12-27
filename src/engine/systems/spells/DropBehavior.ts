/**
 * @file Kiểu chiêu giáng vật nặng (Trấn Sơn Ấn): ấn đá rơi xuống chỗ ngắm, chạm đất thì đánh cả vùng một lần.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, choáng và vỡ băng do hệ Thổ tự gây ra, hình ở `SealArt`.
 */
import type { DropSpell, SpellId } from '../../../data/spells';
import { PointBehavior } from './PointBehavior';
import { SealArt } from './SealArt';
import type { SpellContext } from './SpellBehavior';

/** Ấn đứng yên rồi tan sau khi chạm đất. */
const AFTERGLOW = 1.15;
const LIGHT = 12;
/** Vụn đá bắn lên. */
const CHIPS = 16;

export class DropBehavior extends PointBehavior<DropSpell> {
  private readonly art: SealArt;

  constructor(id: SpellId, spell: DropSpell, context: SpellContext) {
    super(id, spell, context, AFTERGLOW);
    this.art = new SealArt(spell.radius, spell.delay ?? 0, AFTERGLOW, spell.color);
    this.group.add(this.art.object);
  }

  protected override begin(): void {
    super.begin();
    this.art.fall();
  }

  protected pulse(): void {
    const { x, z, spell: { radius, damage, knockback, color }, context: { combat, vfx } } = this;
    this.art.land();
    vfx.groundSlam(x, z, radius, color);
    vfx.sparkBurst(x, 0.4, z + 0.3, 0, CHIPS, color);
    vfx.flashLight(x, 1.4, z, color, LIGHT);
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'special');
  }

  protected draw(dt: number): void {
    this.art.update(dt);
  }

  protected clear(): void {
    this.art.clear();
  }
}
