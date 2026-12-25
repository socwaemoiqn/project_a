/**
 * @file Kiểu kỹ năng đặt ấn: rải ấn cấm chế quanh nhân vật, quái giẫm vào thì nổ; dạng tối thượng nối các ấn để nổ dây chuyền.
 * Ấn luôn nằm trong phần sân đi lại được (`ArenaBuilder.halfSize`), kể cả lúc rào của boss thu hẹp sân.
 * `SkillSystem` tạo, hình vẽ ở `SealArt`, sát thương đi qua `CombatSystem.blast`. Số liệu ở skills.json.
 */
import type * as THREE from 'three';
import type { SealLevel, SealSkill, SkillId } from '../../../data/skills';
import { ObjectPool, type Poolable } from '../../core/ObjectPool';
import type { Blast, CombatTarget } from '../CombatSystem';
import { SealArt } from './SealArt';
import { SkillBehavior, type SkillBehaviorContext } from './SkillBehavior';

/** Quái vào sâu chừng này lần bán kính nổ thì ấn mới nổ, để vụ nổ trúng thêm con xung quanh. */
const TRIGGER = 0.5;
/** Góc giữa hai ấn đặt liền nhau. Góc vàng thì các ấn trải đều quanh người. */
const GOLDEN_ANGLE = 2.39996;

/** Toạ độ vượt mép sân thì dội ngược vào trong, để các ấn không dồn thành hàng ở mép. */
const bounceInside = (value: number, limit: number): number => {
  const excess = Math.abs(value) - limit;
  return excess > 0 ? Math.sign(value) * (limit - excess) : value;
};

/** Một ấn đang nằm trên sàn. */
class Seal implements Poolable {
  poolIndex = -1;
  x = 0;
  z = 0;
  age = 0;
  damage = 0;
  radius = 0;
  /** Nổ thì kích các ấn cách tối đa chừng này. 0 là không nối. */
  link = 0;
  color = 0;
  /** Số giây tới lúc nổ vì ấn bên cạnh đã nổ. Infinity là chưa bị kích. */
  fuse = Infinity;
}

export class SealBehavior extends SkillBehavior<SealLevel, SealSkill> {
  override readonly object;
  private readonly art: SealArt;
  private readonly seals: ObjectPool<Seal>;
  private readonly near: CombatTarget[] = [];
  private readonly explosion: Blast = { x: 0, z: 0, radius: 0, damage: 0, knockback: 0 };
  /** Số ấn đã đặt trong ván, quyết định hướng và khoảng cách của ấn kế. */
  private placed = 0;

  constructor(id: SkillId, skill: SealSkill, context: SkillBehaviorContext) {
    super(id, skill, context);
    this.seals = new ObjectPool(skill.limit, () => new Seal());
    this.art = new SealArt(skill.limit);
    this.object = this.art.object;
  }

  override reset(): void {
    super.reset();
    this.seals.releaseAll();
    this.placed = 0;
    this.art.clear();
  }

  update(dt: number, level: number, camera: THREE.Camera): void {
    this.art.begin(dt, camera);
    const { active } = this.seals;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) if (this.advance(active[i], dt)) this.seals.release(active[i]);
    this.draw();
    // Đủ số ấn trên sân thì giữ sẵn, có ấn nổ là đặt bù ngay.
    if (this.isReady(dt, level) && active.length < this.skill.limit) this.place(level);
    this.art.end();
  }

  private place(level: number): void {
    const { player, stats, arena } = this.context;
    const { minDistance, maxDistance } = this.skill;
    const { damage, cooldown, count, radius, link = 0 } = this.statsAt(level);
    const limit = arena.halfSize - radius * TRIGGER;
    for (let i = 0; i < count; i++) {
      const seal = this.seals.acquire();
      if (!seal) break;
      const angle = this.placed * GOLDEN_ANGLE;
      const distance = minDistance + (maxDistance - minDistance) * ((this.placed * 0.618) % 1);
      this.placed++;
      seal.x = bounceInside(player.position.x + Math.cos(angle) * distance, limit);
      seal.z = bounceInside(player.position.z + Math.sin(angle) * distance, limit);
      seal.age = 0;
      seal.damage = damage * stats.damage;
      seal.radius = radius;
      seal.link = link;
      seal.color = this.colorAt(level);
      seal.fuse = Infinity;
    }
    this.startCooldown(cooldown, true);
  }

  /** Trả về true khi ấn đã nổ, hết hạn, hoặc nằm ngoài rào vừa khép lại. */
  private advance(seal: Seal, dt: number): boolean {
    seal.age += dt;
    seal.fuse -= dt;
    if (seal.age >= this.skill.life || Math.max(Math.abs(seal.x), Math.abs(seal.z)) > this.context.arena.halfSize) return true;
    const isTripped = seal.age >= this.skill.armTime
      && this.context.combat.findTargets(seal.x, seal.z, seal.radius * TRIGGER, this.near) > 0;
    if (!isTripped && seal.fuse > 0) return false;
    this.explode(seal);
    return true;
  }

  private explode(seal: Seal): void {
    const { x, z, radius, damage, color, link } = seal;
    const { combat, vfx } = this.context;
    const { explosion } = this;
    explosion.x = x;
    explosion.z = z;
    explosion.radius = radius;
    explosion.damage = damage;
    explosion.knockback = this.skill.knockback;
    combat.blast(explosion, color, this.id, 'auto');
    vfx.shockwave(x, z, radius, color);
    vfx.sparkBurst(x, 0.6, z, 0, 8, color);
    this.art.burst(x, z, radius, color);
    this.announce();
    if (link === 0) return;
    for (const other of this.seals.active) {
      if (other === seal || other.fuse !== Infinity || Math.hypot(other.x - x, other.z - z) > link) continue;
      other.fuse = this.skill.chainDelay;
    }
  }

  private draw(): void {
    const { active } = this.seals;
    const { armTime, life } = this.skill;
    for (let i = 0; i < active.length; i++) {
      const seal = active[i];
      this.art.addSeal(seal.x, seal.z, seal.radius, seal.color, Math.min(1, seal.age / armTime), Math.min(1, life - seal.age), seal.fuse !== Infinity);
      for (let j = i + 1; j < active.length; j++) {
        const other = active[j];
        if (Math.hypot(other.x - seal.x, other.z - seal.z) <= Math.min(seal.link, other.link)) this.art.addLink(seal.x, seal.z, other.x, other.z, seal.color);
      }
    }
  }
}
