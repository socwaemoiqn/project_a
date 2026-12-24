/**
 * @file Hiệu ứng lửa bốc quanh quái và boss đang ở giai đoạn nổi giận.
 * Đọc `Enemy.currentPhase` (số liệu ở `phases` trong enemies.json) và vẽ bằng `VFXManager`.
 */
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import type { VFXManager } from '../sandbox/VFXManager';
import type { FrameContext, GameSystem } from './GameSystem';

/** Lửa bốc từ độ cao `from`, trải lên thêm `heightPerRadius` lần bán kính của con quái. */
const FLAME = { from: 0.4, heightPerRadius: 8 / 3 } as const;

/** Lửa bốc quanh những con đang ở giai đoạn nổi giận, dày hay thưa theo `EnemyPhase.embers`. Chỉ là hình ảnh. */
export class EnemyAuraSystem implements GameSystem {
  constructor(private readonly enemies: ObjectPool<Enemy>, private readonly vfx: VFXManager) {}

  /** Nhịp bốc lửa nằm trên từng con quái và được `Enemy.spawn` đặt lại. */
  reset(): void {}

  update(dt: number, { isRunning }: FrameContext): void {
    if (!isRunning) return;
    for (const enemy of this.enemies.active) {
      const embers = enemy.currentPhase?.embers;
      if (!embers || !enemy.isAlive) continue;
      enemy.emberTime -= dt;
      if (enemy.emberTime > 0) continue;
      enemy.emberTime = 1 / embers;
      const { position, radius, definition } = enemy;
      const x = position.x + (Math.random() - 0.5) * 2 * radius;
      this.vfx.trail(x, FLAME.from + Math.random() * (FLAME.heightPerRadius * radius), position.z + 0.2, definition.color);
    }
  }
}
