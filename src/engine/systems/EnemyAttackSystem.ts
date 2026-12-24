/**
 * @file Chọn con quái được ra đòn riêng, giữ nhịp chung, vùng cảnh báo, và luật không chồng đòn phủ rộng (`isExclusive`).
 * Phần riêng của từng kiểu đòn ở enemySpecials.ts, số liệu ở `specials` trong enemies.json.
 */
import { HORDE_COMBAT } from '../../data/enemies';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import { ARENA_HALF_SIZE } from '../sandbox/ArenaBuilder';
import type { Telegraph } from '../sandbox/VFXManager';
import { behaviorOf, type EnemyAttack, type SpecialContext } from './enemySpecials';
import type { GameSystem } from './GameSystem';

export interface EnemyAttackContext extends SpecialContext {
  enemies: ObjectPool<Enemy>;
  /** Có thứ khác ngoài đòn của quái đang phủ sàn, như thiên lôi, nên chưa được ra đòn `isExclusive`. */
  isFloorBusy(): boolean;
}

const WARNING_COLOR = 0xff2a1f;
/** Số vùng cảnh báo tạo sẵn, đủ cho một đòn nhiều vòng cùng vài đòn thường. Thiếu thì tự tạo thêm. */
const IDLE_WARNINGS = 8;

/** Một chỗ ra đòn, dùng lại cho nhiều đòn nối tiếp. `enemy` là null khi chỗ này trống. */
class AttackSlot {
  enemy: Enemy | null = null;
  hasHit = false;
  volleys = 0;
  /** Các vùng cảnh báo đã hiện, theo thứ tự hiện. */
  readonly warnings: Telegraph[] = [];

  /** @param idle các vùng cảnh báo đang rảnh, dùng chung cho mọi chỗ */
  constructor(private readonly idle: Telegraph[], private readonly createTelegraph: () => Telegraph) {}

  begin(enemy: Enemy): void {
    this.enemy = enemy;
    this.hasHit = false;
    this.volleys = 0;
  }

  warnCircle(x: number, z: number, radius: number): void {
    this.takeTelegraph().showCircle(x, z, radius);
  }

  warnLane(x: number, z: number, directionX: number, directionZ: number, length: number, width: number): void {
    this.takeTelegraph().showLane(x, z, directionX, directionZ, length, width);
  }

  setProgress(progress: number): void {
    for (const telegraph of this.warnings) telegraph.setProgress(progress);
  }

  hideWarnings(): void {
    for (const telegraph of this.warnings) {
      telegraph.hide();
      this.idle.push(telegraph);
    }
    this.warnings.length = 0;
  }

  release(): void {
    this.enemy = null;
    this.hideWarnings();
  }

  /** Hết vùng rảnh thì tạo thêm, vì không bao giờ được ra đòn mà thiếu cảnh báo. */
  private takeTelegraph(): Telegraph {
    const telegraph = this.idle.pop() ?? this.createTelegraph();
    this.warnings.push(telegraph);
    return telegraph;
  }
}

/**
 * Đòn riêng của từng loại quái, luôn có cảnh báo đỏ trên sàn. Vùng nguy hiểm khoá ngay khi bắt đầu lấy đà nên
 * người chơi luôn né được. Số đòn cùng lúc bị giới hạn bằng số chỗ ra đòn, để cả bầy không ra đòn một lượt.
 * Hệ thống này chỉ lo chọn con ra đòn và nhịp chung; phần riêng của mỗi kiểu nằm ở `enemySpecials.ts`.
 * Gọi sau `SpawnSystem.update`, khi vị trí quái trong frame đã xong.
 */
export class EnemyAttackSystem implements GameSystem {
  private readonly slots: readonly AttackSlot[];
  /** Thời gian còn lại trước khi con tiếp theo được lấy đà. */
  private gap = 0;

  constructor(private readonly context: EnemyAttackContext) {
    const create = (): Telegraph => context.vfx.createTelegraph(WARNING_COLOR, true);
    const idle = Array.from({ length: IDLE_WARNINGS }, create);
    this.slots = Array.from({ length: HORDE_COMBAT.maxSpecials }, () => new AttackSlot(idle, create));
  }

  /** Bỏ mọi đòn đang diễn ra. */
  reset(): void {
    this.gap = 0;
    for (const slot of this.slots) slot.release();
  }

  update(dt: number): void {
    this.gap = Math.max(0, this.gap - dt);
    let free: AttackSlot | null = null;
    for (const slot of this.slots) {
      if (slot.enemy) this.advance(slot, slot.enemy, dt);
      if (!slot.enemy) free ??= slot;
    }
    if (free && this.gap === 0) this.startNext(free);
  }

  private startNext(slot: AttackSlot): void {
    const enemy = this.chooseAttacker();
    const special = enemy?.special;
    if (!enemy || !special) return;
    const behavior = behaviorOf(special);
    const { position } = this.context.player;
    enemy.beginSpecial(position.x, position.z, ARENA_HALF_SIZE - enemy.radius, behavior.reach?.(special) ?? 0, behavior.pose);
    slot.begin(enemy);
    behavior.warn(slot as EnemyAttack, special);
    this.gap = HORDE_COMBAT.specialGap;
    this.context.onWarning(special);
  }

  /**
   * Bắt đầu tìm từ một chỗ ngẫu nhiên, để không phải lúc nào cũng là con đứng đầu danh sách. Đòn lớn được ưu tiên, nếu
   * không số đông Yêu Lang luôn giành hết lượt; nhiều đòn lớn cùng sẵn sàng thì con chờ lâu nhất đi trước, để hai boss
   * không giành lượt của nhau.
   */
  private chooseAttacker(): Enemy | null {
    const { player, enemies } = this.context;
    const { active } = enemies;
    const isBlocked = this.isExclusiveActive || this.context.isFloorBusy();
    let chosen: Enemy | null = null;
    let major: Enemy | null = null;
    const offset = Math.floor(Math.random() * active.length);
    for (let i = 0; i < active.length; i++) {
      const enemy = active[(i + offset) % active.length];
      const { special } = enemy;
      if (!special || !enemy.canUseSpecial) continue;
      const { x, z } = enemy.position;
      const distance = Math.hypot(player.position.x - x, player.position.z - z);
      if (distance < special.minRange || distance > special.maxRange) continue;
      if (special.isExclusive && isBlocked) continue;
      if (!special.isMajor) chosen ??= enemy;
      else if (!major || enemy.specialWait > major.specialWait) major = enemy;
    }
    return major ?? chosen;
  }

  /** Còn đạn đang bay hoặc một đòn `isExclusive` đang diễn ra, nên chưa được ra thêm thứ gì phủ rộng. */
  get isExclusiveActive(): boolean {
    if (this.context.bullets.isThreatening) return true;
    for (const { enemy } of this.slots) if (enemy?.special?.isExclusive) return true;
    return false;
  }

  private advance(slot: AttackSlot, enemy: Enemy, dt: number): void {
    const { special } = enemy;
    // Bị giết hoặc bị choáng giữa chừng thì đòn mất luôn.
    if (!special || !enemy.isAlive || enemy.specialPhase === 'NONE') {
      slot.release();
      return;
    }
    const behavior = behaviorOf(special);
    const attack = slot as EnemyAttack;
    enemy.specialTime += dt;
    let isDone: boolean;
    if (enemy.specialPhase === 'WINDUP') {
      slot.setProgress(enemy.specialTime / special.windup);
      if (enemy.specialTime < special.windup) return;
      slot.hideWarnings();
      isDone = behavior.strike(attack, special, this.context);
    } else {
      isDone = behavior.advance?.(attack, special, this.context) ?? true;
    }
    if (isDone) slot.release();
  }
}
