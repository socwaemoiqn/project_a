/**
 * @file Nút bấm của một người chơi trong một nhịp của trận chơi chung (`InputFrame`), và hai kiểu `CharacterIntent` đi kèm:
 * `TickIntent` đọc từ gói đã gửi qua mạng, `SwitchIntent` cho nhân vật của máy này đổi giữa bàn phím và gói tin.
 * `CoopMatch` lấy mẫu bằng `sampleInput`, `SandboxEngine` và `CoopFlow` gắn vào `CharacterController`.
 */
import type * as THREE from 'three';
import { SPECIAL_SKILL_IDS, type SpecialSkillId } from '../../data/skills';
import type { CharacterIntent, PressAction } from './InputManager';

/** Đúng những gì cả hai máy cùng thấy. Đi qua JSON nên không được chứa `-0` hay `undefined`. */
export interface CardPick {
  /** Lượt bốc mà lựa chọn này trả lời. */
  turn: number;
  /** Số thứ tự thẻ, hoặc `SKIP_PICK`, `REROLL_PICK` của `CoopCards`. */
  index: number;
}

/** Một chiêu vừa bấm, kèm chỗ con trỏ đang chỉ lúc đó. */
export interface CastPress {
  id: SpecialSkillId;
  aim: readonly [number, number] | null;
  spot: readonly [number, number] | null;
}

export interface InputFrame {
  casts?: readonly CastPress[];
  /** Thẻ vừa chọn lúc lên cấp trong trận chung. */
  pick?: CardPick;
  x: number;
  z: number;
  attackHeld: boolean;
  blockHeld: boolean;
  dashHeld: boolean;
  attack: boolean;
  dash: boolean;
  /** Hướng ngắm đòn chém bằng con trỏ, tính trên máy người bấm. */
  aim: readonly [number, number] | null;
}

export const IDLE_FRAME: InputFrame = { x: 0, z: 0, attackHeld: false, blockHeld: false, dashHeld: false, attack: false, dash: false, aim: null };

/** Đọc bàn phím và chuột thành gói của một nhịp. Lần nhấn bị lấy đi ở đây. */
export function sampleInput(input: CharacterIntent, from: Readonly<THREE.Vector3>, aim: THREE.Vector2): InputFrame {
  const attack = input.consume('attack');
  const isAimed = (attack || input.attackHeld) && input.readAim('attack', from, aim);
  let casts: CastPress[] | undefined;
  for (const id of SPECIAL_SKILL_IDS) {
    if (!input.consume(id)) continue;
    const toAim = input.readAim(id, from, aim) ? [aim.x + 0, aim.y + 0] as const : null;
    const spot = input.readSpot(id, aim) ? [aim.x + 0, aim.y + 0] as const : null;
    (casts ??= []).push({ id, aim: toAim, spot });
  }
  return {
    ...(casts && { casts }),
    // Cộng 0 để `-0` thành `0`: JSON mất dấu trừ, còn `Math.atan2` thì phân biệt.
    x: input.moveX + 0,
    z: input.moveZ + 0,
    attackHeld: input.attackHeld,
    blockHeld: input.blockHeld,
    dashHeld: input.dashHeld,
    attack,
    dash: input.consume('dash'),
    aim: isAimed ? [aim.x + 0, aim.y + 0] : null,
  };
}

export class TickIntent implements CharacterIntent {
  /** Lựa chọn thẻ của nhịp đang tính. */
  pick: CardPick | null = null;
  private frame = IDLE_FRAME;
  private attack = false;
  private dash = false;
  /** Chiêu vừa bấm mà nhân vật chưa đọc. */
  private readonly pressed = new Set<SpecialSkillId>();
  /** Lần bấm gần nhất của từng chiêu: hướng và chỗ ngắm dùng lại lúc tung ra. */
  private readonly casts = new Map<PressAction, CastPress>();

  get moveX(): number {
    return this.frame.x;
  }
  get moveZ(): number {
    return this.frame.z;
  }
  get attackHeld(): boolean {
    return this.frame.attackHeld;
  }
  get blockHeld(): boolean {
    return this.frame.blockHeld;
  }
  get dashHeld(): boolean {
    return this.frame.dashHeld;
  }

  /** Lần nhấn được giữ tới khi nhân vật đọc, như `InputManager`. */
  apply(frame: InputFrame): void {
    this.pick = frame.pick ?? null;
    this.frame = frame;
    if (frame.attack) this.attack = true;
    if (frame.dash) this.dash = true;
    for (const cast of frame.casts ?? []) {
      this.pressed.add(cast.id);
      this.casts.set(cast.id, cast);
    }
  }

  consume(action: PressAction): boolean {
    if (action !== 'attack' && action !== 'dash') return this.pressed.delete(action);
    const isPressed = this[action];
    this[action] = false;
    return isPressed;
  }

  readAim(action: PressAction, _from: Readonly<THREE.Vector3>, out: THREE.Vector2): boolean {
    const aim = action === 'attack' ? this.frame.aim : this.casts.get(action)?.aim;
    if (!aim) return false;
    out.set(aim[0], aim[1]);
    return true;
  }

  readSpot(action: PressAction, out: THREE.Vector2): boolean {
    const spot = this.casts.get(action)?.spot;
    if (!spot) return false;
    out.set(spot[0], spot[1]);
    return true;
  }
}

export class SwitchIntent implements CharacterIntent {
  source: CharacterIntent;

  constructor(private readonly home: CharacterIntent) {
    this.source = home;
  }

  /** Về lại bàn phím và chuột. */
  restore(): void {
    this.source = this.home;
  }

  get moveX(): number {
    return this.source.moveX;
  }
  get moveZ(): number {
    return this.source.moveZ;
  }
  get attackHeld(): boolean {
    return this.source.attackHeld;
  }
  get blockHeld(): boolean {
    return this.source.blockHeld;
  }
  get dashHeld(): boolean {
    return this.source.dashHeld;
  }

  consume(action: PressAction): boolean {
    return this.source.consume(action);
  }

  readAim(action: PressAction, from: Readonly<THREE.Vector3>, out: THREE.Vector2): boolean {
    return this.source.readAim(action, from, out);
  }

  readSpot(action: PressAction, out: THREE.Vector2): boolean {
    return this.source.readSpot(action, out);
  }
}
