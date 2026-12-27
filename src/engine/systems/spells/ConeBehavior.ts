/**
 * @file Kiểu chiêu hình quạt (Hoả Xà Thuật): mỗi nhịp phun một luồng lửa và ba con rắn lửa về hướng ngắm, đi theo người trong lúc phun.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.strike`, hình ở `FireSnakeArt`.
 */
import { isAimedSpell, type ConeSpell, type SpellId } from '../../../data/spells';
import type { Telegraph } from '../../sandbox/VFXManager';
import { FireSnakeArt } from './FireSnakeArt';
import { createAimZone, SpellBehavior, type SpellContext } from './SpellBehavior';

/** Hình tan sau nhịp cuối. */
const AFTERGLOW = 0.6;
/** Số tàn lửa bay lên mỗi nhịp, và độ sáng hắt lên sàn. */
const EMBERS = 8;
const LIGHT = 9;

export class ConeBehavior extends SpellBehavior<ConeSpell, Telegraph> {
  private readonly art: FireSnakeArt;

  constructor(id: SpellId, spell: ConeSpell, context: SpellContext) {
    super(id, spell, context, createAimZone(spell.color), AFTERGLOW);
    this.art = new FireSnakeArt(spell.reach, spell.halfAngle, spell.pulses);
    this.group.add(this.art.object);
  }

  protected showAim(): void {
    const { player } = this.context;
    const aim = isAimedSpell(this.id) ? player.aimOf(this.id) : null;
    if (!aim) return;
    this.aimZone.showSector(player.position.x, player.position.z, this.spell.reach, 0, Math.atan2(aim.y, aim.x), this.spell.halfAngle);
  }

  protected begin(): void {
    this.group.rotation.y = -Math.atan2(this.aimZ, this.aimX);
  }

  protected pulse(index: number): void {
    const { spell: { reach, halfAngle, damage, knockback, color }, aimX, aimZ, context: { player: { position: { x, z } }, combat, vfx } } = this;
    this.art.launch(index);
    vfx.flashLight(x + aimX * reach * 0.45, 1, z + aimZ * reach * 0.45, color, LIGHT);
    const angle = Math.atan2(aimZ, aimX);
    for (let i = 0; i < EMBERS; i++) {
      const turn = angle + (Math.random() * 2 - 1) * halfAngle * 0.9;
      const away = reach * (0.25 + Math.random() * 0.7);
      vfx.trail(x + Math.cos(turn) * away, 0.4 + Math.random() * 0.5, z + Math.sin(turn) * away, color);
    }
    combat.strike({ reach, arc: { halfAngle, aimX, aimZ }, damage: damage * this.power, knockback, color, source: this.id });
  }

  protected draw(dt: number): void {
    const { x, z } = this.context.player.position;
    this.group.position.set(x, 0, z);
    this.art.update(dt);
  }

  protected clear(): void {
    this.art.clear();
  }
}
