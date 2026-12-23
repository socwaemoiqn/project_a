import { HORDE_COMBAT, type EnemySpecial } from '../../data/enemies';
import type { CharacterController } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import { ARENA_HALF_SIZE } from '../sandbox/ArenaBuilder';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { EnemyBulletSystem } from './EnemyBulletSystem';

export interface EnemyAttackContext {
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  combat: CombatSystem;
  vfx: VFXManager;
  bullets: EnemyBulletSystem;
  /** Một con vừa bắt đầu lấy đà. */
  onWarning(kind: EnemySpecial['kind'], isBoss: boolean): void;
  /** Đòn vừa tung ra: bật nhảy, dậm xuống, hoặc xả một loạt đạn. */
  onStrike(kind: EnemySpecial['kind'], isBoss: boolean): void;
}

/** Một đòn đang diễn ra. `enemy` là null khi chỗ này trống. */
interface Slot {
  readonly telegraph: Telegraph;
  enemy: Enemy | null;
  /** Đòn này đã trúng người chơi, nên không trúng thêm lần nữa. */
  hasHit: boolean;
  /** Số loạt đạn đã bắn. */
  volleys: number;
}

const WARNING_COLOR = 0xff2a1f;
/** Yêu Lang cách người chơi thêm chừng này khi lao qua thì vẫn tính là trúng. */
const POUNCE_MARGIN = 0.12;

/**
 * Đòn riêng của từng loại quái, luôn có cảnh báo đỏ trên sàn. Vùng nguy hiểm khoá ngay khi bắt đầu lấy đà nên
 * người chơi luôn né được. Số đòn cùng lúc bị giới hạn bằng số `Telegraph`, để cả bầy không ra đòn một lượt.
 * Gọi sau `SpawnSystem.update`, khi vị trí quái trong frame đã xong.
 */
export class EnemyAttackSystem {
  private readonly slots: readonly Slot[];
  /** Thời gian còn lại trước khi con tiếp theo được lấy đà. */
  private gap = 0;

  constructor(private readonly context: EnemyAttackContext) {
    this.slots = Array.from({ length: HORDE_COMBAT.maxSpecials }, () => ({
      telegraph: context.vfx.createTelegraph(WARNING_COLOR, true),
      enemy: null,
      hasHit: false,
      volleys: 0,
    }));
  }

  update(dt: number): void {
    this.gap = Math.max(0, this.gap - dt);
    let free: Slot | null = null;
    for (const slot of this.slots) {
      if (slot.enemy) this.advance(slot, slot.enemy, dt);
      if (!slot.enemy) free ??= slot;
    }
    if (free && this.gap === 0) this.startNext(free);
  }

  /**
   * Bắt đầu tìm từ một chỗ ngẫu nhiên, để không phải lúc nào cũng là con đứng đầu danh sách. Boss và dậm đất được ưu
   * tiên, nếu không số đông Yêu Lang luôn giành hết lượt.
   */
  private startNext(slot: Slot): void {
    const { player, enemies, onWarning } = this.context;
    const { active } = enemies;
    let chosen: Enemy | null = null;
    const offset = Math.floor(Math.random() * active.length);
    for (let i = 0; i < active.length; i++) {
      const enemy = active[(i + offset) % active.length];
      const { special } = enemy;
      if (!special || !enemy.canUseSpecial) continue;
      const { x, z } = enemy.position;
      const distance = Math.hypot(player.position.x - x, player.position.z - z);
      if (distance < special.minRange || distance > special.maxRange) continue;

      chosen ??= enemy;
      if (special.kind !== 'slam' && !enemy.isBoss) continue;
      chosen = enemy;
      break;
    }
    const special = chosen?.special;
    if (!chosen || !special) return;

    const { x, z } = chosen.position;
    chosen.beginSpecial(player.position.x, player.position.z, ARENA_HALF_SIZE - chosen.radius);
    slot.enemy = chosen;
    slot.hasHit = false;
    slot.volleys = 0;
    if (special.kind !== 'pounce') slot.telegraph.showCircle(x, z, special.radius);
    // Kéo dài thêm một bán kính, vì mép trước của quái chạm tới đó.
    else slot.telegraph.showLane(x, z, chosen.aimX, chosen.aimZ, chosen.aimDistance + chosen.radius, chosen.radius * 2);
    this.gap = HORDE_COMBAT.specialGap;
    onWarning(special.kind, chosen.isBoss);
  }

  private advance(slot: Slot, enemy: Enemy, dt: number): void {
    const { special } = enemy;
    // Bị giết hoặc bị choáng giữa chừng thì đòn mất luôn.
    if (!special || !enemy.isAlive || enemy.specialPhase === 'NONE') {
      this.release(slot);
      return;
    }
    enemy.specialTime += dt;
    if (enemy.specialPhase === 'WINDUP') {
      slot.telegraph.setProgress(enemy.specialTime / special.windup);
      if (enemy.specialTime < special.windup) return;
      slot.telegraph.hide();
      if (special.kind === 'nova') {
        enemy.launch();
        return;
      }
      this.context.onStrike(special.kind, enemy.isBoss);
      if (special.kind === 'pounce') {
        enemy.launch();
        if (enemy.isBoss) this.context.vfx.mistRing(enemy.position.x, enemy.position.z, enemy.radius, 12);
        return;
      }
      // Kết thúc trước khi gây sát thương: nếu bị đỡ thì cú choáng phải còn nguyên tác dụng.
      enemy.endSpecial();
      this.release(slot);
      this.slam(enemy, special);
      return;
    }
    if (special.kind === 'nova') {
      this.advanceNova(slot, enemy, special);
      return;
    }
    if (special.kind !== 'pounce') return;
    const { x, z } = enemy.position;
    // Boss cao gần bốn đơn vị nên vệt sáng trải dọc cả thân.
    const top = enemy.isBoss ? 3.2 : 0.5;
    for (let y = 0.45; y < top; y += 0.7) this.context.vfx.trail(x, y, z, enemy.definition.color);
    if (!slot.hasHit) this.pounce(slot, enemy, special);
    // Đòn vừa bị đỡ hoàn hảo thì đã kết thúc rồi.
    if (enemy.isPouncing && enemy.specialTime >= enemy.aimDistance / special.speed) {
      enemy.endSpecial();
      this.release(slot);
    }
  }

  /** Bắn từng loạt theo nhịp. Bị giết hoặc bị choáng mạnh giữa chừng thì các loạt còn lại không bắn nữa. */
  private advanceNova(slot: Slot, enemy: Enemy, special: Extract<EnemySpecial, { kind: 'nova' }>): void {
    while (slot.volleys < special.volleys && enemy.specialTime >= slot.volleys * special.volleyGap) {
      const { x, z } = enemy.position;
      this.context.bullets.fireRing(x, z, special, special.damage * enemy.damageScale, enemy.radius, (slot.volleys % 2) / 2);
      this.context.vfx.shockwave(x, z, special.radius, enemy.definition.color);
      this.context.onStrike('nova', enemy.isBoss);
      slot.volleys++;
    }
    if (slot.volleys < special.volleys) return;
    enemy.endSpecial();
    this.release(slot);
  }

  private pounce(slot: Slot, enemy: Enemy, { damage, knockback }: EnemySpecial): void {
    const { player, combat } = this.context;
    const dx = player.position.x - enemy.position.x;
    const dz = player.position.z - enemy.position.z;
    if (Math.hypot(dx, dz) > enemy.radius + player.preset.radius + POUNCE_MARGIN) return;
    // Người chơi đang bất tử thì Yêu Lang lao xuyên qua, và không trúng lại khi hết bất tử.
    slot.hasHit = true;
    combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: enemy.aimX, directionZ: enemy.aimZ });
  }

  private slam(enemy: Enemy, { damage, knockback, radius }: Extract<EnemySpecial, { kind: 'slam' }>): void {
    const { player, combat, vfx } = this.context;
    const { aimOriginX: x, aimOriginZ: z } = enemy;
    vfx.groundSlam(x, z, radius, enemy.definition.color);
    const dx = player.position.x - x;
    const dz = player.position.z - z;
    if (Math.hypot(dx, dz) > radius + player.preset.radius * 0.5) return;
    combat.hitPlayer({ damage: damage * enemy.damageScale, knockback, directionX: dx || enemy.facing * 0.01, directionZ: dz });
  }

  private release(slot: Slot): void {
    slot.enemy = null;
    slot.telegraph.hide();
  }
}
