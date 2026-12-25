/**
 * @file Hai kiểu kỹ năng bắn ra: bay thẳng (`ProjectileBehavior`) và bay ra rồi quay về (`BoomerangBehavior`), và phần chung mà `HomingBehavior` kế thừa.
 * `SkillSystem` tạo, mỗi viên là một `Projectile`, sát thương đi qua `CombatSystem`. Số liệu ở skills.json.
 */
import type * as THREE from 'three';
import type {
  BoomerangLevel, BoomerangSkill, HomingLevel, ProjectileLevel, ProjectileSkill, SkillBase, SkillId, SkillSprite,
} from '../../../data/skills';
import { ObjectPool } from '../../core/ObjectPool';
import { Projectile, type Shot } from '../../entities/Projectile';
import type { CombatTarget } from '../CombatSystem';
import { FLY_HEIGHT, SkillBehavior, type SkillBehaviorContext } from './SkillBehavior';

/** Số viên tối đa đang bay của mỗi kỹ năng. */
export const MAX_FLYING = { projectile: 96, boomerang: 24, homing: 48 } as const;
const TRAIL_INTERVAL = 0.035;
/** Về tới gần người chơi chừng này thì biến mất. */
const CATCH_DISTANCE = 0.5;

interface FlyingSkill<L> extends SkillBase<L> {
  type: keyof typeof MAX_FLYING;
  sprite: SkillSprite;
  speed: number;
  range: number;
  spread: number;
}

/** Phần chung của mọi kỹ năng bắn ra thứ gì đó. */
export abstract class FlyingBehavior<L extends ProjectileLevel | BoomerangLevel | HomingLevel, S extends FlyingSkill<L>> extends SkillBehavior<L, S> {
  protected readonly pool: ObjectPool<Projectile>;
  /** Dùng lại cho mọi loạt bắn. */
  private readonly shot: Shot = { speed: 0, range: 0, radius: 0, knockback: 0, hits: 0 };

  constructor(id: SkillId, skill: S, context: SkillBehaviorContext) {
    super(id, skill, context);
    this.pool = new ObjectPool(MAX_FLYING[skill.type], () => new Projectile());
  }

  override reset(): void {
    super.reset();
    this.pool.releaseAll();
  }

  /** Bắn một loạt xoè hình quạt về phía mục tiêu. */
  protected fire(target: CombatTarget, { damage, count, cooldown, spread = this.skill.spread }: L & { spread?: number }, radius: number, hits: number): void {
    const { player, stats } = this.context;
    const { x, z } = player.position;
    const { shot } = this;
    shot.speed = this.skill.speed;
    shot.range = this.skill.range;
    shot.knockback = this.skill.knockback;
    shot.radius = radius;
    shot.hits = hits;
    const aim = Math.atan2(target.position.z - z, target.position.x - x);
    for (let i = 0; i < count; i++) {
      this.pool.acquire()?.launch(x, FLY_HEIGHT, z, aim + (i - (count - 1) / 2) * spread, damage * stats.damage, shot);
    }
    this.startCooldown(cooldown);
  }

  protected dropTrail(projectile: Projectile, dt: number, color: number): void {
    projectile.trailTime -= dt;
    if (projectile.trailTime > 0) return;
    projectile.trailTime = TRAIL_INTERVAL;
    this.context.vfx.trail(projectile.position.x, FLY_HEIGHT, projectile.position.z, color);
  }

  protected draw({ position, directionX, directionZ }: Projectile, scale: number, color: number): void {
    this.context.sprites.add(this.skill.sprite, position, directionX, directionZ, scale, color);
  }
}

/** Bắn thẳng vào mục tiêu gần nhất, biến mất khi hết sức xuyên hoặc hết tầm. */
export class ProjectileBehavior extends FlyingBehavior<ProjectileLevel, ProjectileSkill> {
  update(dt: number, level: number): void {
    const { player, combat } = this.context;
    const color = this.colorAt(level);
    const { active } = this.pool;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const projectile = active[i];
      projectile.advance(dt);
      combat.pierce(projectile, color, this.id, 'auto');
      if (projectile.hitsLeft <= 0 || projectile.distanceLeft <= 0) {
        this.pool.release(projectile);
        continue;
      }
      this.dropTrail(projectile, dt, color);
      this.draw(projectile, 1, color);
    }

    if (!this.isReady(dt, level)) return;
    // Không có mục tiêu trong tầm thì giữ kiếm sẵn sàng.
    const target = combat.findNearest(player.position.x, player.position.z, this.skill.range);
    if (!target) return;
    const stats = this.statsAt(level);
    this.fire(target, stats, this.skill.hitRadius, stats.pierce + 1);
  }
}

/** Bay ra rồi quay về người chơi, xuyên qua mọi thứ và trúng lại ở lượt về. */
export class BoomerangBehavior extends FlyingBehavior<BoomerangLevel, BoomerangSkill> {
  update(dt: number, level: number): void {
    const { player, combat } = this.context;
    const color = this.colorAt(level);
    const { active } = this.pool;
    for (let i = active.length - 1; i >= 0; i--) {
      const projectile = active[i];
      if (projectile.isReturning && steerHome(projectile, player.position)) {
        this.pool.release(projectile);
        continue;
      }
      projectile.advance(dt);
      combat.pierce(projectile, color, this.id, 'auto');
      if (!projectile.isReturning && projectile.distanceLeft <= 0) {
        projectile.isReturning = true;
        projectile.distanceLeft = Infinity;
        // Lượt về đánh lại được những con đã trúng lượt đi.
        projectile.struck.length = 0;
      }
      this.dropTrail(projectile, dt, color);
      this.draw(projectile, projectile.radius, color);
    }

    if (!this.isReady(dt, level)) return;
    const target = combat.findNearest(player.position.x, player.position.z, this.skill.range + 1);
    if (!target) return;
    const stats = this.statsAt(level);
    this.fire(target, stats, stats.radius, Infinity);
  }
}

/** Hướng về người chơi. Trả về true khi đã về tới nơi. */
function steerHome(projectile: Projectile, { x, z }: THREE.Vector3): boolean {
  const dx = x - projectile.position.x;
  const dz = z - projectile.position.z;
  const distance = Math.hypot(dx, dz);
  if (distance <= CATCH_DISTANCE) return true;
  projectile.directionX = dx / distance;
  projectile.directionZ = dz / distance;
  return false;
}
