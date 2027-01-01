/**
 * @file Vòng đời của boss: cảnh báo, giáng lâm, giao chiến.
 * Boss của trận trụ đủ giờ (`surviveSeconds`) thì ở đây đếm giờ, chuyển giai đoạn và báo `boss:survived`.
 * `SpawnSystem` gọi boss khi hết giờ của màn. Đòn đánh do `EnemyAttackSystem` lo, các giai đoạn do `Enemy` lo; thời gian ở `BOSS_FLOW` trong stages.ts. `DuelSystem` gọi `summon` kèm hệ số sức mạnh riêng.
 */
import * as THREE from 'three';
import type { BossId, EnemyDefinition } from '../../data/enemies';
import { BOSS_BARRIER, BOSS_FLOW, SURVIVAL } from '../../data/stages';
import type { CharacterController } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { RunEvents } from '../core/RunEvents';
import { makeRoom, type Enemy } from '../entities/Enemy';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { DifficultySystem, PowerScale } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface BossContext {
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  arena: ArenaBuilder;
  difficulty: DifficultySystem;
  events: RunEvents;
}

/**
 * Vòng đời của boss: cảnh báo, giáng lâm, giao chiến. Boss là một `Enemy` trong pool chung, nên trúng đòn, ra đòn và vẽ
 * như mọi con khác. Gọi `update` sau `SpawnSystem.update`.
 */
export class BossSystem implements GameSystem {
  private id: BossId | null = null;
  private warningTime = 0;
  private boss: Enemy | null = null;
  private isLanded = false;
  /** Giây phải trụ của trận này, 0 là boss hạ được. */
  private goal = 0;
  private survived = 0;
  private passedPhases = 0;
  /** Chỉ số cố định của con đang gọi, null là theo độ khó của màn. */
  private scale: Readonly<PowerScale> | null = null;
  /** Định nghĩa thay cho bản trong enemies.json, khi đòn của con đang gọi được ghép lúc vào trận. */
  private definition: EnemyDefinition | undefined;
  private readonly point = new THREE.Vector3();

  constructor(private readonly context: BossContext) {}

  /** Con boss đang sống trên sân, hoặc null. */
  get current(): Enemy | null {
    return this.boss;
  }

  /** Giây còn phải trụ, null nếu boss hạ được. */
  get timeLeft(): number | null {
    return this.boss && this.goal > 0 ? Math.max(0, this.goal - this.survived) : null;
  }

  /** Bắt đầu cảnh báo. Gọi lại khi đã có boss thì không có tác dụng. */
  summon(id: BossId, scale: Readonly<PowerScale> | null = null, definition?: EnemyDefinition): void {
    if (this.id) return;
    this.id = id;
    this.scale = scale;
    this.definition = definition;
    this.warningTime = BOSS_FLOW.warning;
    this.context.events.emit('boss:warned', id);
  }

  /** Quên boss hiện tại. Việc làm nó tan biến thuộc về bên gọi. */
  reset(): void {
    this.id = this.boss = null;
    this.isLanded = false;
    this.goal = this.survived = this.passedPhases = 0;
  }

  update(dt: number, { isRunning }: FrameContext): void {
    if (!this.id || !isRunning) return;
    if (this.boss) {
      if (this.isLanded) this.endure(this.boss, dt);
      else if (!this.boss.isDropping) {
        this.isLanded = true;
        this.context.events.emit('boss:landed', this.boss);
      }
      return;
    }
    this.warningTime -= dt;
    if (this.warningTime <= 0) this.spawn(this.id);
  }

  private endure(boss: Enemy, dt: number): void {
    if (this.goal <= 0 || this.survived >= this.goal) return;
    const before = this.goal - this.survived;
    this.survived += dt;
    const { events } = this.context;
    const at = SURVIVAL.phaseAt[this.passedPhases];
    if (at !== undefined && this.survived >= this.goal * at) {
      this.passedPhases++;
      if (boss.advancePhase()) events.emit('enemy:phase', boss);
    }
    const { endingSeconds } = SURVIVAL;
    if (before > endingSeconds && this.goal - this.survived <= endingSeconds) events.emit('boss:ending', boss);
    if (this.survived >= this.goal) events.emit('boss:survived', boss);
  }

  private spawn(id: BossId): void {
    const { enemies } = this.context;
    const boss = enemies.acquire();
    if (!boss) {
      makeRoom(enemies);
      return;
    }
    this.place(boss, id);
    // Trận Tâm ma gọi boss riêng, nên chỉ boss của màn mới tính giờ.
    this.goal = id === this.context.difficulty.boss ? this.context.difficulty.surviveSeconds ?? 0 : 0;
    if (this.goal > 0) boss.damageShare = SURVIVAL.damageShare;
    boss.dropIn();
    this.boss = boss;
    this.context.events.emit('boss:appeared', boss);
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
    boss.spawn(id, this.point.x, this.point.z, this.scale ?? difficulty.scaleFor('boss'), this.definition);
    arena.resolveCircle(boss.position, boss.radius);
    // Người chơi có thể đang đứng xa giữa sân, nhưng boss phải rơi trong chỗ rào trận pháp sắp dựng.
    const limit = BOSS_BARRIER.halfSize - boss.radius;
    boss.position.clampScalar(-limit, limit);
  }
}
