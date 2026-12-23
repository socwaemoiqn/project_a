import * as THREE from 'three';
import type { BossId } from '../../data/enemies';
import { BOSS_FLOW } from '../../data/stages';
import type { CharacterController } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { DifficultySystem } from './DifficultySystem';

export interface BossContext {
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  arena: ArenaBuilder;
  difficulty: DifficultySystem;
  /** Bắt đầu cảnh báo, còn `BOSS_FLOW.warning` giây nữa boss mới xuất hiện. */
  onWarning(id: BossId): void;
  /** Boss vừa vào sân và đang rơi xuống. */
  onAppear(id: BossId, boss: Enemy): void;
  /** Boss vừa chạm đất và bắt đầu đánh. */
  onLand(boss: Enemy): void;
}

/**
 * Vòng đời của boss: cảnh báo, giáng lâm, giao chiến. Boss là một `Enemy` trong pool chung, nên trúng đòn, ra đòn và vẽ
 * như mọi con khác. Gọi `update` sau `SpawnSystem.update`.
 */
export class BossSystem {
  private id: BossId | null = null;
  private warningTime = 0;
  private boss: Enemy | null = null;
  private isLanded = false;
  private readonly point = new THREE.Vector3();

  constructor(private readonly context: BossContext) {}

  /** Con boss đang sống trên sân, hoặc null. */
  get current(): Enemy | null {
    return this.boss;
  }

  /** Bắt đầu cảnh báo. Gọi lại khi đã có boss thì không có tác dụng. */
  summon(id: BossId): void {
    if (this.id) return;
    this.id = id;
    this.warningTime = BOSS_FLOW.warning;
    this.context.onWarning(id);
  }

  /** Quên boss hiện tại. Việc làm nó tan biến thuộc về bên gọi. */
  reset(): void {
    this.id = this.boss = null;
    this.isLanded = false;
  }

  update(dt: number): void {
    if (!this.id) return;
    if (this.boss) {
      if (this.isLanded || this.boss.isDropping) return;
      this.isLanded = true;
      this.context.onLand(this.boss);
      return;
    }
    this.warningTime -= dt;
    if (this.warningTime <= 0) this.spawn(this.id);
  }

  private spawn(id: BossId): void {
    const { enemies } = this.context;
    const boss = enemies.acquire();
    if (!boss) {
      // Sân đã kín: dọn một con cho boss có chỗ, rồi thử lại khi nó tan biến xong.
      if (enemies.active.every((enemy) => enemy.isAlive)) enemies.active[0]?.vanish();
      return;
    }
    this.place(boss, id);
    boss.dropIn();
    this.boss = boss;
    this.context.onAppear(id, boss);
  }

  private place(boss: Enemy, id: BossId): void {
    const { player, arena, difficulty } = this.context;
    const { x, z } = player.position;
    // Rơi về phía giữa sân, để không bị ép vào tường. Người chơi đang ở ngay giữa thì rơi phía trên màn hình.
    const length = Math.hypot(x, z);
    const directionX = length > 1 ? -x / length : 0;
    const directionZ = length > 1 ? -z / length : -1;
    const { arriveDistance } = BOSS_FLOW;
    this.point.set(x + directionX * arriveDistance, 0, z + directionZ * arriveDistance);
    boss.spawn(id, this.point.x, this.point.z, difficulty.scaleFor('boss'));
    arena.resolveCircle(boss.position, boss.radius);
  }
}
