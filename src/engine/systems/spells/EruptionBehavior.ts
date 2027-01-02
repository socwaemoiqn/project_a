/**
 * @file Kiểu chiêu gai trồi quanh người (Băng Trùy Thuật): mỗi nhịp một lượt gai phủ cả vòng tròn, tâm là chỗ tung chiêu và không đi theo người.
 * Bản tiến hóa rộng hơn và có thêm một đợt gai lớn sau nhịp cuối.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, hình ở `IceSpikeArt`.
 */
import { SPELL_EVOLUTIONS, type EruptionSpell, type SpellId } from '../../../data/spells';
import type { Telegraph } from '../../sandbox/VFXManager';
import { IceSpikeArt } from './IceSpikeArt';
import { createAimZone, SpellBehavior, type SpellContext } from './SpellBehavior';

/** Gai còn đứng rồi rút xuống trong chừng này giây sau nhịp cuối. */
const AFTERGLOW = 1.3;
const LIGHT = 9;

export class EruptionBehavior extends SpellBehavior<EruptionSpell, Telegraph> {
  private readonly base: IceSpikeArt;
  /** Hình bản tiến hóa: rộng hơn, có thêm một đợt cho cú kết. */
  private readonly wide: IceSpikeArt;
  private art: IceSpikeArt;
  /** Số giây nữa thì đợt gai kết trồi; âm là không còn đợt nào chờ. */
  private finaleIn = -1;
  private x = 0;
  private z = 0;

  constructor(id: SpellId, spell: EruptionSpell, context: SpellContext) {
    super(id, spell, context, createAimZone(spell.color), AFTERGLOW);
    this.base = this.art = new IceSpikeArt(spell.radius, spell.pulses, spell.color);
    this.wide = new IceSpikeArt(SPELL_EVOLUTIONS.iceSpikes.radius, spell.pulses + 1, spell.color);
    this.group.add(this.base.object, this.wide.object);
  }

  private get isEvolved(): boolean {
    return this.context.tierOf(this.id) > 0;
  }

  private get radius(): number {
    return this.art === this.wide ? SPELL_EVOLUTIONS.iceSpikes.radius : this.spell.radius;
  }

  protected showAim(): void {
    const { x, z } = this.context.player.position;
    this.aimZone.showCircle(x, z, this.isEvolved ? SPELL_EVOLUTIONS.iceSpikes.radius : this.spell.radius);
  }

  protected begin(): void {
    const { x, z } = this.context.player.position;
    this.x = x;
    this.z = z;
    this.art = this.isEvolved ? this.wide : this.base;
    this.base.object.visible = this.art === this.base;
    this.wide.object.visible = this.art === this.wide;
    this.art.place(x, z);
  }

  protected pulse(index: number): void {
    const { x, z, radius, spell: { damage, knockback, color }, context: { arena, combat, vfx } } = this;
    if (this.art === this.wide && index === this.spell.pulses - 1) this.finaleIn = SPELL_EVOLUTIONS.iceSpikes.finale.delay;
    this.art.erupt(index, arena.halfSize);
    vfx.shockwave(x, z, radius, color);
    vfx.mistRing(x, z, radius * 0.45, 10);
    vfx.flashLight(x, 1, z, color, LIGHT);
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'special');
  }

  protected draw(dt: number): void {
    this.art.update(dt);
    if (this.finaleIn < 0) return;
    this.finaleIn -= dt;
    // Gây sát thương sau cùng: đòn có thể hạ boss và kết thúc ván.
    if (this.finaleIn < 0) this.finale();
  }

  protected clear(): void {
    this.finaleIn = -1;
    this.base.clear();
    this.wide.clear();
  }

  /** Đợt gai lớn kết chiêu. */
  private finale(): void {
    const { x, z, radius, spell: { color, sound, shake, knockback }, context: { arena, combat, vfx, onPulse } } = this;
    onPulse({ sound, shake: shake * 1.5 });
    this.art.erupt(this.spell.pulses, arena.halfSize);
    vfx.shockwave(x, z, radius * 1.1, 0xffffff);
    vfx.mistRing(x, z, radius * 0.8, 18);
    vfx.flashLight(x, 1.2, z, color, LIGHT * 1.4);
    combat.blast({ x, z, radius, damage: SPELL_EVOLUTIONS.iceSpikes.finale.damage * this.power, knockback }, color, this.id, 'special');
  }
}
