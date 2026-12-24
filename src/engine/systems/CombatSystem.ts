import type * as THREE from 'three';
import { ANIMATION_TIMING } from '../../data/characterConfig';
import { ENEMIES, HORDE_COMBAT } from '../../data/enemies';
import type { DamageSource } from '../../data/weapons';
import type { CharacterController, HitResult, IncomingHit } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { SpatialHashGrid } from '../core/SpatialHashGrid';
import { Enemy } from '../entities/Enemy';
import type { DamageNumbers } from '../sandbox/DamageNumbers';
import type { VFXManager } from '../sandbox/VFXManager';
import { DamageLedger } from './DamageLedger';

/**
 * Bất cứ thứ gì người chơi có thể gây sát thương. Quái trong bầy được tìm qua lưới; mục tiêu lẻ như hình nộm thì
 * đăng ký bằng `SandboxEngine.addTarget`.
 */
export interface CombatTarget {
  readonly position: THREE.Vector3;
  readonly radius: number;
  /** False thì vũ khí tự động bỏ qua mục tiêu này. Bỏ trống là luôn nhắm được. */
  readonly isTargetable?: boolean;
  /** Trả về false nếu đòn không có tác dụng (ví dụ mục tiêu đã gục), để không hiện hiệu ứng. */
  receiveHit(hit: IncomingHit): boolean;
  /** Được gọi mỗi frame với thời gian game (đã nhân time scale). */
  update?(dt: number): void;
}

/**
 * Mức hiệu ứng của một lần trúng đòn. `full` có chớp trúng đòn, `light` chỉ có tia lửa, `auto` như `light` nhưng số sát
 * thương nhỏ và mờ, dành cho vũ khí tự động.
 */
export type HitStyle = 'full' | 'light' | 'auto';

/** Một đòn quét quanh người chơi. */
export interface Strike {
  reach: number;
  /** Nửa góc quanh hướng quay mặt, radian. Bằng PI là cả vòng tròn. */
  halfArc: number;
  damage: number;
  knockback: number;
  color: number;
  /** Null với cú đẩy không gây sát thương. */
  source: DamageSource | null;
  /** Làm choáng quái trúng đòn trong chừng này giây. */
  stun?: number;
}

export interface CombatContext {
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  /** Lưới chứa chỉ số trong `enemies.active`, do `SpawnSystem` dựng lại mỗi frame. */
  grid: SpatialHashGrid;
  vfx: VFXManager;
  numbers: DamageNumbers;
  /** Một con quái vừa bị tiêu diệt, bằng bất kỳ cách nào. */
  onKill(enemy: Enemy): void;
}

/** Số mục tiêu mỗi đòn được vẽ chớp trúng đòn đầy đủ. Các mục tiêu còn lại chỉ có vài tia lửa. */
const FULL_IMPACTS = 4;
/** Số tia sáng khi một con quái tan biến. */
const DEATH_SPARKS = 5;
const HEAVY_DAMAGE = 30;

const MAX_ENEMY_RADIUS = Math.max(...Object.values(ENEMIES).map((enemy) => enemy.radius));

function isTouching({ position, radius }: CombatTarget, x: number, z: number, reach: number): boolean {
  return Math.hypot(position.x - x, position.z - z) <= reach + radius;
}

/** Mọi va chạm gây sát thương giữa người chơi và các mục tiêu, theo cả hai chiều. */
export class CombatSystem {
  /** Số quái đã diệt trong ván này. `SandboxEngine` đặt lại khi bắt đầu ván mới. */
  kills = 0;
  /** Sát thương thật lên quái trong ván này, theo nguồn. Cũng do `SandboxEngine` đặt lại. */
  readonly ledger = new DamageLedger();

  private readonly targets = new Set<CombatTarget>();
  private readonly found: Int32Array;
  /** Thời gian còn lại mà cả bầy chưa được gây sát thương tiếp. */
  private grace = 0;

  constructor(private readonly context: CombatContext) {
    this.found = new Int32Array(context.enemies.capacity);
  }

  /** Đăng ký một mục tiêu lẻ. Trả về hàm huỷ đăng ký. */
  addTarget(target: CombatTarget): () => void {
    this.targets.add(target);
    return () => {
      this.targets.delete(target);
    };
  }

  /** Cập nhật mục tiêu lẻ rồi xét quái chạm vào người chơi. */
  update(dt: number): void {
    this.targets.forEach((target) => target.update?.(dt));
    this.grace = Math.max(0, this.grace - dt);
    // Trận pháp niệm chiêu chặn va chạm của quái, nếu không người chơi bị vây sẽ luôn bị ngắt chiêu. Đòn có cảnh báo
    // như của hình nộm vẫn ngắt được, theo STATE_PRIORITY.
    if (this.grace === 0 && !this.isCasting()) this.resolveContact();
  }

  /**
   * Đánh mọi mục tiêu trong hình quạt quanh hướng quay mặt của người chơi. Mỗi mục tiêu trúng tối đa một lần.
   * @returns số mục tiêu trúng đòn
   */
  strike(strike: Strike): number {
    const { enemies } = this.context;
    let hits = 0;
    const count = this.queryNear(strike.reach);
    for (let i = 0; i < count; i++) {
      const enemy = enemies.active[this.found[i]];
      if (!this.hit(enemy, strike, hits)) continue;
      hits++;
      if (strike.stun) enemy.stun(strike.stun);
    }
    for (const target of this.targets) if (this.hit(target, strike, hits)) hits++;
    return hits;
  }

  /** Mục tiêu gần nhất còn đánh được trong bán kính `range`, hoặc null. */
  findNearest(x: number, z: number, range: number): CombatTarget | null {
    const { enemies, grid } = this.context;
    let nearest: CombatTarget | null = null;
    let best = range;
    const count = grid.query(x, z, range, this.found);
    for (let i = 0; i < count; i++) {
      const enemy = enemies.active[this.found[i]];
      const distance = Math.hypot(enemy.position.x - x, enemy.position.z - z);
      if (!enemy.isAlive || distance > best) continue;
      best = distance;
      nearest = enemy;
    }
    for (const target of this.targets) {
      const distance = Math.hypot(target.position.x - x, target.position.z - z);
      if (target.isTargetable === false || distance > best) continue;
      best = distance;
      nearest = target;
    }
    return nearest;
  }

  /**
   * Mọi mục tiêu chạm vào hình tròn, ghi đè lên `out`. Mảng do bên gọi giữ và dùng lại giữa các frame.
   * @returns số mục tiêu
   */
  findTargets(x: number, z: number, radius: number, out: CombatTarget[]): number {
    const { enemies, grid } = this.context;
    out.length = 0;
    const count = grid.query(x, z, radius + MAX_ENEMY_RADIUS, this.found);
    for (let i = 0; i < count; i++) {
      const enemy = enemies.active[this.found[i]];
      if (enemy.isAlive && isTouching(enemy, x, z, radius)) out.push(enemy);
    }
    for (const target of this.targets) {
      if (target.isTargetable !== false && isTouching(target, x, z, radius)) out.push(target);
    }
    return out.length;
  }

  /**
   * Gây sát thương lên một mục tiêu, kèm số, tia lửa và việc tính quái bị diệt.
   * @param source nơi được tính công trong bảng tổng kết
   * @returns false nếu đòn không có tác dụng
   */
  hurt(target: CombatTarget, hit: IncomingHit, color: number, source: DamageSource | null, style: HitStyle = 'auto'): boolean {
    const enemy = target instanceof Enemy ? target : null;
    const hpBefore = enemy?.currentHp ?? 0;
    if (!target.receiveHit(hit)) return false;
    // Tính theo máu đã mất, nên phần dư của đòn kết liễu không được cộng. Phải cộng trước `onKill`, vì diệt boss là chốt sổ.
    if (enemy && source) this.ledger.add(source, hpBefore - enemy.currentHp);
    const { vfx, numbers } = this.context;
    const { damage } = hit;
    const { x, z } = target.position;
    const side = Math.sign(hit.directionX);
    // Đòn tự động mạnh đến đâu cũng không tô vàng, để màu vàng luôn là của đòn chém tay và chiêu.
    const isHeavy = damage >= HEAVY_DAMAGE && style !== 'auto';
    if (style === 'full') vfx.impact(x - side * 0.2, 1, z + 0.3, side, color, isHeavy ? 1.3 : 0.9);
    else vfx.sparkBurst(x, 0.8, z + 0.3, side, 3, color);
    if (damage > 0) {
      numbers.spawn(x, 1.75, z + 0.3, damage, isHeavy ? 0xffb52e : 0xffffff, isHeavy ? 1.35 : 1, style === 'auto');
    }
    if (enemy && !enemy.isAlive) this.onKill(enemy);
    return true;
  }

  dispose(): void {
    this.targets.clear();
  }

  /** Từ lúc bắt đầu niệm đến đúng lúc chiêu nổ. Không dùng `channel` vì nó về 0 sớm hơn, ở `channelEnd`. */
  private isCasting(): boolean {
    const { animator } = this.context.player;
    return animator.state === 'CAST_SKILL' && animator.progress < ANIMATION_TIMING.cast.releaseFrame;
  }

  private queryNear(reach: number): number {
    const { grid, player } = this.context;
    return grid.query(player.position.x, player.position.z, reach + MAX_ENEMY_RADIUS, this.found);
  }

  /** @param order đây là mục tiêu thứ mấy của đòn, để giới hạn số hiệu ứng */
  private hit(target: CombatTarget, strike: Strike, order: number): boolean {
    const { player } = this.context;
    const { damage, knockback, color, source } = strike;
    const dx = target.position.x - player.position.x;
    const dz = target.position.z - player.position.z;
    if (Math.hypot(dx, dz) > strike.reach + target.radius) return false;
    if (Math.abs(Math.atan2(dz, dx * player.facing)) > strike.halfArc) return false;
    return this.hurt(target, { damage, directionX: dx, directionZ: dz, knockback }, color, source, order < FULL_IMPACTS ? 'full' : 'light');
  }

  private onKill(enemy: Enemy): void {
    this.kills++;
    this.context.vfx.sparkBurst(enemy.position.x, 0.6, enemy.position.z, 0, DEATH_SPARKS, enemy.definition.color);
    this.context.onKill(enemy);
  }

  /** Con gần nhất đang chạm vào người chơi và đã nghỉ xong thì gây sát thương. */
  private resolveContact(): void {
    const { player, enemies } = this.context;
    const { contactMargin } = HORDE_COMBAT;
    const count = this.queryNear(player.preset.radius + contactMargin);
    let attacker: Enemy | null = null;
    let nearest = player.preset.radius + contactMargin;
    for (let i = 0; i < count; i++) {
      const enemy = enemies.active[this.found[i]];
      if (!enemy.canAttack) continue;
      const gap = Math.hypot(enemy.position.x - player.position.x, enemy.position.z - player.position.z) - enemy.radius;
      if (gap > nearest) continue;
      nearest = gap;
      attacker = enemy;
    }
    if (!attacker) return;

    const { contactDamage, contactKnockback } = attacker.definition;
    const result = this.hitPlayer({
      damage: contactDamage * attacker.damageScale,
      knockback: contactKnockback,
      directionX: player.position.x - attacker.position.x || attacker.facing * 0.01,
      directionZ: player.position.z - attacker.position.z,
    });
    if (result !== 'IGNORED') attacker.startAttackCooldown();
  }

  /** Mọi đòn của bầy quái lên người chơi: tính thời gian nghỉ của cả bầy, và dội lại khi bị đỡ. */
  hitPlayer(hit: IncomingHit): HitResult {
    const { player } = this.context;
    const result = player.receiveHit(hit);
    if (result === 'IGNORED') return result;
    if (result === 'HIT') {
      this.grace = HORDE_COMBAT.hitGrace;
      return result;
    }
    // Đỡ trúng: trận bát quái dội lại, hất văng và làm choáng cả đám đứng quanh.
    this.grace = HORDE_COMBAT.blockGrace;
    const parry = result === 'PERFECT_BLOCK' ? HORDE_COMBAT.perfectParry : HORDE_COMBAT.parry;
    this.strike({
      reach: parry.radius,
      halfArc: Math.PI,
      damage: 0,
      knockback: parry.knockback,
      color: player.preset.guardColor,
      source: null,
      stun: parry.stun,
    });
    return result;
  }
}
