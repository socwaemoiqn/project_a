/**
 * @file Cảnh boss xuất hiện: camera rời người chơi sang boss, tên và danh hiệu hiện lên, cả trận đứng yên trừ boss và rào trận pháp.
 * Vì trận đứng yên nên người chơi không thể mất máu. `SandboxEngine` chạy `update` thay cho `simulate`, `BossIntro` ở
 * src/components/ hiện chữ và gửi lệnh bỏ qua. Thời gian ở `BOSS_FLOW` trong stages.ts.
 */
import type * as THREE from 'three';
import type { BossId } from '../../data/enemies';
import { BOSS_FLOW } from '../../data/stages';
import type { EventBus } from '../core/EventBus';
import type { Enemy } from '../entities/Enemy';

export class BossIntro {
  private boss: Enemy | null = null;
  private time = 0;

  /** @param onEnd gọi khi trả điều khiển lại cho người chơi, không gọi khi cảnh bị huỷ vì ván đặt lại */
  constructor(private readonly bus: EventBus, private readonly onEnd: () => void) {}

  get isPlaying(): boolean {
    return this.boss !== null;
  }
  /** Điểm camera cần nhìn, hoặc null khi đã đến lúc quay về người chơi. */
  get focus(): THREE.Vector3 | null {
    return this.boss && this.time < BOSS_FLOW.intro ? this.boss.position : null;
  }

  start(boss: Enemy): void {
    this.boss = boss;
    this.time = 0;
    this.bus.emit('boss:intro', { id: boss.id as BossId });
  }

  /** Bỏ phần còn lại. Camera vẫn có chừng `introReturn` giây để về với người chơi. */
  skip(): void {
    if (!this.focus) return;
    this.time = BOSS_FLOW.intro;
    this.bus.emit('boss:intro', null);
  }

  /** Huỷ hẳn, dùng khi ván được đặt lại. */
  reset(): void {
    if (this.focus) this.bus.emit('boss:intro', null);
    this.boss = null;
  }

  /** @param dt thời gian thực */
  update(dt: number): void {
    if (!this.boss) return;
    this.boss.settle(dt);
    const wasShown = this.time < BOSS_FLOW.intro;
    this.time += dt;
    if (wasShown && this.time >= BOSS_FLOW.intro) this.bus.emit('boss:intro', null);
    if (this.time < BOSS_FLOW.intro + BOSS_FLOW.introReturn) return;
    this.boss = null;
    this.onEnd();
  }
}
