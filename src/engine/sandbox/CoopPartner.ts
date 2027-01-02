/**
 * @file Bạn chơi ở máy kia, hiện trên sân bằng một `CharacterController` riêng. Nút bấm lấy từ mạng (`CharacterIntent`),
 * vị trí được kéo dần về chỗ máy kia báo. Bạn chơi không gây và không nhận sát thương ở máy này. `CoopFlow` tạo và huỷ.
 */
import type * as THREE from 'three';
import type { PresetId } from '../../data/characterConfig';
import { COOP } from '../../data/coop';
import { CharacterController, type CharacterHooks, type CharacterModifiers, type CollisionWorld } from '../character/CharacterController';
import type { AssetRegistry } from '../core/AssetRegistry';
import type { CharacterIntent, PressAction } from '../core/InputManager';
import type { PlayerSnapshot } from '../net/protocol';

const NOTHING = (): void => {};
/** Mọi phản hồi (đòn trúng, tiếng, HUD) thuộc về máy của bạn chơi, ở đây chỉ có hình. */
const SILENT_HOOKS: CharacterHooks = {
  onAttack: NOTHING, onCast: NOTHING, onSlam: NOTHING, onSwordStrike: NOTHING, onDragonPalm: NOTHING, onBaguaStart: NOTHING,
  onBaguaBlast: NOTHING, onFreeze: NOTHING, onRain: NOTHING, onSpell: NOTHING, onDash: NOTHING, onFootstep: NOTHING,
  onStateChange: NOTHING, onComboChange: NOTHING, onHpChange: NOTHING, onHit: NOTHING, onPoison: NOTHING, onDodge: NOTHING,
  onGuardBreak: NOTHING, onDeath: NOTHING, onLethal: () => 0, canHeal: () => true,
};

class RemoteIntent implements CharacterIntent {
  moveX = 0;
  moveZ = 0;
  attackHeld = false;
  blockHeld = false;
  dashHeld = false;
  attack = false;
  dash = false;

  consume(action: PressAction): boolean {
    if (action !== 'attack' && action !== 'dash') return false;
    const isPressed = this[action];
    this[action] = false;
    return isPressed;
  }

  readAim(): boolean {
    return false;
  }

  readSpot(): boolean {
    return false;
  }
}

export class CoopPartner {
  private readonly intent = new RemoteIntent();
  readonly character: CharacterController;
  private targetX: number;
  private targetZ: number;
  private attacks = 0;
  private dashes = 0;
  private quiet = 0;

  constructor(assets: AssetRegistry, preset: PresetId, world: CollisionWorld, modifiers: CharacterModifiers, x: number) {
    this.character = new CharacterController(assets, preset, this.intent, world, SILENT_HOOKS, modifiers, () => false);
    this.character.position.set(x, 0, 0);
    this.targetX = x;
    this.targetZ = 0;
  }

  receive(snapshot: PlayerSnapshot): void {
    const { intent } = this;
    this.quiet = 0;
    this.targetX = snapshot.x;
    this.targetZ = snapshot.z;
    intent.moveX = snapshot.moveX;
    intent.moveZ = snapshot.moveZ;
    intent.attackHeld = snapshot.attackHeld;
    intent.blockHeld = snapshot.blockHeld;
    intent.dashHeld = snapshot.dashHeld;
    if (snapshot.attacks > this.attacks) intent.attack = true;
    if (snapshot.dashes > this.dashes) intent.dash = true;
    this.attacks = snapshot.attacks;
    this.dashes = snapshot.dashes;
  }

  update(dt: number, camera: THREE.Camera): void {
    this.quiet += dt;
    if (this.quiet > COOP.silence) {
      const { intent } = this;
      intent.moveX = intent.moveZ = 0;
      intent.attackHeld = intent.blockHeld = intent.dashHeld = false;
    }
    this.character.update(dt, camera);
    const { position } = this.character;
    const dx = this.targetX - position.x;
    const dz = this.targetZ - position.z;
    const share = Math.hypot(dx, dz) > COOP.snapDistance ? 1 : 1 - Math.exp(-COOP.followRate * dt);
    position.x += dx * share;
    position.z += dz * share;
  }

  dispose(): void {
    this.character.rig.root.removeFromParent();
    this.character.dispose();
  }
}
