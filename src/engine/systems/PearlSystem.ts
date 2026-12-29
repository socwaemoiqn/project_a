/**
 * @file Phần quay ngược thời gian của Thiên Nghịch Châu: ghi chỗ đứng gần đây của người chơi vào vòng đệm cố định, rồi đưa người chơi về đó,
 * đẩy lùi quái quanh đó, xoá đạn và diễn hiệu ứng. Khi nào được dùng và cái giá do `RunFlow` quyết. Số liệu ở src/data/pearl.ts.
 */
import { PEARL } from '../../data/pearl';
import type { CharacterController } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import type { VFXManager } from '../sandbox/VFXManager';
import type { EnemyBulletSystem } from './EnemyBulletSystem';
import type { VenomPools } from './VenomPools';
import type { FrameContext, GameSystem } from './GameSystem';

export interface PearlContext {
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  bullets: EnemyBulletSystem;
  pools: VenomPools;
  vfx: VFXManager;
}

/** Số mẫu lùi lại để được đúng `PEARL.rewind` giây. */
const BACK = Math.round(PEARL.rewind / PEARL.sampleEvery);
const SIZE = BACK + 1;

export class PearlSystem implements GameSystem {
  private readonly xs = new Float32Array(SIZE);
  private readonly zs = new Float32Array(SIZE);
  /** Ô sẽ ghi tiếp theo, và số mẫu đang có. */
  private head = 0;
  private count = 0;
  private wait = 0;

  constructor(private readonly context: PearlContext) {}

  update(dt: number, { canFight }: FrameContext): void {
    if (!canFight) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait += PEARL.sampleEvery;
    const { x, z } = this.context.player.position;
    this.xs[this.head] = x;
    this.zs[this.head] = z;
    this.head = (this.head + 1) % SIZE;
    this.count = Math.min(SIZE, this.count + 1);
  }

  /** Đưa người chơi về chỗ cũ và cho sống lại. Quái và boss không tua ngược. */
  rewind(): void {
    const { player, enemies, bullets, pools, vfx } = this.context;
    const { color, pushRadius, push } = PEARL;
    const from = { x: player.position.x, z: player.position.z };
    const back = Math.min(BACK, this.count - 1);
    // Vệt linh quang lần ngược theo đường đã đi.
    for (let step = 0; step <= back; step++) {
      const index = (this.head - 1 - step + SIZE * 2) % SIZE;
      for (let i = 0; i < 3; i++) vfx.trail(this.xs[index], 0.4 + i * 0.5, this.zs[index], color);
    }
    const oldest = (this.head - 1 - back + SIZE * 2) % SIZE;
    player.revive(back < 0 ? from.x : this.xs[oldest], back < 0 ? from.z : this.zs[oldest], PEARL.hpRatio, PEARL.guard);
    const { x, z } = player.position;
    bullets.reset();
    pools.reset();
    for (const enemy of enemies.active) {
      if (Math.hypot(enemy.position.x - x, enemy.position.z - z) <= pushRadius) enemy.repel(x, z, push);
    }
    vfx.shockwave(from.x, from.z, 2, color);
    vfx.lotusPulse(x, z, pushRadius * 0.6, color);
    vfx.shockwave(x, z, pushRadius, color);
    vfx.flashLight(x, 1.5, z, color, 30);
    this.clearTrail();
  }

  reset(): void {
    this.clearTrail();
  }

  private clearTrail(): void {
    this.head = this.count = this.wait = 0;
  }
}
