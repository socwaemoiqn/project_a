import * as THREE from 'three';
import {
  ANIMATION_TIMING,
  CHARACTER_PRESETS,
  DEBUG_HIT,
  type CharacterPreset,
  type CharacterState,
  type CharacterSubState,
  type PresetId,
  type TriggerAction,
} from '../../data/characterConfig';
import type { AssetRegistry } from '../core/AssetRegistry';
import type { CharacterIntent } from '../core/InputManager';
import { CharacterAnimator } from './CharacterAnimator';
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

export type HitResult = 'HIT' | 'BLOCK_IMPACT' | 'IGNORED';

/** Các phản ứng phía game. Engine nối chúng với VFX, âm thanh, camera và UI. */
export interface CharacterHooks {
  onAttack(step: 0 | 1): void;
  onSkill(): void;
  onFootstep(foot: -1 | 1): void;
  onStateChange(state: CharacterState, subState: CharacterSubState, previous: CharacterState): void;
  onComboChange(count: number): void;
  onHpChange(hp: number, maxHp: number): void;
  /** `damage` là sát thương thật sau khi trừ phần đỡ được. */
  onHit(result: Exclude<HitResult, 'IGNORED'>, hit: IncomingHit, damage: number): void;
}

/** Thời gian nút MOVE và BLOCK của inspector giữ trạng thái, tính bằng giây. */
const FORCED_MOVE_TIME = 1.2;
const FORCED_BLOCK_TIME = 1.2;
const KNOCKBACK_DAMPING = 9;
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

  private config: CharacterPreset;
  private hp: number;
  private invulnerable = 0;
  private attackBuffer = 0;
  private skillBuffer = 0;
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
  ) {
    this.config = CHARACTER_PRESETS[preset];
    this.hp = this.config.maxHp;
    this.rig = new ModularCharacterRig(assets, preset);
    this.position = this.rig.root.position;
    this.animator = new CharacterAnimator({
      onHitFrame: (step) => hooks.onAttack(step),
      onSkillRelease: () => hooks.onSkill(),
      onFootstep: (foot) => hooks.onFootstep(foot),
      onStateChange: (state, sub, previous) => hooks.onStateChange(state, sub, previous),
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

  /** Đổi ngoại hình và chỉ số. Hồi đầy HP và về IDLE. */
  setPreset(preset: PresetId): void {
    this.config = CHARACTER_PRESETS[preset];
    this.rig.setPreset(preset);
    this.clearForced();
    this.animator.reset();
    this.setHp(this.config.maxHp);
  }

  /** Áp một đòn đánh lên nhân vật này. Đây là cửa vào duy nhất của mọi sát thương. */
  receiveHit(hit: IncomingHit): HitResult {
    if (this.invulnerable > 0) return 'IGNORED';
    const result = this.animator.takeHit();
    const isBlocked = result === 'BLOCK_IMPACT';
    const damage = isBlocked ? hit.damage * (1 - this.config.blockReduction) : hit.damage;
    const length = Math.hypot(hit.directionX, hit.directionZ) || 1;
    const push = hit.knockback * (isBlocked ? 0.35 : 1);
    this.knockback.set((hit.directionX / length) * push, (hit.directionZ / length) * push);
    if (!isBlocked) {
      this.invulnerable = this.config.iFrames;
      this.attackBuffer = this.skillBuffer = 0;
      this.rig.flash();
    }
    // Quy tắc của sandbox: chưa có trạng thái chết, nên cạn máu thì đầy lại.
    const next = this.hp - damage;
    this.setHp(next > 0 ? next : this.config.maxHp);
    this.hooks.onHit(result, hit, damage);
    return result;
  }

  /** Chạy một trạng thái theo yêu cầu (inspector). Quy tắc ưu tiên thông thường vẫn áp dụng. */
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
        this.skillBuffer = ANIMATION_TIMING.inputBuffer;
        break;
      case 'BLOCK':
        this.forcedBlock = FORCED_BLOCK_TIME;
        break;
      case 'HIT':
        this.forcedBlock = 0;
        if (this.animator.state === 'BLOCK') this.animator.reset();
        this.receiveDebugHit();
        break;
      case 'BLOCK_IMPACT':
        this.forcedBlock = FORCED_BLOCK_TIME;
        this.animator.setBlocking(true);
        if (this.animator.state === 'BLOCK') {
          this.invulnerable = 0;
          this.receiveDebugHit();
        }
        break;
    }
  }

  update(dt: number, camera: THREE.Camera): void {
    this.invulnerable = Math.max(0, this.invulnerable - dt);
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

    const maxSpeed = this.config.moveSpeed * this.moveFactor(state);
    const response = 1 - Math.exp(-16 * dt);
    this.velocity.x += (moveX * maxSpeed - this.velocity.x) * response;
    this.velocity.y += (moveZ * maxSpeed - this.velocity.y) * response;
    this.position.x += (this.velocity.x + this.knockback.x) * dt;
    this.position.z += (this.velocity.y + this.knockback.y) * dt;
    this.knockback.multiplyScalar(Math.exp(-KNOCKBACK_DAMPING * dt));
    this.world.resolveCircle(this.position, this.config.radius);

    const speed = this.velocity.length();
    const sideways = speed > 0.01 ? Math.abs(this.velocity.x) / speed : 0;
    this.animator.sheet = this.rig.sheetData;
    this.animator.update(dt, Math.min(1, speed / this.config.moveSpeed), sideways);
    this.rig.setGlow(this.animator.channel, this.config.weapon.skill.color);
    this.rig.applyPose(this.animator.pose);
    this.rig.setSheetFrame(this.animator.spriteFrame);
    this.rig.update(dt, camera);
  }

  dispose(): void {
    this.rig.dispose();
  }

  private readActions(dt: number): void {
    if (this.intent.consume('hit')) this.receiveDebugHit();
    if (this.intent.consume('attack')) this.attackBuffer = ANIMATION_TIMING.inputBuffer;
    if (this.intent.consume('skill')) this.skillBuffer = ANIMATION_TIMING.inputBuffer;

    this.forcedBlock = Math.max(0, this.forcedBlock - dt);
    this.animator.setBlocking(this.intent.blockHeld || this.forcedBlock > 0);

    if (this.skillBuffer > 0 && this.animator.requestCast()) {
      this.skillBuffer = 0;
      this.face(this.intent.moveX, AIM_DEADZONE);
    }
    if (this.attackBuffer > 0 && this.animator.requestAttack()) {
      this.attackBuffer = 0;
      this.face(this.intent.moveX, AIM_DEADZONE);
    }
    this.skillBuffer -= dt;
    this.attackBuffer -= dt;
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

  /** Đòn thử đến từ phía trước, nên nhân vật bị đẩy lùi về sau. */
  private receiveDebugHit(): void {
    this.receiveHit({ ...DEBUG_HIT, directionX: -this.facing, directionZ: 0 });
  }

  private clearForced(): void {
    this.forcedMove = this.forcedBlock = this.attackBuffer = this.skillBuffer = 0;
  }

  private setHp(hp: number): void {
    this.hp = hp;
    this.hooks.onHpChange(hp, this.config.maxHp);
  }
}
