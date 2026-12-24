import * as THREE from 'three';
import type { EnemySpecial } from '../../data/enemies';
import type { CharacterController } from '../character/CharacterController';
import { ObjectPool } from '../core/ObjectPool';
import { Projectile, type Shot } from '../entities/Projectile';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface BulletContext {
  player: CharacterController;
  combat: CombatSystem;
  arena: ArenaBuilder;
  vfx: VFXManager;
}

const MAX_BULLETS = 96;
const FLY_HEIGHT = 0.8;
const TRAIL_INTERVAL = 0.07;
const COLOR = 0xff2d3f;
/** Hình to hơn vùng va chạm chừng này, để viên đạn sượt qua người không bị tính là trúng oan. */
const VISUAL_SCALE = 1.35;
/** Đạn phồng xẹp theo nhịp này, radian mỗi giây. */
const PULSE = 14;

/** Huyết đạn: lõi sáng, vỏ đỏ sẫm. */
const BULLET = [
  '...oooo...',
  '.oorrrroo.',
  '.orrllrro.',
  'orrlwwlrro',
  'orlwwwwlro',
  'orlwwwwlro',
  'orrlwwlrro',
  '.orrllrro.',
  '.oorrrroo.',
  '...oooo...',
];
const BULLET_COLORS = { o: '#4a0614', r: '#b00f2b', l: '#ff4a4a', w: '#ffd9b8' };

/**
 * Đạn của quái và boss. Lướt xuyên qua được, đỡ được, và bị cột đá chặn lại. Trúng đòn đi qua
 * `CombatSystem.hitPlayer` như mọi đòn khác của bầy.
 */
export class EnemyBulletSystem implements GameSystem {
  readonly mesh: THREE.Object3D;
  private readonly bullets = new ObjectPool(MAX_BULLETS, () => new Projectile());
  /** Tấm rộng 2, nên `scale` chính là bán kính. */
  private readonly batch = new SpriteBatch('enemyBullets', paintPixels(BULLET, BULLET_COLORS), 2, 2, MAX_BULLETS);
  private readonly probe = new THREE.Vector3();
  /** Dùng lại cho mọi loạt đạn. */
  private readonly shot: Shot = { speed: 0, range: 0, radius: 0, knockback: 0, hits: 1 };
  private clock = 0;

  constructor(private readonly context: BulletContext) {
    this.mesh = this.batch.mesh;
  }

  /**
   * Bắn một loạt toả đều quanh (x, z).
   * @param turn xoay cả loạt đi chừng này phần của khe giữa hai viên, 0..1
   */
  fireRing(x: number, z: number, shape: Extract<EnemySpecial, { kind: 'nova' }>, damage: number, startRadius: number, turn: number): void {
    const { shot } = this;
    shot.speed = shape.speed;
    shot.range = shape.range;
    shot.radius = shape.bulletRadius;
    shot.knockback = shape.knockback;
    const gap = (Math.PI * 2) / shape.count;
    for (let i = 0; i < shape.count; i++) {
      const angle = (i + turn) * gap;
      this.bullets.acquire()?.launch(
        x + Math.cos(angle) * startRadius, FLY_HEIGHT, z + Math.sin(angle) * startRadius,
        angle, damage, shot,
      );
    }
  }

  /** Cất hết đạn đang bay. */
  reset(): void {
    this.bullets.releaseAll();
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.clock += dt;
    const { vfx } = this.context;
    const { active } = this.bullets;
    const pulse = 1 + Math.sin(this.clock * PULSE) * 0.12;
    this.batch.begin();
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const bullet = active[i];
      const { position } = bullet;
      bullet.advance(dt);
      if (bullet.distanceLeft <= 0 || this.hitsArena(bullet) || this.hitsPlayer(bullet)) {
        vfx.sparkBurst(position.x, FLY_HEIGHT, position.z, 0, 4, COLOR);
        this.bullets.release(bullet);
        continue;
      }
      bullet.trailTime -= dt;
      if (bullet.trailTime <= 0) {
        bullet.trailTime = TRAIL_INTERVAL;
        vfx.trail(position.x, FLY_HEIGHT, position.z, COLOR);
      }
      this.batch.add(position, billboard, bullet.radius * VISUAL_SCALE * pulse, 0xffffff);
    }
    this.batch.end();
  }

  private hitsArena({ position, radius }: Projectile): boolean {
    const { arena } = this.context;
    if (!arena.isInside(position, 0)) return true;
    // Cột đẩy đạn ra nghĩa là đạn đã chạm cột.
    this.probe.copy(position);
    arena.resolvePillars(this.probe, radius * 0.5);
    return this.probe.x !== position.x || this.probe.z !== position.z;
  }

  /** Người chơi đang bất tử, ví dụ đang lướt, thì đạn bay xuyên qua. */
  private hitsPlayer(bullet: Projectile): boolean {
    const { player, combat } = this.context;
    const { position, radius } = bullet;
    const distance = Math.hypot(player.position.x - position.x, player.position.z - position.z);
    if (distance > radius + player.preset.radius) return false;
    return combat.hitPlayer(bullet) !== 'IGNORED';
  }
}
