/**
 * @file Lớp gốc của mọi kiểu kỹ năng thường: hồi chiêu, chỉ số và màu theo cấp, và những gì lớp con được dùng.
 * Các file `*Behavior` cùng thư mục kế thừa, `SkillSystem` chạy. Lớp con không được nhắc tới mã của một kỹ năng cụ thể.
 */
import type * as THREE from 'three';
import type { StatId } from '../../../data/stats';
import type { SkillBase, SkillId } from '../../../data/skills';
import type { CharacterController } from '../../character/CharacterController';
import type { ArenaBuilder } from '../../sandbox/ArenaBuilder';
import type { VFXManager } from '../../sandbox/VFXManager';
import type { CombatSystem } from '../CombatSystem';
import type { SkillSprites } from './SkillSprites';

export interface SkillBehaviorContext {
  player: CharacterController;
  arena: ArenaBuilder;
  combat: CombatSystem;
  vfx: VFXManager;
  stats: Readonly<Record<StatId, number>>;
  sprites: SkillSprites;
  onFire(id: SkillId): void;
}

/** Độ cao của kiếm và tia sét, ngang ngực nhân vật. */
export const FLY_HEIGHT = 0.95;
/** Hai tiếng nổ của cùng một kỹ năng cách nhau ít nhất chừng này giây. */
const SOUND_GAP = 0.12;

/** Đòn đầu nhắm thẳng mục tiêu, các đòn sau xoè đều sang hai bên: 0, 1, -1, 2, -2... */
export const fanOffset = (index: number): number => (index % 2 === 0 ? -index / 2 : (index + 1) / 2);

/**
 * Cách hoạt động của một kiểu kỹ năng. Mỗi kỹ năng có một instance riêng giữ trạng thái riêng, nên hai kỹ năng cùng kiểu
 * chạy được cùng lúc. Lớp con chỉ đọc chỉ số từ `skill`, không được nhắc tới mã của một kỹ năng cụ thể.
 */
export abstract class SkillBehavior<L = unknown, S extends SkillBase<L> = SkillBase<L>> {
  /** Hình riêng của kiểu này, `SkillSystem` đưa vào scene. Null khi chỉ dùng hình chung (`SkillSprites`, `VFXManager`). */
  readonly object: THREE.Object3D | null = null;
  /** Số giây còn lại trước lần ra đòn kế tiếp. */
  private timer = 0;
  /** Hồi chiêu đầy đủ của lần ra đòn gần nhất, để tính phần còn lại cho HUD. */
  private duration = 1;
  /** Số giây còn phải im trước khi được kêu tiếng kế tiếp. */
  private quiet = 0;

  constructor(
    protected readonly id: SkillId,
    protected readonly skill: S,
    protected readonly context: SkillBehaviorContext,
  ) {}

  /** Phần hồi chiêu còn lại, 0..1. Kỹ năng đánh liên tục thì luôn bằng 0. */
  get cooldownRatio(): number {
    return this.timer / this.duration;
  }

  /** @param level cấp hiện tại. Bằng 0 là chưa có, nhưng những gì đang bay vẫn phải được cập nhật. */
  abstract update(dt: number, level: number, camera: THREE.Camera): void;

  /** Cất hết những gì đang bay và ra đòn lại từ đầu. */
  reset(): void {
    this.timer = this.quiet = 0;
  }

  /** Chỉ số ở cấp `level`. Quá cấp cuối là dạng tối thượng. */
  protected statsAt(level: number): L {
    const { levels, ultimate } = this.skill;
    return level > levels.length ? ultimate.stats : levels[level - 1];
  }

  protected colorAt(level: number): number {
    const { color, levels, ultimate } = this.skill;
    return level > levels.length ? ultimate.color : color;
  }

  /** Đếm ngược hồi chiêu. Trả về true khi đã có kỹ năng và sẵn sàng ra đòn. */
  protected isReady(dt: number, level: number): boolean {
    this.timer = Math.max(0, this.timer - dt);
    this.quiet = Math.max(0, this.quiet - dt);
    return this.timer === 0 && level > 0;
  }

  /** @param isSilent không kêu lúc ra đòn, dành cho kiểu gọi `announce` lúc nổ */
  protected startCooldown(cooldown: number, isSilent = false): void {
    this.timer = this.duration = cooldown * this.context.stats.cooldown;
    if (!isSilent) this.context.onFire(this.id);
  }

  /** Kêu tiếng của kỹ năng. Nhiều vụ nổ sát nhau chỉ kêu một lần. */
  protected announce(): void {
    if (this.quiet > 0) return;
    this.quiet = SOUND_GAP;
    this.context.onFire(this.id);
  }
}
