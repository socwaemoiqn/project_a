/**
 * @file Kiểu chiêu hình quạt (Hoả Xà Thuật): mỗi nhịp phun một luồng lửa và ba con rắn lửa về hướng ngắm, đi theo người trong lúc phun.
 * Bản tiến hóa (`SPELL_EVOLUTIONS`) có quạt rộng hơn và ba cú nổ ở đầu ba làn sau nhịp cuối.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.strike`, hình ở `FireSnakeArt`.
 */
import { isAimedSpell, SPELL_EVOLUTIONS, type ConeSpell, type SpellId } from '../../../data/spells';
import type { Telegraph } from '../../sandbox/VFXManager';
import { FireSnakeArt } from './FireSnakeArt';
import { createAimZone, SpellBehavior, type SpellContext } from './SpellBehavior';

/** Hình tan sau nhịp cuối. */
const AFTERGLOW = 0.6;
/** Số tàn lửa bay lên mỗi nhịp, và độ sáng hắt lên sàn. */
const EMBERS = 8;
const LIGHT = 9;

export class ConeBehavior extends SpellBehavior<ConeSpell, Telegraph> {
  private readonly base: FireSnakeArt;
  private readonly wide: FireSnakeArt;
  /** Hình của lần tung này, theo bậc lúc bấm. */
  private art: FireSnakeArt;
  /** Số giây nữa thì ba đầu rắn nổ; âm là không còn cú nổ nào chờ. */
  private burstIn = -1;

  constructor(id: SpellId, spell: ConeSpell, context: SpellContext) {
    super(id, spell, context, createAimZone(spell.color), AFTERGLOW);
    this.base = this.art = new FireSnakeArt(spell.reach, spell.halfAngle, spell.pulses);
    this.wide = new FireSnakeArt(spell.reach, SPELL_EVOLUTIONS.fireSnake.halfAngle, spell.pulses);
    this.group.add(this.base.object, this.wide.object);
  }

  private get isEvolved(): boolean {
    return this.context.tierOf(this.id) > 0;
  }

  private get halfAngle(): number {
    return this.isEvolved ? SPELL_EVOLUTIONS.fireSnake.halfAngle : this.spell.halfAngle;
  }

  protected showAim(): void {
    const { player } = this.context;
    const aim = isAimedSpell(this.id) ? player.aimOf(this.id) : null;
    if (!aim) return;
    this.aimZone.showSector(player.position.x, player.position.z, this.spell.reach, 0, Math.atan2(aim.y, aim.x), this.halfAngle);
  }

  protected begin(): void {
    this.group.rotation.y = -Math.atan2(this.aimZ, this.aimX);
    this.art = this.isEvolved ? this.wide : this.base;
    this.base.object.visible = this.art === this.base;
    this.wide.object.visible = this.art === this.wide;
  }

  protected pulse(index: number): void {
    const { halfAngle, spell: { reach, damage, knockback, color }, aimX, aimZ, context: { player: { position: { x, z } }, combat, vfx } } = this;
    this.art.launch(index);
    if (this.isEvolved && index === this.spell.pulses - 1) this.burstIn = SPELL_EVOLUTIONS.fireSnake.burst.delay;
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
    if (this.burstIn < 0) return;
    this.burstIn -= dt;
    // Gây sát thương sau cùng: đòn có thể hạ boss và kết thúc ván.
    if (this.burstIn < 0) this.burst();
  }

  protected clear(): void {
    this.burstIn = -1;
    this.base.clear();
    this.wide.clear();
  }

  /** Ba đầu rắn nổ: giữa quạt và hai bên, đi theo người như luồng lửa. */
  private burst(): void {
    const { reach: far, spread, radius, damage, knockback } = SPELL_EVOLUTIONS.fireSnake.burst;
    const { spell: { reach, color, sound, shake }, aimX, aimZ, power, context: { player, combat, vfx, onPulse } } = this;
    const { x, z } = player.position;
    const angle = Math.atan2(aimZ, aimX);
    const turn = this.halfAngle * spread;
    const spots = [-turn, 0, turn].map((offset) => ({
      x: x + Math.cos(angle + offset) * reach * far,
      z: z + Math.sin(angle + offset) * reach * far,
    }));
    onPulse({ sound, shake });
    for (const spot of spots) {
      vfx.shockwave(spot.x, spot.z, radius, color);
      vfx.flashLight(spot.x, 1, spot.z, color, LIGHT);
      for (let i = 0; i < EMBERS; i++) {
        vfx.trail(spot.x + (Math.random() - 0.5) * radius, 0.3 + Math.random(), spot.z + (Math.random() - 0.5) * radius, color);
      }
    }
    for (const spot of spots) combat.blast({ x: spot.x, z: spot.z, radius, damage: damage * power, knockback }, color, this.id, 'special', aimX);
  }
}
