/**
 * @file Luật Truy nã: thanh đầy dần theo thời gian và phần quái đã hạ, đầy thì báo trước rồi thả thủ lĩnh Đằng gia cùng gia tướng ngoài tầm nhìn; hạ hết thủ lĩnh thì phát `wanted:caught`.
 * Mỗi ván một lần; boss tới lượt thì thôi, toán đang săn cũng rút lui. Tinh anh cuối thì vẫn giữ truy nã. Số liệu ở src/data/wanted.ts, thanh ở `WantedBar`, thưởng ở `RunFlow`.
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
  /** Thủ lĩnh còn sống. */
  readonly leaders: Enemy[] = [];
  private spawned = 0;
  private isOver = false;
  private isForced = false;
  private kills = 0;
  private wait = 0;
  private percent = 0;
  private readonly point = new THREE.Vector3();

  constructor(private readonly context: WantedContext) {
    context.events.on('enemy:killed', (enemy) => {
      const index = this.leaders.indexOf(enemy);
      if (index >= 0) {
        this.leaders.splice(index, 1);
        const isLast = this.leaders.length === 0 && this.state === 'hunting';
        this.change(isLast ? 'caught' : this.state);
        if (isLast) context.events.emit('wanted:caught', enemy);
      } else if (this.state === 'charging') {
        this.kills++;
      }
    });
    context.events.on('boss:due', () => {
      // Ải ngắn kết bằng tinh anh cuối: truy nã vẫn tiếp diễn.
      if (context.difficulty.finale) return;
      if (this.state === 'hunting') this.retreat();
      else if (this.state !== 'charging' && this.state !== 'warned') return;
      else this.change(null);
      this.isOver = true;
    });
  }

  /** Đầy thanh ngay, bỏ qua mốc sớm nhất. Dùng cho Phòng thử. */
  force(): void {
    this.isForced = true;
  }

  reset(): void {
    this.leaders.length = this.spawned = 0;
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
    const share = Math.min(1, this.kills / Math.max(1, this.context.spawner.spawned));
    let heat = this.isForced ? 1 : Math.min(1, progress * (WANTED.base + WANTED.perShare * share));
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
    // Thanh không tụt khi một đợt mới làm phần quái đã hạ giảm xuống.
    const percent = Math.max(this.percent, Math.floor(heat * 100));
    if (percent !== this.percent) {
      this.percent = percent;
      this.change('charging');
    }
  }

  /** Boss tới: cả toán biến mất, không rơi rương và không có thưởng. */
  private retreat(): void {
    for (const enemy of this.context.enemies.active) if (enemy.isHunter) enemy.vanish();
    this.leaders.length = 0;
    this.change('fled');
  }

  /** Thả các thủ lĩnh và gia tướng cạnh nhau. Trả về false khi sân đã kín và phải thử lại ở frame sau. */
  private release(): boolean {
    const { enemies, difficulty, spawner, events } = this.context;
    const { id, count, spread } = WANTED.followers;
    if (this.spawned === 0) spawner.findHiddenPoint(this.point);
    const { x, z } = this.point;
    while (this.spawned < WANTED.leaders) {
      const leader = enemies.acquire();
      if (!leader) {
        makeRoom(enemies);
        return false;
      }
      leader.spawnChampion(WANTED.leader, x + (this.spawned - (WANTED.leaders - 1) / 2) * spread, z, difficulty.scaleFor('champion'));
      leader.isHunter = true;
      this.leaders.push(leader);
      if (this.spawned++ === 0) events.emit('champion:appeared', WANTED.leader);
    }
    for (let i = 0; i < count; i++) {
      const follower = enemies.acquire();
      if (!follower) break;
      const angle = (i / count) * Math.PI * 2;
      follower.spawn(id, x + Math.cos(angle) * spread, z + Math.sin(angle) * spread, difficulty.scaleFor(ENEMIES[id].rank), difficulty.definitionOf(id));
      follower.isHunter = true;
    }
    return true;
  }

  private change(state: WantedState | null): void {
    this.state = state;
    this.context.bus.emit('wanted:change', state && { state, percent: this.percent, left: this.leaders.length });
  }
}
