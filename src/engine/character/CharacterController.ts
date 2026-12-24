import * as THREE from 'three';
import {
  ANIMATION_TIMING,
  CHARACTER_PRESETS,
  DASH,
  DEBUG_HIT,
  GUARD,
  type CharacterPreset,
  type CharacterState,
  type CharacterSubState,
  type PresetId,
  type TriggerAction,
} from '../../data/characterConfig';
import { BAGUA_STRIKE } from '../../data/baguaStrike';
import { DRAGON_PALM } from '../../data/dragonPalm';
import type { SpecialSkillId } from '../../data/skills';
import type { AssetRegistry } from '../core/AssetRegistry';
import type { CharacterIntent } from '../core/InputManager';
import { CharacterAnimator, type CastKind } from './CharacterAnimator';
import { ModularCharacterRig } from './ModularCharacterRig';

/** Va chạm với thế giới, dùng cho mọi thứ biết đi. `ArenaBuilder` triển khai interface này. */
export interface CollisionWorld {
  /** Đẩy một hình tròn ra khỏi vật cản, sửa trực tiếp trên `position`. */
  resolveCircle(position: THREE.Vector3, radius: number): void;
}

export interface IncomingHit {
  damage: number;
  /** Hướng nạn nhân bị đẩy trên mặt sàn. Bên nhận tự chuẩn hoá. */
  directionX: number;
  directionZ: number;
  knockback: number;
}

/** `PERFECT_BLOCK` là đỡ đúng lúc vừa dựng trận; animation vẫn là BLOCK_IMPACT. */
export type HitResult = 'HIT' | 'BLOCK_IMPACT' | 'PERFECT_BLOCK' | 'IGNORED';

/** Hệ số nhân lấy từ `StatSheet`, gốc là 1. Bên ngoài giữ object này và gọi `refreshModifiers` sau khi đổi. */
export interface CharacterModifiers {
  readonly moveSpeed: number;
  readonly maxHp: number;
  readonly cooldown: number;
}

/** Các phản ứng phía game. Engine nối chúng với VFX, âm thanh, camera và UI. */
export interface CharacterHooks {
  onAttack(step: 0 | 1): void;
  /** Vừa bắt đầu vận một chiêu. */
  onCast(kind: CastKind): void;
  onSlam(): void;
  /** Giáng Long Chưởng vừa đẩy ra, theo hướng đã chuẩn hoá trên mặt sàn. */
  onDragonPalm(aimX: number, aimZ: number): void;
  /** Bát Hoang Lục Hợp đã vận xong: bên ngoài dời nhân vật bằng `blinkTo`, rồi gọi `finishBagua`. */
  onBaguaStart(): void;
  /** Vừa nện xuống tâm trận bát quái. */
  onBaguaBlast(): void;
  /** Vừa bắt đầu lướt. */
  onDash(): void;
  onFootstep(foot: -1 | 1): void;
  onStateChange(state: CharacterState, subState: CharacterSubState, previous: CharacterState): void;
  onComboChange(count: number): void;
  onHpChange(hp: number, maxHp: number): void;
  /** `damage` là sát thương thật sau khi trừ phần đỡ được. */
  onHit(result: Exclude<HitResult, 'IGNORED'>, hit: IncomingHit, damage: number): void;
  /** Linh lực vừa cạn, trận hộ thân vỡ. */
  onGuardBreak(): void;
  /** Vừa cạn máu. Từ đây không nhận sát thương và không hồi máu nữa, cho tới khi `setPreset`. */
  onDeath(): void;
}

/** Thời gian nút MOVE và BLOCK của inspector giữ trạng thái, tính bằng giây. */
const FORCED_MOVE_TIME = 1.2;
const FORCED_BLOCK_TIME = 1.2;
const KNOCKBACK_DAMPING = 9;
/** Quãng lướt được chia thành các bước không dài hơn mức này, để không xuyên qua cột. */
const DASH_STEP = 0.2;
/** Input ngang phải vượt mức này mới đổi hướng mặt, để đi gần thẳng lên xuống không bị lật qua lật lại. */
const FACING_DEADZONE = 0.2;
/** Mức nhỏ hơn dùng đúng lúc ra đòn hoặc tung chiêu, vì khi đó hướng ngang là chủ ý ngắm. */
const AIM_DEADZONE = 0.05;

/**
 * Biến ý định thành chuyển động, chiến đấu và animation cho một nhân vật. Bất kỳ
 * {@link CharacterIntent} nào cũng điều khiển được, nên người chơi và AI sau này dùng chung lớp này.
 */
export class CharacterController {
  readonly rig: ModularCharacterRig;
  readonly animator: CharacterAnimator;
  /** Vị trí trên sàn. Chính là vector của `rig.root.position`, không phải bản sao. */
  readonly position: THREE.Vector3;
  /** Chế độ thử: cạn máu thì đầy lại chứ không chết. */
  isImmortal = false;

  private config: CharacterPreset;
  private hp: number;
  /** HP tối đa ở lần `refreshModifiers` trước, để biết vừa tăng bao nhiêu. */
  private lastMaxHp: number;
  private invulnerable = 0;
  private attackBuffer = 0;
  private slamBuffer = 0;
  /** Số giây còn lại trước khi tung chiêu được lần nữa. */
  private cooldown = 0;
  private dragonBuffer = 0;
  private dragonRest = 0;
  private baguaBuffer = 0;
  private baguaRest = 0;
  /** Đang dịch chuyển quanh trận bát quái. Không nhận sát thương cho tới `finishBagua`. */
  private isBlinking = false;
  private dashBuffer = 0;
  /** Số giây còn lại của cú lướt đang diễn ra. */
  private dashTime = 0;
  private dashRest = 0;
  private readonly dashDirection = new THREE.Vector2();
  private spirit: number = GUARD.max;
  private isBroken = false;
  /** Số giây kể từ lúc dựng trận. Infinity khi lần dựng này không được tính đỡ hoàn hảo. */
  private blockAge = Infinity;
  /** Số giây kể từ lúc hạ trận. */
  private restTime = Infinity;
  private forcedMove = 0;
  private forcedBlock = 0;
  private readonly velocity = new THREE.Vector2();
  private readonly knockback = new THREE.Vector2();

  constructor(
    assets: AssetRegistry,
    preset: PresetId,
    private readonly intent: CharacterIntent,
    private readonly world: CollisionWorld,
    private readonly hooks: CharacterHooks,
    private readonly modifiers: CharacterModifiers,
    /** False thì bấm phím của kỹ năng đặc biệt đó không có tác dụng. */
    private readonly canUse: (id: SpecialSkillId) => boolean,
  ) {
    this.config = CHARACTER_PRESETS[preset];
    this.hp = this.lastMaxHp = this.maxHp;
    this.rig = new ModularCharacterRig(assets, preset);
    this.position = this.rig.root.position;
    this.animator = new CharacterAnimator({
      onHitFrame: (step) => hooks.onAttack(step),
      onCastHold: () => {
        this.baguaRest = BAGUA_STRIKE.cooldown * this.modifiers.cooldown;
        this.isBlinking = true;
        this.velocity.set(0, 0);
        this.knockback.set(0, 0);
        hooks.onBaguaStart();
      },
      onSkillRelease: (kind) => {
        if (kind === 'bagua') {
          hooks.onBaguaBlast();
          return;
        }
        if (kind === 'palm') {
          this.releaseDragon();
          return;
        }
        this.cooldown = this.slamDuration;
        hooks.onSlam();
      },
      onFootstep: (foot) => hooks.onFootstep(foot),
      onStateChange: (state, sub, previous) => {
        if (state !== 'CAST_SKILL') this.isBlinking = false;
        if (state === 'BLOCK' && previous !== 'BLOCK') this.blockAge = this.restTime >= GUARD.perfectRearm ? 0 : Infinity;
        else if (previous === 'BLOCK' && state !== 'BLOCK') this.restTime = 0;
        hooks.onStateChange(state, sub, previous);
      },
      onComboChange: (count) => hooks.onComboChange(count),
    });
  }

  get preset(): CharacterPreset {
    return this.config;
  }
  get facing(): 1 | -1 {
    return this.rig.facing;
  }
  get currentHp(): number {
    return this.hp;
  }
  get isDead(): boolean {
    return this.hp <= 0;
  }
  get maxHp(): number {
    return Math.round(this.config.maxHp * this.modifiers.maxHp);
  }
  /** Tốc độ di chuyển tối đa sau khi tính tu vi. */
  private get topSpeed(): number {
    return this.config.moveSpeed * this.modifiers.moveSpeed;
  }
  private get slamDuration(): number {
    return this.config.weapon.slam.cooldown * this.modifiers.cooldown;
  }

  /** Màu của chiêu đang vận. */
  get castColor(): number {
    switch (this.animator.castKind) {
      case 'palm':
        return DRAGON_PALM.color;
      case 'bagua':
        return BAGUA_STRIKE.color;
      case 'slam':
        return this.config.weapon.slam.color;
    }
  }

  /** Số giây còn lại của hồi chiêu, 0 là sẵn sàng. */
  get slamCooldown(): number {
    return this.cooldown;
  }
  /** Phần hồi chiêu còn lại, 0..1. */
  get slamCooldownRatio(): number {
    return Math.min(1, this.cooldown / this.slamDuration);
  }
  /** Hồi chiêu của Giáng Long Chưởng: số giây còn lại, và phần còn lại 0..1. */
  get dragonCooldown(): number {
    return this.dragonRest;
  }
  get dragonCooldownRatio(): number {
    return Math.min(1, this.dragonRest / (DRAGON_PALM.cooldown * this.modifiers.cooldown));
  }
  /** Hồi chiêu của Bát Hoang Lục Hợp: số giây còn lại, và phần còn lại 0..1. */
  get baguaCooldown(): number {
    return this.baguaRest;
  }
  get baguaCooldownRatio(): number {
    return Math.min(1, this.baguaRest / (BAGUA_STRIKE.cooldown * this.modifiers.cooldown));
  }
  /** Đang thi triển Bát Hoang Lục Hợp, từ lúc vận chiêu tới lúc đứng dậy. */
  get isCastingBagua(): boolean {
    return this.animator.state === 'CAST_SKILL' && this.animator.castKind === 'bagua';
  }
  /** Đang tung chiêu đặc biệt: trúng đòn vẫn mất máu nhưng không khựng và không bị đẩy lùi. */
  private get isUnstoppable(): boolean {
    return this.animator.state === 'CAST_SKILL' && this.animator.castKind !== 'slam';
  }
  /** Số giây còn lại trước khi lướt được lần nữa. */
  get dashCooldown(): number {
    return this.dashRest;
  }
  get isDashing(): boolean {
    return this.dashTime > 0;
  }
  /** Linh lực còn lại của trận hộ thân, 0..1. */
  get guardRatio(): number {
    return this.spirit / GUARD.max;
  }
  /** Trận đã vỡ và chưa dựng lại được. */
  get isGuardBroken(): boolean {
    return this.isBroken;
  }

  /** Đổi ngoại hình và chỉ số. Hồi đầy HP, linh lực và chiêu, bỏ mọi đà đang có, rồi về IDLE. */
  setPreset(preset: PresetId): void {
    this.config = CHARACTER_PRESETS[preset];
    this.rig.setPreset(preset);
    this.clearForced();
    this.animator.reset();
    this.cooldown = this.dragonRest = this.baguaRest = this.dashRest = this.dashTime = 0;
    this.invulnerable = 0;
    this.isBlinking = false;
    this.velocity.set(0, 0);
    this.knockback.set(0, 0);
    this.refillGuard();
    this.lastMaxHp = this.maxHp;
    this.setHp(this.maxHp);
  }

  /** Gọi sau khi đổi một nguồn chỉ số. HP tối đa tăng bao nhiêu thì hồi bấy nhiêu. */
  refreshModifiers(): void {
    const gained = this.maxHp - this.lastMaxHp;
    this.lastMaxHp = this.maxHp;
    this.setHp(Math.min(this.maxHp, this.hp + Math.max(0, gained)));
  }

  /**
   * @param ratio phần HP tối đa được hồi, 0..1
   * @returns số HP thật sự hồi được, 0 khi máu đang đầy
   */
  heal(ratio: number): number {
    if (this.isDead) return 0;
    const gained = Math.min(this.maxHp - this.hp, this.maxHp * ratio);
    if (gained > 0) this.setHp(this.hp + gained);
    return gained;
  }

  /**
   * Dịch chuyển tức thì tới một điểm trên sàn, quay mặt về phía `lookX`. Rơi vào cột thì bị đẩy ra cạnh cột.
   */
  blinkTo(x: number, z: number, lookX: number): void {
    this.position.set(x, 0, z);
    this.world.resolveCircle(this.position, this.config.radius);
    this.face(lookX - x, AIM_DEADZONE);
  }

  /** Hết phần dịch chuyển của Bát Hoang Lục Hợp: nện xuống ngay tại chỗ đang đứng. */
  finishBagua(): void {
    this.isBlinking = false;
    this.invulnerable = Math.max(this.invulnerable, BAGUA_STRIKE.invulnerable);
    this.animator.releaseHold();
  }

  /** Áp một đòn đánh lên nhân vật này. Đây là cửa vào duy nhất của mọi sát thương. */
  receiveHit(hit: IncomingHit): HitResult {
    if (this.invulnerable > 0 || this.isBlinking || this.isDead) return 'IGNORED';
    const isArmored = this.isUnstoppable;
    const isBlocked = !isArmored && this.animator.takeHit() === 'BLOCK_IMPACT';
    const isPerfect = isBlocked && this.blockAge <= GUARD.perfectWindow;
    const result = isPerfect ? 'PERFECT_BLOCK' : isBlocked ? 'BLOCK_IMPACT' : 'HIT';
    const damage = isPerfect ? 0 : isBlocked ? hit.damage * (1 - this.config.blockReduction) : hit.damage;
    const length = Math.hypot(hit.directionX, hit.directionZ) || 1;
    const push = isArmored ? 0 : hit.knockback * (isBlocked ? 0.35 : 1);
    this.knockback.set((hit.directionX / length) * push, (hit.directionZ / length) * push);
    if (!isBlocked) {
      this.invulnerable = this.config.iFrames;
      this.attackBuffer = this.slamBuffer = this.dragonBuffer = this.baguaBuffer = this.dashBuffer = 0;
      this.rig.flash();
    }
    // Mỗi lần dựng trận chỉ có một cú đỡ hoàn hảo.
    if (isPerfect) this.blockAge = Infinity;
    const next = this.hp - damage;
    this.setHp(next > 0 ? next : this.isImmortal ? this.maxHp : 0);
    this.hooks.onHit(result, hit, damage);
    if (this.isDead) {
      // Ngã xuống thì chiêu đang vận cũng phải dừng, để không tung ra sau khi chết.
      if (isArmored) this.animator.takeHit();
      this.hooks.onDeath();
      return result;
    }
    if (result === 'BLOCK_IMPACT') this.drainGuard(GUARD.hitCost + hit.damage * GUARD.hitCostPerDamage);
    return result;
  }

  /** Chạy một trạng thái theo yêu cầu (inspector). Quy tắc ưu tiên vẫn áp dụng, còn hồi chiêu và linh lực thì bỏ qua. */
  trigger(action: TriggerAction): void {
    switch (action) {
      case 'IDLE':
        this.clearForced();
        this.velocity.set(0, 0);
        this.animator.reset();
        break;
      case 'MOVE':
        this.forcedBlock = 0;
        this.forcedMove = FORCED_MOVE_TIME;
        break;
      case 'ATTACK':
        this.forcedBlock = 0;
        this.attackBuffer = ANIMATION_TIMING.inputBuffer;
        break;
      case 'CAST_SKILL':
        this.cooldown = 0;
        this.slamBuffer = ANIMATION_TIMING.inputBuffer;
        break;
      case 'BLOCK':
        this.refillGuard();
        this.forcedBlock = FORCED_BLOCK_TIME;
        break;
      case 'HIT':
        this.forcedBlock = 0;
        if (this.animator.state === 'BLOCK') this.animator.reset();
        this.receiveDebugHit();
        break;
      case 'BLOCK_IMPACT':
        this.refillGuard();
        this.forcedBlock = FORCED_BLOCK_TIME;
        this.animator.setBlocking(true);
        if (this.animator.state === 'BLOCK') {
          this.blockAge = Infinity;
          this.invulnerable = 0;
          this.receiveDebugHit();
        }
        break;
    }
  }

  update(dt: number, camera: THREE.Camera): void {
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.dragonRest = Math.max(0, this.dragonRest - dt);
    this.baguaRest = Math.max(0, this.baguaRest - dt);
    this.dashRest = Math.max(0, this.dashRest - dt);
    this.updateGuard(dt);
    this.readActions(dt);

    let moveX = this.intent.moveX;
    let moveZ = this.intent.moveZ;
    if (this.forcedMove > 0) {
      this.forcedMove -= dt;
      if (moveX === 0 && moveZ === 0) moveX = this.facing;
    }

    const { state } = this.animator;
    const isTurnLocked = state === 'ATTACK' || state === 'HIT' || state === 'CAST_SKILL';
    if (!isTurnLocked) this.face(moveX, FACING_DEADZONE);

    if (this.dashTime > 0) {
      this.advanceDash(dt);
    } else {
      const maxSpeed = this.topSpeed * this.moveFactor(state);
      const response = 1 - Math.exp(-16 * dt);
      this.velocity.x += (moveX * maxSpeed - this.velocity.x) * response;
      this.velocity.y += (moveZ * maxSpeed - this.velocity.y) * response;
      this.position.x += (this.velocity.x + this.knockback.x) * dt;
      this.position.z += (this.velocity.y + this.knockback.y) * dt;
      this.knockback.multiplyScalar(Math.exp(-KNOCKBACK_DAMPING * dt));
      this.world.resolveCircle(this.position, this.config.radius);
    }

    const speed = this.velocity.length();
    const sideways = speed > 0.01 ? Math.abs(this.velocity.x) / speed : 0;
    this.animator.sheet = this.rig.sheetData;
    this.animator.update(dt, Math.min(1, speed / this.topSpeed), sideways);
    this.rig.setGlow(this.animator.channel, this.castColor);
    this.rig.applyPose(this.animator.pose);
    this.rig.setSheetFrame(this.animator.spriteFrame);
    this.rig.update(dt, camera);
  }

  dispose(): void {
    this.rig.dispose();
  }

  private readActions(dt: number): void {
    if (this.intent.consume('attack')) this.attackBuffer = ANIMATION_TIMING.inputBuffer;
    if (this.intent.consume('slam') && this.canUse('slam')) this.slamBuffer = ANIMATION_TIMING.inputBuffer;
    if (this.intent.consume('dragon') && this.canUse('dragon')) this.dragonBuffer = ANIMATION_TIMING.inputBuffer;
    if (this.intent.consume('bagua') && this.canUse('bagua')) this.baguaBuffer = ANIMATION_TIMING.inputBuffer;
    if (this.intent.consume('dash')) this.dashBuffer = ANIMATION_TIMING.inputBuffer;
    if (this.dashBuffer > 0 && this.canDash) this.startDash();
    this.dashBuffer -= dt;

    this.forcedBlock = Math.max(0, this.forcedBlock - dt);
    // Đang lướt thì chưa làm gì khác. Lần nhấn vẫn được nhớ, nên đòn ra ngay khi lướt xong.
    if (this.dashTime > 0) {
      this.animator.setBlocking(false);
      return;
    }
    this.animator.setBlocking(!this.isBroken && (this.intent.blockHeld || this.forcedBlock > 0));

    if (this.slamBuffer > 0 && this.cooldown === 0 && this.animator.requestCast('slam')) {
      this.slamBuffer = 0;
      this.face(this.intent.moveX, AIM_DEADZONE);
      this.hooks.onCast('slam');
    }
    if (this.dragonBuffer > 0 && this.dragonRest === 0 && this.animator.requestCast('palm')) {
      this.dragonBuffer = 0;
      this.face(this.intent.moveX, AIM_DEADZONE);
      this.hooks.onCast('palm');
    }
    if (this.baguaBuffer > 0 && this.baguaRest === 0 && this.animator.requestCast('bagua')) {
      this.baguaBuffer = 0;
      this.hooks.onCast('bagua');
    }
    if ((this.attackBuffer > 0 || this.intent.attackHeld) && this.animator.requestAttack()) {
      this.attackBuffer = 0;
      this.face(this.intent.moveX, AIM_DEADZONE);
    }
    this.slamBuffer -= dt;
    this.dragonBuffer -= dt;
    this.baguaBuffer -= dt;
    this.attackBuffer -= dt;
  }

  /** Hướng chưởng chốt đúng lúc đẩy ra: theo hướng đang đi, hoặc theo hướng mặt khi đứng yên. */
  private releaseDragon(): void {
    this.dragonRest = DRAGON_PALM.cooldown * this.modifiers.cooldown;
    const { moveX, moveZ } = this.intent;
    const length = Math.hypot(moveX, moveZ);
    this.face(moveX, AIM_DEADZONE);
    if (length > 0.01) this.hooks.onDragonPalm(moveX / length, moveZ / length);
    else this.hooks.onDragonPalm(this.facing, 0);
  }

  /** Lướt ngắt được đòn chém và thế đỡ, nhưng không ngắt được chiêu và lúc đang trúng đòn. */
  private get canDash(): boolean {
    const { state } = this.animator;
    return this.dashRest === 0 && state !== 'HIT' && state !== 'CAST_SKILL';
  }

  /** Lướt theo hướng đang đi, hoặc theo hướng mặt khi đứng yên. */
  private startDash(): void {
    const { moveX, moveZ } = this.intent;
    const length = Math.hypot(moveX, moveZ);
    if (length > 0.01) this.dashDirection.set(moveX / length, moveZ / length);
    else this.dashDirection.set(this.facing, 0);
    this.animator.reset();
    this.clearForced();
    this.face(this.dashDirection.x, AIM_DEADZONE);
    this.dashTime = DASH.duration;
    this.dashRest = DASH.cooldown;
    this.invulnerable = Math.max(this.invulnerable, DASH.invulnerable);
    this.knockback.set(0, 0);
    this.hooks.onDash();
  }

  private advanceDash(dt: number): void {
    const time = Math.min(dt, this.dashTime);
    this.dashTime -= time;
    const distance = (DASH.distance / DASH.duration) * time;
    const steps = Math.ceil(distance / DASH_STEP);
    for (let i = 0; i < steps; i++) {
      this.position.x += (this.dashDirection.x * distance) / steps;
      this.position.z += (this.dashDirection.y * distance) / steps;
      this.world.resolveCircle(this.position, this.config.radius);
    }
    // Lướt xong thì chạy tiếp ngay ở tốc độ tối đa.
    this.velocity.copy(this.dashDirection).multiplyScalar(this.topSpeed);
  }

  private updateGuard(dt: number): void {
    if (this.animator.state === 'BLOCK') {
      this.blockAge += dt;
      this.drainGuard(GUARD.holdCost * dt);
      return;
    }
    this.restTime += dt;
    if (this.restTime < GUARD.regenDelay) return;
    this.spirit = Math.min(GUARD.max, this.spirit + GUARD.regen * dt);
    if (this.spirit >= GUARD.recoverAt) this.isBroken = false;
  }

  private drainGuard(amount: number): void {
    this.spirit = Math.max(0, this.spirit - amount);
    if (this.spirit > 0 || this.isBroken) return;
    this.isBroken = true;
    this.hooks.onGuardBreak();
  }

  private refillGuard(): void {
    this.spirit = GUARD.max;
    this.isBroken = false;
  }

  private face(moveX: number, deadzone: number): void {
    if (Math.abs(moveX) > deadzone) this.rig.facing = moveX > 0 ? 1 : -1;
  }

  private moveFactor(state: CharacterState): number {
    switch (state) {
      case 'ATTACK':
        return this.config.attackMoveFactor;
      case 'BLOCK':
        return this.config.blockMoveFactor;
      case 'HIT':
      case 'CAST_SKILL':
        return 0;
      default:
        return 1;
    }
  }

  /** Đòn thử đến từ phía trước, nên nhân vật bị đẩy lùi về sau. Luôn chừa lại 1 máu, không giết người chơi. */
  private receiveDebugHit(): void {
    const damage = Math.min(DEBUG_HIT.damage, Math.max(0, this.hp - 1));
    this.receiveHit({ ...DEBUG_HIT, damage, directionX: -this.facing, directionZ: 0 });
  }

  private clearForced(): void {
    this.forcedMove = this.forcedBlock = this.attackBuffer = 0;
    this.slamBuffer = this.dragonBuffer = this.baguaBuffer = this.dashBuffer = 0;
  }

  private setHp(hp: number): void {
    this.hp = hp;
    this.hooks.onHpChange(hp, this.maxHp);
  }
}
