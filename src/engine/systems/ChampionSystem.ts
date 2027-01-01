/**
 * @file Thả tinh anh theo lịch của màn, ngoài tầm nhìn như mọi con quái khác.
 * Trận ngắn thì hết giờ còn thả thêm tinh anh cuối (`finale`), làm nó mạnh thêm bằng `Enemy.makeFinale`.
 * Lịch ở `champions` trong stages.ts, số liệu ở champions.json. Đánh, trúng đòn và chết đi qua các hệ thống chung; rương thuộc về `ChestSystem`.
 */
import * as THREE from 'three';
import { CHAMPION_IDS, type ChampionId } from '../../data/champions';
import type { ObjectPool } from '../core/ObjectPool';
import type { RunEvents } from '../core/RunEvents';
import { makeRoom, type Enemy } from '../entities/Enemy';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { SpawnSystem } from './SpawnSystem';

export interface ChampionContext {
  enemies: ObjectPool<Enemy>;
  difficulty: DifficultySystem;
  spawner: SpawnSystem;
  events: RunEvents;
}

/** Gọi `update` sau `SpawnSystem.update`. */
export class ChampionSystem implements GameSystem {
  /** Mục kế tiếp trong lịch của màn. */
  private next = 0;
  /** Các con đã tới lượt mà chưa có chỗ trên sân. */
  private readonly waiting: ChampionId[] = [];
  private summoned = 0;
  /** Tinh anh cuối đang chờ chỗ trên sân. */
  private finale: ChampionId | null = null;
  private readonly point = new THREE.Vector3();

  constructor(private readonly context: ChampionContext) {
    // Hết giờ (hoặc boss ra sớm bằng nút Debug) thì bỏ những con chưa tới lượt, và trận ngắn thì tới lượt tinh anh cuối.
    context.events.on('boss:due', () => {
      this.next = Infinity;
      this.finale = context.difficulty.finale ?? null;
      if (this.finale) this.waiting.push(this.finale);
    });
  }

  /** Gọi ngay một con, lần lượt từng loại, dùng để thử. */
  summon(): void {
    this.waiting.push(CHAMPION_IDS[this.summoned++ % CHAMPION_IDS.length]);
  }

  /** Thẻ Cơ Duyên đủ điểm thì thêm một con ngoài lịch: con cuối trong lịch của màn. */
  summonExtra(): void {
    const { champions, finale } = this.context.difficulty;
    this.waiting.push(champions.at(-1)?.id ?? finale ?? CHAMPION_IDS[0]);
  }

  reset(): void {
    this.next = this.summoned = this.waiting.length = 0;
    this.finale = null;
  }

  update(_dt: number, { isRunning }: FrameContext): void {
    if (!isRunning) return;
    const { champions, progress } = this.context.difficulty;
    while (this.next < champions.length && progress >= champions[this.next].at) this.waiting.push(champions[this.next++].id);
    if (this.waiting.length > 0 && this.spawn(this.waiting[0])) this.waiting.shift();
  }

  /** Trả về false khi sân đã kín và phải thử lại ở frame sau. */
  private spawn(id: ChampionId): boolean {
    const { enemies, difficulty, spawner, events } = this.context;
    const enemy = enemies.acquire();
    if (!enemy) {
      makeRoom(enemies);
      return false;
    }
    spawner.findHiddenPoint(this.point);
    enemy.spawnChampion(id, this.point.x, this.point.z, difficulty.scaleFor('champion'));
    if (id === this.finale) {
      enemy.makeFinale();
      this.finale = null;
    }
    events.emit('champion:appeared', id);
    return true;
  }
}
