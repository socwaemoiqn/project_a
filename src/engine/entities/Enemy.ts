import * as THREE from 'three';
import { ENEMIES, HORDE, HORDE_COMBAT, type EnemyDefinition, type EnemyId, type EnemySpecial } from '../../data/enemies';
import type { IncomingHit } from '../character/CharacterController';
import type { Poolable } from '../core/ObjectPool';
import type { CombatTarget } from '../systems/CombatSystem';
import type { PowerScale } from '../systems/DifficultySystem';

const KNOCKBACK_DAMPING = 7;
const FLASH_TIME = 0.12;
const DEATH_TIME = 0.38;
const LUNGE_TIME = 0.28;
/** Từ phần này của thời gian lấy đà, Thạch Ma nhảy lên. Chạm đất đúng lúc đòn nổ. */
const SLAM_JUMP = 0.72;
/** Khoảng cách ngang tối thiểu để đổi hướng mặt, tránh lật qua lật lại khi đứng thẳng trên dưới người chơi. */
const FACING_DEADZONE = 0.2;
/** Tốc độ bẻ lái. Lớn hơn thì đổi hướng gắt hơn. */
const STEER_RESPONSE = 7;

/**
 * Một con quái trong bầy: di chuyển, nhận đòn và chết. Không sở hữu mesh; `EnemyRenderer` đọc các trường
 * hiển thị (`frameTime`, `lift`, `roll`, `squash`, `flash`, `dissolve`) và vẽ cả bầy bằng instancing. Được dùng lại qua
 * `ObjectPool`, nên `spawn` phải đặt lại mọi trường.
 */
export class Enemy implements CombatTarget, Poolable {
  poolIndex = -1;
  readonly position = new THREE.Vector3();
  id: EnemyId = 'am_hon';
  definition: EnemyDefinition = ENEMIES.am_hon;
  /** Đã vào trong sân. Từ lúc này quái bị tường giữ lại như người chơi. */
  isInside = false;

  /** Bị đồng loại phía trước chắn đến mức nào, 0..1. `SpawnSystem` tính lại mỗi frame, dùng cho bước sau. */
  crowding = 0;

  facing: 1 | -1 = 1;
  frameTime = 0;
  /** Độ cao của bàn chân so với mặt sàn. */
  lift = 0;
  /** Độ nghiêng, radian. Dương là chúi về phía hướng mặt. */
  roll = 0;
  /** Bị ép dẹt bao nhiêu, 0..1. */
  squash = 0;
  /** Dương là nháy trắng khi trúng đòn, âm là ánh đỏ khi lấy đà ra đòn riêng. */
  flash = 0;
  /** Phần hình đã tan biến, 0..1. */
  dissolve = 0;

  /** Đòn riêng đang ở bước nào. `EnemyAttackSystem` điều khiển, xem `EnemyDefinition.special`. */
  specialPhase: 'NONE' | 'WINDUP' | 'ACTIVE' = 'NONE';
  specialTime = 0;
  /** Hướng và gốc của đòn riêng, khoá từ lúc bắt đầu lấy đà. */
  aimX = 1;
  aimZ = 0;
  aimOriginX = 0;
  aimOriginZ = 0;

  /** Nhân với mọi sát thương con này gây ra. Khoá từ lúc sinh ra. */
  damageScale = 1;

  private specialCooldown = 0;
  private hp = 0;
  private stunTime = 0;
  private attackCooldown = 0;
  private flashTime = 0;
  private lungeTime = 0;
  /** Âm khi còn sống, ngược lại là số giây kể từ lúc chết. */
  private deathTime = -1;
  private phase = 0;
  private readonly velocity = new THREE.Vector2();
  private readonly knockback = new THREE.Vector2();
  /** Hướng lách khi bị cột chặn chính diện. */
  private detour: 1 | -1 = 1;

  get radius(): number {
    return this.definition.radius;
  }
  get isAlive(): boolean {
    return this.deathTime < 0;
  }
  /** Hiệu ứng chết đã xong, có thể trả về pool. */
  get isGone(): boolean {
    return this.deathTime >= DEATH_TIME;
  }
  get canAttack(): boolean {
    return this.isAlive && this.stunTime <= 0 && this.attackCooldown <= 0 && this.specialPhase === 'NONE';
  }
  get canUseSpecial(): boolean {
    return this.canAttack && this.isInside && this.specialCooldown <= 0;
  }
  /** Đang lao trên không: không chen với đồng loại và không bị người chơi đẩy ra. */
  get isPouncing(): boolean {
    return this.specialPhase === 'ACTIVE';
  }

  spawn(id: EnemyId, x: number, z: number, scale: Readonly<PowerScale>): void {
    this.id = id;
    this.definition = ENEMIES[id];
    this.position.set(x, 0, z);
    this.isInside = false;
    this.crowding = 0;
    this.facing = x > 0 ? -1 : 1;
    this.phase = Math.random() * Math.PI * 2;
    this.frameTime = Math.random() * 4;
    this.lift = this.definition.hover;
    this.roll = this.squash = this.flash = this.dissolve = 0;
    this.hp = this.definition.maxHp * scale.hp;
    this.damageScale = scale.damage;
    this.stunTime = this.attackCooldown = this.flashTime = this.lungeTime = 0;
    this.deathTime = -1;
    this.specialPhase = 'NONE';
    this.specialTime = 0;
    // Lệch nhau ngẫu nhiên, để cả tốp không sẵn sàng cùng lúc.
    this.specialCooldown = (this.definition.special?.cooldown ?? 0) * Math.random();
    this.velocity.set(0, 0);
    this.knockback.set(0, 0);
    this.detour = Math.random() < 0.5 ? 1 : -1;
  }

  receiveHit(hit: IncomingHit): boolean {
    if (!this.isAlive) return false;
    this.hp -= hit.damage;
    this.flashTime = FLASH_TIME;
    this.stun(HORDE_COMBAT.stagger);
    const length = Math.hypot(hit.directionX, hit.directionZ);
    const push = hit.knockback * (1 - this.definition.knockbackResistance);
    // Trùng vị trí với nguồn đòn thì không có hướng; văng về phía sau lưng.
    this.knockback.set(
      length > 0.001 ? (hit.directionX / length) * push : -this.facing * push,
      length > 0.001 ? (hit.directionZ / length) * push : 0,
    );
    if (this.hp <= 0) this.vanish();
    return true;
  }

  /** Làm choáng ít nhất `seconds` giây: đứng khựng và không gây sát thương. */
  stun(seconds: number): void {
    this.stunTime = Math.max(this.stunTime, seconds);
    const { special } = this.definition;
    if (special && this.specialPhase !== 'NONE' && seconds >= special.breakStun) this.endSpecial();
  }

  /** Bắt đầu lấy đà. Hướng và gốc của đòn khoá từ đây. */
  beginSpecial(targetX: number, targetZ: number): void {
    const dx = targetX - this.position.x;
    const dz = targetZ - this.position.z;
    const length = Math.hypot(dx, dz);
    this.aimX = length > 0.001 ? dx / length : this.facing;
    this.aimZ = length > 0.001 ? dz / length : 0;
    this.aimOriginX = this.position.x;
    this.aimOriginZ = this.position.z;
    if (Math.abs(dx) > FACING_DEADZONE) this.facing = dx > 0 ? 1 : -1;
    this.specialPhase = 'WINDUP';
    this.specialTime = 0;
  }

  /** Lấy đà xong, bắt đầu lao tới. */
  launch(): void {
    this.specialPhase = 'ACTIVE';
    this.specialTime = 0;
  }

  /** Kết thúc hoặc ngắt đòn riêng, rồi bắt đầu hồi. */
  endSpecial(): void {
    this.specialPhase = 'NONE';
    this.specialTime = 0;
    this.specialCooldown = this.definition.special?.cooldown ?? 0;
  }

  /** Tan biến, dù còn máu hay không. */
  vanish(): void {
    if (this.isAlive) this.deathTime = 0;
  }

  /** Vừa chạm trúng người chơi: chồm tới và bắt đầu nghỉ. */
  startAttackCooldown(): void {
    this.attackCooldown = this.definition.attackInterval;
    this.lungeTime = LUNGE_TIME;
  }

  /**
   * Đi thẳng tới mục tiêu. Tách bầy và va chạm với sân do `SpawnSystem` xử lý sau bước này.
   * @param reach khoảng cách tâm đến tâm mà quái dừng lại
   */
  steer(dt: number, targetX: number, targetZ: number, reach: number): void {
    this.stunTime = Math.max(0, this.stunTime - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    const dx = targetX - this.position.x;
    const dz = targetZ - this.position.z;
    const distance = Math.hypot(dx, dz);
    const canMove = this.isAlive && this.stunTime <= 0 && this.specialPhase === 'NONE';
    const { special } = this.definition;
    if (this.isAlive && this.isPouncing && special?.kind === 'pounce') {
      this.velocity.set(this.aimX * special.speed, this.aimZ * special.speed);
      this.position.x += this.velocity.x * dt;
      this.position.z += this.velocity.y * dt;
      this.knockback.set(0, 0);
      return;
    }

    let speed = 0;
    if (canMove && distance > reach) {
      speed = this.definition.moveSpeed * (this.isInside ? 1 : HORDE.approachBoost);
      speed *= 1 - HORDE.queueSlowdown * this.crowding;
    }
    const response = 1 - Math.exp(-STEER_RESPONSE * dt);
    const scale = distance > 0.001 ? speed / distance : 0;
    this.velocity.x += (dx * scale - this.velocity.x) * response;
    this.velocity.y += (dz * scale - this.velocity.y) * response;
    if (!canMove) this.velocity.set(0, 0);
    this.position.x += (this.velocity.x + this.knockback.x) * dt;
    this.position.z += (this.velocity.y + this.knockback.y) * dt;
    this.knockback.multiplyScalar(Math.exp(-KNOCKBACK_DAMPING * dt));
    if (canMove && Math.abs(dx) > FACING_DEADZONE) this.facing = dx > 0 ? 1 : -1;
  }

  /**
   * Lách dọc theo mặt vật cản vừa đẩy quái ra, để không kẹt sau cột.
   * @param normalX,normalZ vector đẩy ra khỏi vật cản, độ dài bất kỳ
   */
  slideAlong(dt: number, normalX: number, normalZ: number): void {
    const length = Math.hypot(normalX, normalZ);
    if (length < 1e-5 || this.stunTime > 0 || this.specialPhase !== 'NONE') return;
    const tangentX = -normalZ / length;
    const tangentZ = normalX / length;
    const along = tangentX * this.velocity.x + tangentZ * this.velocity.y;
    // Đang trượt rõ về một phía thì giữ phía đó; đâm thẳng vào cột thì theo hướng lách đã chọn.
    if (Math.abs(along) > this.definition.moveSpeed * 0.3) this.detour = along > 0 ? 1 : -1;
    const step = this.definition.moveSpeed * dt * this.detour;
    this.position.x += tangentX * step;
    this.position.z += tangentZ * step;
  }

  /** Lấy đà thì thu mình và ửng đỏ. Yêu Lang bật lên khi lao, Thạch Ma nhảy lên ngay trước khi dậm xuống. */
  private poseSpecial(special: EnemySpecial): void {
    if (this.isPouncing) {
      const t = special.kind === 'pounce' ? Math.min(1, (this.specialTime * special.speed) / special.distance) : 1;
      this.lift += Math.sin(t * Math.PI) * 0.5;
      this.roll += 0.3 * (1 - t * 2);
      return;
    }
    const t = Math.min(1, this.specialTime / special.windup);
    if (this.flash === 0) this.flash = -0.25 - 0.35 * t;
    if (special.kind === 'slam' && t > SLAM_JUMP) {
      this.lift += Math.sin(((t - SLAM_JUMP) / (1 - SLAM_JUMP)) * Math.PI) * 0.7;
      return;
    }
    this.squash += 0.16 * Math.min(1, t * 3);
    this.roll -= 0.12 * Math.min(1, t * 3);
  }

  /** @param ground độ cao quái phải nhấc chân lên, ví dụ khi nhảy qua tường */
  updateVisuals(dt: number, ground: number): void {
    const { hover, moveSpeed, animationFps } = this.definition;
    const pace = Math.min(1.6, this.velocity.length() / moveSpeed);
    this.frameTime += dt * animationFps * (this.isAlive ? 0.35 + 0.65 * pace : 0);
    this.phase += dt * 3;
    this.flashTime = Math.max(0, this.flashTime - dt);
    this.lungeTime = Math.max(0, this.lungeTime - dt);

    const lunge = Math.sin((this.lungeTime / LUNGE_TIME) * Math.PI);
    const recoil = Math.min(1, this.flashTime / FLASH_TIME);
    this.lift = ground + (hover > 0 ? hover + Math.sin(this.phase) * 0.07 : 0) + lunge * 0.12;
    this.roll = lunge * 0.35 - recoil * 0.22;
    this.squash = recoil * 0.18;
    this.flash = this.flashTime > 0 ? 0.85 : 0;
    const { special } = this.definition;
    if (this.isAlive && special && this.specialPhase !== 'NONE') this.poseSpecial(special);
    if (!this.isAlive) {
      this.deathTime += dt;
      const t = Math.min(1, this.deathTime / DEATH_TIME);
      this.dissolve = t;
      this.lift += t * 0.35;
      this.squash = -t * 0.2; // Kéo dài lên khi tan thành khói.
    }
  }
}
