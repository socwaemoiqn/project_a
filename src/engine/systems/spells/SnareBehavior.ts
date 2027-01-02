/**
 * @file Kiểu chiêu giữ chân (Thanh Đằng Thuật): dây leo mọc ở chỗ ngắm, mỗi nhịp siết một lần, gây sát thương rồi giữ chân con nào chưa bị giữ.
 * Bản tiến hóa rộng hơn, sau nhịp cuối một chùm đại đằng trồi ở giữa.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, giữ chân bằng `Enemy.root` (luật ở `ROOT` trong afflictions.ts), hình ở `VineArt`.
 */
import { SPELL_EVOLUTIONS, type SnareSpell, type SpellId } from '../../../data/spells';
import { Enemy } from '../../entities/Enemy';
import type { CombatTarget } from '../CombatSystem';
import { PointBehavior } from './PointBehavior';
import type { SpellContext } from './SpellBehavior';
import { VineArt } from './VineArt';

/** Dây héo xong sau nhịp cuối chừng này giây. Đủ dài để con bị giữ ở nhịp cuối vẫn còn dây quanh chân. */
const AFTERGLOW = 1.2;
const LIGHT = 5;

export class SnareBehavior extends PointBehavior<SnareSpell> {
  private readonly base: VineArt;
  private readonly wide: VineArt;
  /** Chùm đại đằng ở giữa, chỉ bản tiến hóa dùng. */
  private readonly core: VineArt;
  private art: VineArt;
  /** Số giây nữa thì đại đằng trồi; âm là không còn gì chờ. */
  private finaleIn = -1;
  private readonly caught: CombatTarget[] = [];

  constructor(id: SpellId, spell: SnareSpell, context: SpellContext) {
    super(id, spell, context, AFTERGLOW);
    const life = (spell.pulses - 1) * spell.interval + AFTERGLOW;
    const { radius, density, finale } = SPELL_EVOLUTIONS.vines;
    this.base = this.art = new VineArt(spell.radius, life);
    this.wide = new VineArt(radius, life, 1, density);
    this.core = new VineArt(finale.radius, AFTERGLOW - finale.delay, finale.height);
    this.group.add(this.base.object, this.wide.object, this.core.object);
  }

  private get isEvolved(): boolean {
    return this.context.tierOf(this.id) > 0;
  }

  protected override get aimRadius(): number {
    return this.isEvolved ? SPELL_EVOLUTIONS.vines.radius : this.spell.radius;
  }

  protected override begin(): void {
    super.begin();
    this.art = this.isEvolved ? this.wide : this.base;
    this.base.object.visible = this.art === this.base;
    this.wide.object.visible = this.art === this.wide;
    this.art.grow(this.x, this.z, this.context.arena.halfSize);
    this.context.vfx.mistRing(this.x, this.z, this.radius * 0.5, 10);
  }

  protected pulse(index: number): void {
    const { x, z, radius, caught, spell: { damage, knockback, color, root }, context: { combat, vfx } } = this;
    if (this.art === this.wide && index === this.spell.pulses - 1) this.finaleIn = SPELL_EVOLUTIONS.vines.finale.delay;
    this.art.squeeze();
    vfx.flashLight(x, 1, z, color, LIGHT);
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'special');
    combat.findTargets(x, z, radius, caught);
    for (const target of caught) if (target instanceof Enemy) target.root(root);
    caught.length = 0;
  }

  protected draw(dt: number): void {
    this.art.update(dt);
    this.core.update(dt);
    if (this.finaleIn < 0) return;
    this.finaleIn -= dt;
    // Gây sát thương sau cùng: đòn có thể hạ boss và kết thúc ván.
    if (this.finaleIn < 0) this.finale();
  }

  protected clear(): void {
    this.finaleIn = -1;
    this.base.clear();
    this.wide.clear();
    this.core.clear();
  }

  private get radius(): number {
    return this.art === this.wide ? SPELL_EVOLUTIONS.vines.radius : this.spell.radius;
  }

  private finale(): void {
    const { x, z, radius, spell: { color, sound, shake, knockback }, context: { arena, combat, vfx, onPulse } } = this;
    onPulse({ sound, shake: shake * 3 });
    this.core.grow(x, z, arena.halfSize);
    vfx.shockwave(x, z, radius, color);
    vfx.sparkBurst(x, 0.8, z, 0, 18, color);
    vfx.flashLight(x, 1.4, z, color, LIGHT * 2);
    combat.blast({ x, z, radius, damage: SPELL_EVOLUTIONS.vines.finale.damage * this.power, knockback }, color, this.id, 'special');
  }
}
