/**
 * @file Luật Truy nã: thanh đầy dần theo thời gian và số quái đã hạ, đầy thì báo trước rồi thả thủ lĩnh Đằng gia cùng gia tướng ngoài tầm nhìn; hạ thủ lĩnh thì phát `wanted:caught`.
 * Mỗi ván một lần; boss hay tinh anh cuối tới lượt thì thôi. Số liệu ở src/data/wanted.ts, thanh ở `WantedBar`, thưởng ở `RunFlow`.
 */
import * as THREE from 'three';
import { ENEMIES } from '../../data/enemies';
import { WANTED, type WantedState } from '../../data/wanted';
import type { EventBus } from '../core/EventBus';
import type { ObjectPool } from '../core/ObjectPool';
import type { RunEvents } from '../core/RunEvents';
import { makeRoom, type Enemy } from '../entities/Enemy';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { SpawnSystem } from './SpawnSystem';

interface WantedContext {
  bus: EventBus;
  events: RunEvents;
  enemies: ObjectPool<Enemy>;
  difficulty: DifficultySystem;
  spawner: SpawnSystem;
  /** Ván này có truy nã không. */
  isEnabled: () => boolean;
}

/** Gọi `update` sau `SpawnSystem.update`. */
export class WantedSystem implements GameSystem {
  /** null là ván không có truy nã, hoặc đã lỡ. */
  state: WantedState | null = null;
  leader: Enemy | null = null;
  private isOver = false;
  private isForced = false;
  private kills = 0;
  private wait = 0;
  private percent = 0;
  private readonly point = new THREE.Vector3();

  constructor(private readonly context: WantedContext) {
    context.events.on('enemy:killed', (enemy) => {
      if (enemy === this.leader) {
        this.leader = null;
        this.change('caught');
        context.events.emit('wanted:caught', enemy);
      } else if (this.state === 'charging') {
        this.kills++;
      }
    });
    context.events.on('boss:due', () => {
      if (this.state !== 'charging' && this.state !== 'warned') return;
      this.isOver = true;
      this.change(null);
    });
  }

  /** Đầy thanh ngay, bỏ qua mốc sớm nhất. Dùng cho Phòng thử. */
  force(): void {
    this.isForced = true;
  }

  reset(): void {
    this.leader = null;
    this.isOver = this.isForced = false;
    this.kills = this.wait = this.percent = 0;
    this.change(null);
  }

  update(dt: number, { isRunning }: FrameContext): void {
    if (!isRunning || this.isOver) return;
    if (this.state === null) {
      if (!this.context.isEnabled()) return;
      this.change('charging');
    }
    if (this.state === 'charging') this.charge();
    else if (this.state === 'warned') {
      this.wait -= dt;
      if (this.wait <= 0 && this.release()) this.change('hunting');
    }
  }

  private charge(): void {
    const { progress } = this.context.difficulty;
    const isEarly = progress < WANTED.earliest;
    let heat = this.isForced ? 1 : Math.min(1, progress * WANTED.perProgress + this.kills * WANTED.perKill);
    if (isEarly && !this.isForced) heat = Math.min(heat, 0.99);
    else if (progress > WANTED.latest && !this.isForced && heat < 1) {
      this.isOver = true;
      this.change(null);
      return;
    }
    if (heat >= 1) {
      this.wait = WANTED.warning;
      this.percent = 100;
      this.change('warned');
      return;
    }
    // HUD chỉ vẽ phần trăm tròn, nên chỉ phát khi số đó đổi.
    const percent = Math.floor(heat * 100);
    if (percent !== this.percent) {
      this.percent = percent;
      this.change('charging');
    }
  }

  /** Thả thủ lĩnh và gia tướng cạnh nhau. Trả về false khi sân đã kín và phải thử lại ở frame sau. */
  private release(): boolean {
    const { enemies, difficulty, spawner, events } = this.context;
    const leader = enemies.acquire();
    if (!leader) {
      makeRoom(enemies);
      return false;
    }
    spawner.findHiddenPoint(this.point);
    const { x, z } = this.point;
    leader.spawnChampion(WANTED.leader, x, z, difficulty.scaleFor('champion'));
    this.leader = leader;
    events.emit('champion:appeared', WANTED.leader);
    const { id, count, spread } = WANTED.followers;
    for (let i = 0; i < count; i++) {
      const follower = enemies.acquire();
      if (!follower) break;
      const angle = (i / count) * Math.PI * 2;
      follower.spawn(id, x + Math.cos(angle) * spread, z + Math.sin(angle) * spread, difficulty.scaleFor(ENEMIES[id].rank), difficulty.definitionOf(id));
    }
    return true;
  }

  private change(state: WantedState | null): void {
    this.state = state;
    this.context.bus.emit('wanted:change', state && { state, percent: this.percent });
  }
}
