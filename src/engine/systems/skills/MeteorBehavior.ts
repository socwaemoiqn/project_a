/**
 * @file Kiểu kỹ năng cầu lửa: rơi vào chỗ quái đông nhất, nổ rồi để lại vùng cháy; dạng tối thượng là cả trận mưa lửa.
 * `SkillSystem` tạo, hình vẽ ở `FireArt`, sát thương đi qua `CombatSystem.blast`. Số liệu ở skills.json.
 */
import type * as THREE from 'three';
import type { MeteorLevel, MeteorSkill, SkillId } from '../../../data/skills';
import { ObjectPool, type Poolable } from '../../core/ObjectPool';
import type { Blast, CombatTarget } from '../CombatSystem';
import { FireArt } from './FireArt';
import { SkillBehavior, type SkillBehaviorContext } from './SkillBehavior';

/** Số cầu lửa và vùng cháy tối đa cùng lúc của mỗi kỹ năng. */
const MAX_METEORS = 40;
/** Chỉ so chừng này chỗ để tìm nơi đông nhất. */
const MAX_CANDIDATES = 14;
/** Quái đi về phía nhân vật trong lúc cầu lửa rơi, nên nhắm lệch về phía nhân vật chừng này. */
const LEAD = 0.8;
/** Hai cầu lửa cùng lượt rơi cách nhau ít nhất chừng này lần bán kính, nếu còn chỗ khác để chọn. */
const SPACING = 1.1;
/** Hết chỗ khác thì rơi quanh chỗ cũ, cách chừng này lần bán kính, để cả lượt không dồn hết vào một con. */
const SCATTER = 1.5;

/** Một cầu lửa, từ lúc chờ rơi tới khi vùng cháy tắt. */
class Meteor implements Poolable {
  poolIndex = -1;
  x = 0;
  z = 0;
  /** Số giây kể từ lúc bắt đầu rơi. Âm là còn chờ tới lượt. */
  age = 0;
  hasLanded = false;
  /** Số giây tới lần đốt kế tiếp. */
  tick = 0;
  damage = 0;
  burn = 0;
  radius = 0;
  color = 0;
}

export class MeteorBehavior extends SkillBehavior<MeteorLevel, MeteorSkill> {
  override readonly object;
  private readonly art = new FireArt(MAX_METEORS);
  private readonly meteors = new ObjectPool(MAX_METEORS, () => new Meteor());
  private readonly near: CombatTarget[] = [];
  private readonly around: CombatTarget[] = [];
  /** Các cầu lửa đã chọn chỗ trong lượt này. */
  private readonly volley: Meteor[] = [];
  private readonly explosion: Blast = { x: 0, z: 0, radius: 0, damage: 0, knockback: 0, noAffliction: false };

  constructor(id: SkillId, skill: MeteorSkill, context: SkillBehaviorContext) {
    super(id, skill, context);
    this.object = this.art.object;
  }

  override reset(): void {
    super.reset();
    this.meteors.releaseAll();
    this.art.clear();
  }

  update(dt: number, level: number, camera: THREE.Camera): void {
    this.art.begin(dt, camera);
    const { active } = this.meteors;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) if (this.advance(active[i], dt)) this.meteors.release(active[i]);
    if (this.isReady(dt, level)) this.fire(level);
    this.art.end();
  }

  private fire(level: number): void {
    const { player, combat, stats } = this.context;
    const { x, z } = player.position;
    const found = combat.findTargets(x, z, this.skill.range, this.near);
    if (found === 0) return;
    const { damage, cooldown, count, radius, burn } = this.statsAt(level);
    this.volley.length = 0;
    for (let i = 0; i < count; i++) {
      const spot = this.pickSpot(found, radius);
      const meteor = this.meteors.acquire();
      if (!meteor) break;
      const dx = x - spot.position.x;
      const dz = z - spot.position.z;
      const lead = LEAD / Math.max(LEAD * 2, Math.hypot(dx, dz));
      const scatter = this.volley.some((other) => Math.hypot(other.x - spot.position.x, other.z - spot.position.z) < radius * SPACING) ? radius * SCATTER : 0;
      meteor.x = spot.position.x + dx * lead + Math.cos(i * 2.4) * scatter;
      meteor.z = spot.position.z + dz * lead + Math.sin(i * 2.4) * scatter;
      meteor.age = -i * this.skill.stagger;
      meteor.hasLanded = false;
      meteor.damage = damage * stats.damage;
      meteor.burn = burn * stats.damage;
      meteor.radius = radius;
      meteor.color = this.colorAt(level);
      this.volley.push(meteor);
    }
    this.startCooldown(cooldown, true);
  }

  /** Con đứng ở chỗ đông nhất trong `near`, ưu tiên chỗ chưa có cầu lửa nào của lượt này nhắm tới. */
  private pickSpot(found: number, radius: number): CombatTarget {
    const step = Math.max(1, Math.floor(found / MAX_CANDIDATES));
    let best = this.near[0];
    let bestScore = -Infinity;
    for (let i = this.volley.length % step; i < found; i += step) {
      const candidate = this.near[i];
      const { x, z } = candidate.position;
      let score = this.context.combat.findTargets(x, z, radius, this.around);
      for (const { x: takenX, z: takenZ } of this.volley) if (Math.hypot(takenX - x, takenZ - z) < radius * SPACING) score -= 1000;
      if (score <= bestScore) continue;
      bestScore = score;
      best = candidate;
    }
    return best;
  }

  /** Trả về true khi vùng cháy đã tắt. */
  private advance(meteor: Meteor, dt: number): boolean {
    const { fallTime, burnTime, burnInterval, knockback } = this.skill;
    meteor.age += dt;
    if (meteor.age < 0) return false;
    if (meteor.age < fallTime) {
      this.art.addBall(meteor.x, meteor.z, meteor.age / fallTime, meteor.radius, meteor.color);
      return false;
    }
    if (!meteor.hasLanded) {
      meteor.hasLanded = true;
      meteor.tick = burnInterval;
      this.hurtAround(meteor, meteor.damage, knockback);
      this.context.vfx.shockwave(meteor.x, meteor.z, meteor.radius, meteor.color);
      this.context.vfx.sparkBurst(meteor.x, 0.5, meteor.z, 0, 8, meteor.color);
      this.announce();
    }
    const burnt = (meteor.age - fallTime) / burnTime;
    if (burnt >= 1) return true;
    meteor.tick -= dt;
    if (meteor.tick <= 0) {
      meteor.tick += burnInterval;
      // Chỉ cú nổ làm quái bén lửa. Vùng cháy đã đốt theo nhịp rồi, không tính hai lần.
      this.hurtAround(meteor, meteor.burn, 0, true);
    }
    this.art.addFire(meteor.x, meteor.z, meteor.radius, burnt, meteor.age - fallTime, meteor.color);
    return false;
  }

  private hurtAround({ x, z, radius, color }: Meteor, damage: number, knockback: number, noAffliction = false): void {
    const { explosion } = this;
    explosion.x = x;
    explosion.z = z;
    explosion.radius = radius;
    explosion.damage = damage;
    explosion.knockback = knockback;
    explosion.noAffliction = noAffliction;
    this.context.combat.blast(explosion, color, this.id, 'auto');
  }
}
