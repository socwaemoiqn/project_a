/**
 * @file Kiểu chiêu gai trồi quanh người (Băng Trùy Thuật): mỗi nhịp một lượt gai phủ cả vòng tròn, tâm là chỗ tung chiêu và không đi theo người.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, hình ở `IceSpikeArt`.
 */
import type { EruptionSpell, SpellId } from '../../../data/spells';
import type { Telegraph } from '../../sandbox/VFXManager';
import { IceSpikeArt } from './IceSpikeArt';
import { createAimZone, SpellBehavior, type SpellContext } from './SpellBehavior';

/** Gai còn đứng rồi rút xuống trong chừng này giây sau nhịp cuối. */
const AFTERGLOW = 1.1;
const LIGHT = 9;

export class EruptionBehavior extends SpellBehavior<EruptionSpell, Telegraph> {
  private readonly art: IceSpikeArt;
  private x = 0;
  private z = 0;

  constructor(id: SpellId, spell: EruptionSpell, context: SpellContext) {
    super(id, spell, context, createAimZone(spell.color), AFTERGLOW);
    this.art = new IceSpikeArt(spell.radius, spell.pulses, spell.color);
    this.group.add(this.art.object);
  }

  protected showAim(): void {
    const { x, z } = this.context.player.position;
    this.aimZone.showCircle(x, z, this.spell.radius);
  }

  protected begin(): void {
    const { x, z } = this.context.player.position;
    this.x = x;
    this.z = z;
    this.art.place(x, z);
  }

  protected pulse(index: number): void {
    const { x, z, spell: { radius, damage, knockback, color }, context: { arena, combat, vfx } } = this;
    this.art.erupt(index, arena.halfSize);
    vfx.shockwave(x, z, radius, color);
    vfx.mistRing(x, z, radius * 0.45, 10);
    vfx.flashLight(x, 1, z, color, LIGHT);
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'special');
  }

  protected draw(dt: number): void {
    this.art.update(dt);
  }

  protected clear(): void {
    this.art.clear();
  }
}
