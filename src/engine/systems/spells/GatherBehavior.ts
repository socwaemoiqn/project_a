/**
 * @file Kiểu chiêu gom quái (Cửu U Trấn Hồn): các huyết ấn quanh chỗ ngắm sáng lần lượt, mỗi ấn kéo quái vào giữa một nhịp, rồi trận khép lại và nổ.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, kéo bằng `Enemy.pull` (hạng nào bị kéo ở `PULL_RANKS` trong afflictions.ts), hình ở `SoulSealArt`, cú nổ vẽ sẵn ở `VFXManager.soulBlast`.
 */
import type { GatherSpell, SpellId } from '../../../data/spells';
import { Enemy } from '../../entities/Enemy';
import type { CombatTarget } from '../CombatSystem';
import { PointBehavior } from './PointBehavior';
import { SoulSealArt } from './SoulSealArt';
import type { SpellContext } from './SpellBehavior';

/** Hình còn lại sau cú nổ. */
const AFTERGLOW = 0.75;
const LIGHT = { seal: 3, blast: 16 } as const;
const BLAST_SPARKS = 30;

export class GatherBehavior extends PointBehavior<GatherSpell> {
  private readonly art: SoulSealArt;
  private readonly caught: CombatTarget[] = [];
  /** Số giây tới cú nổ, tính từ ấn cuối. Infinity là chưa sáng đủ ấn, hoặc đã nổ. */
  private fuse = Infinity;

  constructor(id: SpellId, spell: GatherSpell, context: SpellContext) {
    super(id, spell, context, spell.blast.delay + AFTERGLOW);
    this.art = new SoulSealArt(spell.radius, spell.pulses, spell.blast.delay, spell.blast.radius);
    this.group.add(this.art.object);
  }

  protected override begin(): void {
    super.begin();
    this.art.open(this.x, this.z, this.context.arena.halfSize);
  }

  protected pulse(index: number): void {
    const { x, z, caught, spell: { radius, damage, knockback, color, pull, pulses, interval, blast }, context: { combat, vfx } } = this;
    this.art.light(index);
    if (index === pulses - 1) this.fuse = blast.delay;
    vfx.flashLight(x, 1, z, color, LIGHT.seal);
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'auto');
    combat.findTargets(x, z, radius, caught);
    for (const target of caught) if (target instanceof Enemy) target.pull(x, z, pull, interval);
    caught.length = 0;
  }

  protected draw(dt: number): void {
    this.art.update(dt);
    this.fuse -= dt;
    // Gây sát thương sau cùng: cú nổ có thể hạ boss, và lúc đó `reset` đã cất chiêu.
    if (this.fuse <= 0) this.explode();
  }

  protected clear(): void {
    this.fuse = Infinity;
    this.art.clear();
  }

  private explode(): void {
    const { x, z, spell: { color, blast: { radius, damage, shake, sound } }, context: { combat, vfx, onPulse } } = this;
    this.fuse = Infinity;
    const isDrawn = vfx.soulBlast(x, z, radius);
    this.art.explode(!isDrawn);
    onPulse({ sound, shake });
    vfx.shockwave(x, z, radius, color);
    if (!isDrawn) vfx.mistRing(x, z, radius * 0.5, 14);
    vfx.sparkBurst(x, 0.8, z + 0.3, 0, BLAST_SPARKS, color);
    vfx.flashLight(x, 1.8, z, color, LIGHT.blast);
    // Không hất văng, để đám quái vừa gom còn đứng đó cho chiêu kế.
    combat.blast({ x, z, radius, damage: damage * this.power, knockback: 0 }, color, this.id, 'special');
  }
}
