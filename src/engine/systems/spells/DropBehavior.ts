/**
 * @file Kiểu chiêu giáng vật nặng (Trấn Sơn Ấn): ấn đá rơi xuống chỗ ngắm, chạm đất thì đánh cả vùng một lần.
 * Bản tiến hóa: sau ấn chính, hai ấn nhỏ giáng hai bên hướng ngắm.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, choáng và vỡ băng do hệ Thổ tự gây ra, hình ở `SealArt`.
 */
import { SPELL_EVOLUTIONS, type DropSpell, type SpellId } from '../../../data/spells';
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
  /** Hai ấn nhỏ của bản tiến hóa. */
  private readonly sides: readonly SealArt[];
  /** Số giây nữa thì hai ấn nhỏ chạm đất; âm là không có ấn nào đang rơi. */
  private sidesIn = -1;

  constructor(id: SpellId, spell: DropSpell, context: SpellContext) {
    super(id, spell, context, AFTERGLOW);
    this.art = new SealArt(spell.radius, spell.delay ?? 0, AFTERGLOW, spell.color);
    this.group.add(this.art.object);
    const { radius, delay } = SPELL_EVOLUTIONS.mountainSeal.sides;
    this.sides = [new SealArt(radius, delay, AFTERGLOW - delay, spell.color), new SealArt(radius, delay, AFTERGLOW - delay, spell.color)];
    for (const side of this.sides) this.group.add(side.object);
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
    if (this.context.tierOf(this.id) > 0) this.dropSides();
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'special');
  }

  protected draw(dt: number): void {
    this.art.update(dt);
    for (const side of this.sides) side.update(dt);
    if (this.sidesIn < 0) return;
    this.sidesIn -= dt;
    // Gây sát thương sau cùng: đòn có thể hạ boss và kết thúc ván.
    if (this.sidesIn < 0) this.landSides();
  }

  protected clear(): void {
    this.sidesIn = -1;
    this.art.clear();
    for (const side of this.sides) side.clear();
  }

  private dropSides(): void {
    const { offset, delay } = SPELL_EVOLUTIONS.mountainSeal.sides;
    this.sidesIn = delay;
    this.sides.forEach((side, i) => {
      const way = i === 0 ? -offset : offset;
      // Vuông góc với hướng ngắm.
      side.object.position.set(-this.aimZ * way, 0, this.aimX * way);
      side.fall();
    });
  }

  private landSides(): void {
    const { radius, damage, knockback } = SPELL_EVOLUTIONS.mountainSeal.sides;
    const { spell: { color, sound, shake }, power, context: { combat, vfx, onPulse } } = this;
    const spots = this.sides.map((side) => ({ x: this.x + side.object.position.x, z: this.z + side.object.position.z }));
    onPulse({ sound, shake: shake * 0.6 });
    for (const [i, side] of this.sides.entries()) {
      side.land();
      vfx.groundSlam(spots[i].x, spots[i].z, radius, color);
      vfx.flashLight(spots[i].x, 1.2, spots[i].z, color, LIGHT * 0.6);
    }
    for (const spot of spots) combat.blast({ x: spot.x, z: spot.z, radius, damage: damage * power, knockback }, color, this.id, 'special');
  }
}
