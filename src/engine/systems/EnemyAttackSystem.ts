/**
 * @file Chọn con quái được ra đòn riêng, giữ nhịp chung, vùng cảnh báo, và luật không chồng đòn phủ rộng (`isExclusive`).
 * Phần riêng của từng kiểu đòn ở enemySpecials.ts, số liệu ở `specials` trong enemies.json.
 */
import { gameRandom } from '../core/gameRandom';
import { HORDE_COMBAT } from '../../data/enemies';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import { AttackSlot, createSlots } from './AttackSlot';
import type { SpecialContext } from './enemySpecials';
import type { GameSystem } from './GameSystem';

export interface EnemyAttackContext extends SpecialContext {
  enemies: ObjectPool<Enemy>;
  /** Có thứ khác ngoài đòn của quái đang phủ sàn, như thiên lôi, nên chưa được ra đòn `isExclusive`. */
  isFloorBusy(): boolean;
}

/** Số vùng cảnh báo tạo sẵn, đủ cho một đòn nhiều vòng cùng vài đòn thường. Thiếu thì tự tạo thêm. */
const IDLE_WARNINGS = 14;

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
    this.slots = createSlots(context.vfx, HORDE_COMBAT.maxSpecials, IDLE_WARNINGS);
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
      slot.advance(dt, this.context);
      if (!slot.enemy) free ??= slot;
    }
    if (free && this.gap === 0) this.startNext(free);
  }

  private startNext(slot: AttackSlot): void {
    const enemy = this.chooseAttacker();
    if (!enemy) return;
    slot.start(enemy, this.context);
    this.gap = HORDE_COMBAT.specialGap;
  }

  /**
   * Bắt đầu tìm từ một chỗ ngẫu nhiên, để không phải lúc nào cũng là con đứng đầu danh sách. Đòn lớn được ưu tiên, nếu
   * không số đông Yêu Lang luôn giành hết lượt; nhiều đòn lớn cùng sẵn sàng thì con chờ lâu nhất đi trước, để hai boss
   * không giành lượt của nhau.
   */
  private chooseAttacker(): Enemy | null {
    const { party, enemies } = this.context;
    // Người chơi đang choáng không né được gì, nên chưa ai ra đòn mới.
    if (party.members.every((member) => member.isStunned || (party.isShared && member.isDead))) return null;
    const { active } = enemies;
    const isBlocked = this.context.bullets.isHoldingMajor || this.hasExclusiveSlot || this.context.isFloorBusy();
    let chosen: Enemy | null = null;
    let major: Enemy | null = null;
    const offset = Math.floor(gameRandom() * active.length);
    for (let i = 0; i < active.length; i++) {
      const enemy = active[(i + offset) % active.length];
      const { special } = enemy;
      if (!special || !enemy.canUseSpecial) continue;
      const player = party.nearest(enemy.position.x, enemy.position.z);
      if (player.isStunned) continue;
      // Hết linh lực thì không dựng trận nổi: để dành đòn này, dùng đòn kế tiếp.
      if (special.kind === 'guardCrush' && (player.isGuardBroken || player.guardRatio < special.minGuard)) {
        enemy.skipSpecial();
        continue;
      }
      // Sân đã đủ cờ thì dùng đòn kế.
      if (special.kind === 'soulFlags' && this.context.rite.isStanding) {
        enemy.skipSpecial();
        continue;
      }
      const { x, z } = enemy.position;
      const distance = Math.hypot(player.position.x - x, player.position.z - z);
      if (distance < special.minRange || distance > special.maxRange) {
        // Con hết kiên nhẫn thì không đứng chờ người chơi lại gần, nếu không cứ giữ khoảng cách là nó không ra đòn nào nữa.
        if (distance > special.maxRange && enemy.specialWait > (enemy.definition.patience ?? Infinity)) enemy.skipSpecial();
        continue;
      }
      if (special.isExclusive && isBlocked) continue;
      if (!special.isMajor) chosen ??= enemy;
      else if (!major || enemy.specialWait > major.specialWait) major = enemy;
    }
    return major ?? chosen;
  }

  /** Còn đạn phủ rộng đang bay (của bất kỳ ai) hoặc một đòn `isExclusive` đang diễn ra. Thiên Phạt chờ theo đây. */
  get isExclusiveActive(): boolean {
    return this.context.bullets.isThreatening || this.hasExclusiveSlot;
  }

  private get hasExclusiveSlot(): boolean {
    for (const { enemy } of this.slots) if (enemy?.special?.isExclusive) return true;
    return false;
  }
}
