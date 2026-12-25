/**
 * @file Kiểu kỹ năng hồn phách: tự lượn đuổi theo quái, mỗi hồn ưu tiên một con khác nhau; dạng tối thượng trói quái lại rồi nổ.
 * `SkillSystem` tạo, hồn là một `Projectile` vẽ bằng `SkillSprites`, phần trói vẽ ở `SoulArt`, sát thương đi qua `CombatSystem`. Số liệu ở skills.json.
 */
import * as THREE from 'three';
import type { HomingLevel, HomingSkill, SkillId } from '../../../data/skills';
import { ObjectPool, type Poolable } from '../../core/ObjectPool';
import { Enemy } from '../../entities/Enemy';
import type { Projectile } from '../../entities/Projectile';
import type { Blast, CombatTarget } from '../CombatSystem';
import { FlyingBehavior } from './FlyingBehaviors';
import { FLY_HEIGHT, type SkillBehaviorContext } from './SkillBehavior';
import { SoulArt } from './SoulArt';

/** Cứ chừng này giây hồn lại nhìn xem con nào gần nhất. */
const LOOK_INTERVAL = 0.15;
/** Con đã có hồn khác đuổi thì bị coi là xa thêm chừng này. */
const CLAIMED_PENALTY = 4;
const MAX_BINDS = 32;
/** Hồn xoay quanh con đang bị trói. */
const BIND_SPIN = 9;
const BIND_SOULS = 3;

/** Một con đang bị trói, sắp nổ. */
class Bind implements Poolable {
  poolIndex = -1;
  target: CombatTarget | null = null;
  /** `Enemy.life` lúc bị trói, để biết đó còn là con cũ hay đã được pool dùng lại. */
  life = 0;
  time = 0;
  duration = 1;
  damage = 0;
  radius = 0;
  color = 0;
  /** Chỗ của con bị trói. Nó chết trước thì hồn nổ ở chỗ này. */
  readonly position = new THREE.Vector3();
}

export class HomingBehavior extends FlyingBehavior<HomingLevel, HomingSkill> {
  override readonly object;
  private readonly art = new SoulArt(MAX_BINDS, BIND_SOULS);
  private readonly binds = new ObjectPool(MAX_BINDS, () => new Bind());
  private readonly near: CombatTarget[] = [];
  /** Con mà từng hồn đang đuổi theo. Khoá là các `Projectile` của pool nên số khoá không tăng mãi. */
  private readonly chasing = new Map<Projectile, CombatTarget | null>();
  private readonly explosion: Blast = { x: 0, z: 0, radius: 0, damage: 0, knockback: 0 };
  private readonly soulPosition = new THREE.Vector3();
  private lookTime = 0;
  private clock = 0;

  constructor(id: SkillId, skill: HomingSkill, context: SkillBehaviorContext) {
    super(id, skill, context);
    this.object = this.art.object;
  }

  override reset(): void {
    super.reset();
    this.binds.releaseAll();
    this.chasing.clear();
    this.art.clear();
  }

  update(dt: number, level: number, camera: THREE.Camera): void {
    this.clock += dt;
    this.lookTime -= dt;
    const isLooking = this.lookTime <= 0;
    if (isLooking) this.lookTime = LOOK_INTERVAL;
    const color = this.colorAt(level);
    const stats = level > 0 ? this.statsAt(level) : null;
    const { active } = this.pool;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const soul = active[i];
      if (isLooking) this.chasing.set(soul, this.pickTarget(soul));
      this.steer(soul, dt);
      soul.advance(dt);
      if (stats?.bind) this.tryBind(soul, stats, color);
      else this.context.combat.pierce(soul, color, this.id, 'auto');
      if (soul.hitsLeft <= 0 || soul.distanceLeft <= 0) {
        this.chasing.delete(soul);
        this.pool.release(soul);
        continue;
      }
      this.dropTrail(soul, dt, color);
      this.draw(soul, 1, color);
    }
    this.art.begin(dt, camera);
    this.updateBinds(dt);
    this.art.end();

    if (!stats || !this.isReady(dt, level)) return;
    const { player, combat } = this.context;
    const target = combat.findNearest(player.position.x, player.position.z, this.skill.lookRange);
    if (!target) return;
    this.fire(target, stats, this.skill.hitRadius, stats.pierce + 1);
    this.lookTime = 0;
  }

  /** Con gần hồn nhất mà hồn chưa trúng, ưu tiên con chưa có hồn nào khác đuổi. */
  private pickTarget(soul: Projectile): CombatTarget | null {
    const { x, z } = soul.position;
    const found = this.context.combat.findTargets(x, z, this.skill.lookRange, this.near);
    let best: CombatTarget | null = null;
    let bestDistance = Infinity;
    for (let i = 0; i < found; i++) {
      const candidate = this.near[i];
      const distance = Math.hypot(candidate.position.x - x, candidate.position.z - z);
      if (distance >= bestDistance || soul.struck.includes(candidate)) continue;
      const score = distance + (this.isClaimed(candidate, soul) ? CLAIMED_PENALTY : 0);
      if (score >= bestDistance) continue;
      bestDistance = score;
      best = candidate;
    }
    return best;
  }

  private isClaimed(target: CombatTarget, except: Projectile): boolean {
    for (const soul of this.pool.active) if (soul !== except && this.chasing.get(soul) === target) return true;
    return this.isBound(target);
  }

  private isBound(target: CombatTarget): boolean {
    for (const bind of this.binds.active) if (bind.target === target) return true;
    return false;
  }

  /** Lượn dần về phía con đang đuổi, không quay ngoắt. */
  private steer(soul: Projectile, dt: number): void {
    const target = this.chasing.get(soul);
    if (!target) return;
    const wanted = Math.atan2(target.position.z - soul.position.z, target.position.x - soul.position.x);
    const angle = Math.atan2(soul.directionZ, soul.directionX);
    const turn = Math.atan2(Math.sin(wanted - angle), Math.cos(wanted - angle));
    const limit = this.skill.turnRate * dt;
    const next = angle + Math.min(limit, Math.max(-limit, turn));
    soul.directionX = Math.cos(next);
    soul.directionZ = Math.sin(next);
  }

  /** Hồn chạm vào con nào thì trói con đó. Boss và tinh anh không đứng khựng, nhưng vẫn bị nổ. */
  private tryBind(soul: Projectile, { bind = 0, burst = 0 }: HomingLevel, color: number): void {
    const found = this.context.combat.findTargets(soul.position.x, soul.position.z, soul.radius, this.near);
    let target: CombatTarget | null = null;
    // Mỗi con chỉ bị trói một lần một lúc, hồn dư lượn tiếp tìm con khác.
    for (let i = 0; i < found && !target; i++) if (!this.isBound(this.near[i])) target = this.near[i];
    const entry = target && this.binds.acquire();
    if (!target || !entry) return;
    soul.hitsLeft = 0;
    entry.target = target;
    entry.time = entry.duration = bind;
    entry.damage = soul.damage;
    entry.radius = burst;
    entry.color = color;
    entry.position.copy(target.position);
    if (!(target instanceof Enemy)) return;
    entry.life = target.life;
    const { rank } = target.definition;
    if (rank !== 'boss' && rank !== 'champion') target.stun(bind);
  }

  private updateBinds(dt: number): void {
    const { combat, vfx, sprites } = this.context;
    const { active } = this.binds;
    for (let i = active.length - 1; i >= 0; i--) {
      const entry = active[i];
      const { target, position, color, radius } = entry;
      if (target && !(target instanceof Enemy && (target.life !== entry.life || !target.isAlive))) position.copy(target.position);
      else entry.target = null;
      entry.time -= dt;
      if (entry.time <= 0) {
        const { explosion } = this;
        explosion.x = position.x;
        explosion.z = position.z;
        explosion.radius = radius;
        explosion.damage = entry.damage;
        explosion.knockback = this.skill.knockback;
        // Trả chỗ trước khi nổ, vì vụ nổ có thể làm quái chết ngay lúc này.
        entry.target = null;
        this.binds.release(entry);
        combat.blast(explosion, color, this.id, 'auto');
        vfx.shockwave(explosion.x, explosion.z, radius, color);
        this.art.burst(explosion.x, explosion.z, radius, color);
        vfx.sparkBurst(explosion.x, 0.8, explosion.z, 0, 8, color);
        continue;
      }
      this.art.addBind(position.x, position.z, 1 - entry.time / entry.duration, color);
      // Các hồn siết dần vào con bị trói.
      const reach = 0.45 + (target?.radius ?? 0.4) * (0.6 + entry.time);
      for (let k = 0; k < BIND_SOULS; k++) {
        const angle = this.clock * BIND_SPIN + (k / BIND_SOULS) * Math.PI * 2;
        const x = Math.cos(angle);
        const z = Math.sin(angle);
        sprites.add(this.skill.sprite, this.soulPosition.set(position.x + x * reach, FLY_HEIGHT * 1.3, position.z + z * reach), -z, x, 0.7, color);
        this.art.addChain(position.x, position.z, this.soulPosition, color);
      }
    }
  }
}

/** Số tấm hình nhiều nhất cho các con đang bị trói. */
export const BIND_SPRITES = MAX_BINDS * BIND_SOULS;
