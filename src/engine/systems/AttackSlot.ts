/**
 * @file Một chỗ ra đòn của quái: lấy đà, vùng cảnh báo đỏ, tung đòn, kết thúc. Dùng chung cho đòn thường và tuyệt kỹ tối thượng.
 * `EnemyAttackSystem` và `FrenzySystem` giữ các chỗ này; phần riêng của từng kiểu đòn ở enemySpecials.ts.
 */
import type { CharacterController } from '../character/CharacterController';
import type { EnemySpecial } from '../../data/enemies';
import type { Enemy } from '../entities/Enemy';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import { behaviorOf, type EnemyAttack, type SpecialContext } from './enemySpecials';

const WARNING_COLOR = 0xff2a1f;

/** @param warnings số vùng cảnh báo tạo sẵn, dùng chung cho mọi chỗ. Thiếu thì tự tạo thêm. */
export function createSlots(vfx: VFXManager, count: number, warnings: number): AttackSlot[] {
  const create = (): Telegraph => vfx.createTelegraph(WARNING_COLOR, true);
  const idle = Array.from({ length: warnings }, create);
  return Array.from({ length: count }, () => new AttackSlot(idle, create));
}

/** Một chỗ ra đòn, dùng lại cho nhiều đòn nối tiếp. `enemy` là null khi chỗ này trống. */
export class AttackSlot {
  enemy: Enemy | null = null;
  /** Con quái thật đứng sau đòn này. Khác `enemy` khi `enemy` chỉ là cái bóng ra đòn thay, xem `Enemy.echo`. */
  owner: Enemy | null = null;
  /** Đòn đang diễn. Con quái bị ngắt đã chuyển sang đòn kế, nên phải nhớ riêng để còn dọn đúng đòn. */
  private current: EnemySpecial | null = null;
  /** Người mà đòn này nhắm vào. */
  private target: CharacterController | null = null;
  hasHit = false;
  lockedAt = -1;
  volleys = 0;
  since = 0;
  /** Các vùng cảnh báo đã hiện, theo thứ tự hiện. */
  readonly warnings: Telegraph[] = [];

  /** @param idle các vùng cảnh báo đang rảnh, dùng chung cho mọi chỗ */
  constructor(private readonly idle: Telegraph[], private readonly createTelegraph: () => Telegraph) {}

  /** Cho `enemy` bắt đầu lấy đà đòn `special` của nó, nhắm vào người chơi. */
  start(enemy: Enemy, context: SpecialContext, owner = enemy): void {
    const { special } = enemy;
    if (!special) return;
    const behavior = behaviorOf(special);
    const { party } = context;
    this.target = party.focus = party.nearest(enemy.position.x, enemy.position.z);
    const { position } = context.player;
    enemy.beginSpecial(position.x, position.z, context.arena.halfSize - enemy.radius, behavior.reach?.(special) ?? 0, behavior.pose);
    this.enemy = enemy;
    this.owner = owner;
    this.current = special;
    this.hasHit = false;
    this.lockedAt = -1;
    this.volleys = this.since = 0;
    behavior.warn(this as EnemyAttack, special);
    context.onWarning(special);
  }

  /** Chạy tiếp đòn đang diễn ra, và tự trống lại khi đòn kết thúc. */
  advance(dt: number, context: SpecialContext): void {
    const { enemy } = this;
    if (!enemy) return;
    const { party } = context;
    // Người bị nhắm đã gục thì chuyển sang người còn đứng.
    if (!this.target || (this.target.isDead && party.isShared)) this.target = party.nearest(enemy.position.x, enemy.position.z);
    party.focus = this.target;
    const { special } = enemy;
    // Bị giết hoặc bị choáng giữa chừng thì đòn mất luôn.
    if (!special || !enemy.isAlive || enemy.specialPhase === 'NONE') {
      const { current } = this;
      if (current) behaviorOf(current).cancel?.(this as EnemyAttack, current, context);
      this.release();
      return;
    }
    const behavior = behaviorOf(special);
    const attack = this as EnemyAttack;
    context.dt = dt;
    enemy.specialTime += dt;
    let isDone: boolean;
    if (enemy.specialPhase === 'WINDUP') {
      this.setProgress(enemy.specialTime / special.windup);
      behavior.prepare?.(attack, special, context);
      if (enemy.specialTime < special.windup) return;
      this.hideWarnings();
      isDone = behavior.strike(attack, special, context);
    } else {
      isDone = behavior.advance?.(attack, special, context) ?? true;
    }
    if (isDone) this.release();
  }

  warnCircle(x: number, z: number, radius: number): void {
    this.takeTelegraph().showCircle(x, z, radius);
  }

  warnLane(x: number, z: number, directionX: number, directionZ: number, length: number, width: number): void {
    this.takeTelegraph().showLane(x, z, directionX, directionZ, length, width);
  }

  warnRing(x: number, z: number, radius: number, inner: number): void {
    this.takeTelegraph().showRing(x, z, radius, inner);
  }

  warnSector(x: number, z: number, radius: number, inner: number, angle: number, halfArc: number): void {
    this.takeTelegraph().showSector(x, z, radius, inner, angle, halfArc);
  }

  private setProgress(progress: number): void {
    for (const telegraph of this.warnings) telegraph.setProgress(progress);
  }

  private hideWarnings(): void {
    for (const telegraph of this.warnings) {
      telegraph.hide();
      this.idle.push(telegraph);
    }
    this.warnings.length = 0;
  }

  release(): void {
    this.enemy = this.owner = null;
    this.hideWarnings();
  }

  /** Hết vùng rảnh thì tạo thêm, vì không bao giờ được ra đòn mà thiếu cảnh báo. */
  private takeTelegraph(): Telegraph {
    const telegraph = this.idle.pop() ?? this.createTelegraph();
    telegraph.setBoss(this.enemy?.isBoss ?? false);
    this.warnings.push(telegraph);
    return telegraph;
  }
}
