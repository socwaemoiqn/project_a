/**
 * @file Kiểu chiêu gom quái (Cửu U Trấn Hồn): các huyết ấn quanh chỗ ngắm sáng lần lượt, mỗi ấn kéo quái vào giữa một nhịp, rồi trận khép lại và nổ.
 * Thu Hồn: con nào chết trong vùng trước lúc nổ thì hồn bay vào tâm và cú nổ mạnh thêm.
 * `SpellSystem` tạo và chạy, sát thương đi qua `CombatSystem.blast`, kéo bằng `Enemy.pull` (hạng nào bị kéo ở `PULL_RANKS` trong afflictions.ts), hình ở `SoulArrayArt` (ảnh chưa tải xong thì `SoulSealArt`), cú nổ vẽ sẵn ở `VFXManager.soulBlast`.
 */
import type { GatherSpell, SpellId } from '../../../data/spells';
import { Enemy } from '../../entities/Enemy';
import type { CombatTarget } from '../CombatSystem';
import { PointBehavior } from './PointBehavior';
import { SoulArrayArt } from './SoulArrayArt';
import { SoulSealArt } from './SoulSealArt';
import type { SpellContext } from './SpellBehavior';

/** Hình còn lại sau cú nổ. */
const AFTERGLOW = 0.75;
const LIGHT = { seal: 3, blast: 16 } as const;
const BLAST_SPARKS = 30;
/** Trời tối dần tới mức này khi trận khép, tối hẳn lúc nổ, rồi sáng lại trong chừng này giây. */
const DUSK = { closing: 0.45, fade: 0.55 } as const;

export class GatherBehavior extends PointBehavior<GatherSpell> {
  /** Hình vẽ bằng shader, dùng khi ảnh chưa tải xong. */
  private readonly art: SoulSealArt;
  private readonly array: SoulArrayArt;
  /** Lần tung này dùng hình vẽ sẵn. Chốt lúc tung, để không đổi hình giữa chừng. */
  private isPainted = false;
  /** Số hồn đã thu, và còn đang thu hay không. */
  private souls = 0;
  private isHarvesting = false;
  /** Số giây từ lúc nổ. Âm là chưa nổ. */
  private sinceBlast = -1;
  private readonly caught: CombatTarget[] = [];
  /** Số giây tới cú nổ, tính từ ấn cuối. Infinity là chưa sáng đủ ấn, hoặc đã nổ. */
  private fuse = Infinity;

  constructor(id: SpellId, spell: GatherSpell, context: SpellContext) {
    super(id, spell, context, spell.blast.delay + AFTERGLOW);
    this.art = new SoulSealArt(spell.radius, spell.pulses, spell.blast.delay, spell.blast.radius);
    this.array = new SoulArrayArt(spell.radius, spell.pulses);
    this.group.add(this.art.object, this.array.object);
    context.events.on('enemy:killed', ({ position }) => this.harvest(position.x, position.z));
  }

  protected override showAim(): void {
    super.showAim();
    this.array.load();
  }

  protected override begin(): void {
    super.begin();
    this.array.load();
    this.isPainted = this.array.isReady;
    const { halfSize } = this.context.arena;
    if (this.isPainted) this.array.open(this.x, this.z, halfSize);
    else this.art.open(this.x, this.z, halfSize);
    this.isHarvesting = true;
  }

  protected pulse(index: number): void {
    const { x, z, caught, spell: { radius, damage, knockback, color, pull, pulses, interval, blast }, context: { combat, vfx } } = this;
    if (this.isPainted) this.array.light(index);
    else this.art.light(index);
    if (index === pulses - 1) this.fuse = blast.delay;
    vfx.flashLight(x, 1, z, color, LIGHT.seal);
    combat.blast({ x, z, radius, damage: damage * this.power, knockback }, color, this.id, 'auto');
    combat.findTargets(x, z, radius, caught);
    for (const target of caught) if (target instanceof Enemy) target.pull(x, z, pull, interval);
    caught.length = 0;
  }

  protected draw(dt: number): void {
    if (this.isPainted) this.array.update(dt);
    else this.art.update(dt);
    this.fuse -= dt;
    this.darken(dt);
    // Gây sát thương sau cùng: cú nổ có thể hạ boss, và lúc đó `reset` đã cất chiêu.
    if (this.fuse <= 0) this.explode();
  }

  protected clear(): void {
    this.fuse = Infinity;
    this.souls = 0;
    this.isHarvesting = false;
    this.sinceBlast = -1;
    this.context.sky.setDusk(0);
    this.art.clear();
    this.array.clear();
  }

  private harvest(x: number, z: number): void {
    const { radius, harvest } = this.spell;
    if (!this.isHarvesting || this.souls >= harvest.max) return;
    const dx = x - this.x;
    const dz = z - this.z;
    if (dx * dx + dz * dz > radius * radius) return;
    this.souls++;
    this.array.harvest(dx, dz);
  }

  private darken(dt: number): void {
    const { sky } = this.context;
    if (this.sinceBlast >= 0) {
      this.sinceBlast += dt;
      sky.setDusk(Math.max(0, 1 - this.sinceBlast / DUSK.fade));
    } else if (this.fuse !== Infinity) {
      sky.setDusk(DUSK.closing * Math.min(1, 1 - this.fuse / this.spell.blast.delay));
    }
  }

  private explode(): void {
    const { x, z, spell: { color, harvest, blast: { radius, damage, shake, sound } }, context: { combat, vfx, onPulse } } = this;
    this.fuse = Infinity;
    // Con chết vì chính cú nổ không tính.
    this.isHarvesting = false;
    this.sinceBlast = 0;
    const total = damage * this.power * (1 + this.souls * harvest.bonus);
    const isDrawn = vfx.soulBlast(x, z, radius);
    if (this.isPainted) this.array.explode();
    else this.art.explode(!isDrawn);
    onPulse({ sound, shake });
    vfx.shockwave(x, z, radius, color);
    if (!isDrawn) vfx.mistRing(x, z, radius * 0.5, 14);
    vfx.sparkBurst(x, 0.8, z + 0.3, 0, BLAST_SPARKS, color);
    vfx.flashLight(x, 1.8, z, color, LIGHT.blast);
    // Không hất văng, để đám quái vừa gom còn đứng đó cho chiêu kế.
    combat.blast({ x, z, radius, damage: total, knockback: 0 }, color, this.id, 'special');
  }
}
