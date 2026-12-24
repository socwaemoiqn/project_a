import type * as THREE from 'three';
import type { StatId } from '../../../data/stats';
import type { WeaponBase, WeaponId } from '../../../data/weapons';
import type { CharacterController } from '../../character/CharacterController';
import type { VFXManager } from '../../sandbox/VFXManager';
import type { CombatSystem } from '../CombatSystem';
import type { WeaponSprites } from './WeaponSprites';

export interface WeaponBehaviorContext {
  player: CharacterController;
  combat: CombatSystem;
  vfx: VFXManager;
  stats: Readonly<Record<StatId, number>>;
  sprites: WeaponSprites;
  onFire(id: WeaponId): void;
}

/** Độ cao của kiếm và tia sét, ngang ngực nhân vật. */
export const FLY_HEIGHT = 0.95;

/**
 * Cách hoạt động của một kiểu vũ khí. Mỗi vũ khí có một instance riêng giữ trạng thái riêng, nên hai vũ khí cùng kiểu
 * chạy được cùng lúc. Lớp con chỉ đọc chỉ số từ `weapon`, không được nhắc tới mã của một vũ khí cụ thể.
 */
export abstract class WeaponBehavior<L = unknown, W extends WeaponBase<L> = WeaponBase<L>> {
  /** Số giây còn lại trước lần ra đòn kế tiếp. */
  private timer = 0;
  /** Hồi chiêu đầy đủ của lần ra đòn gần nhất, để tính phần còn lại cho HUD. */
  private duration = 1;

  constructor(
    protected readonly id: WeaponId,
    protected readonly weapon: W,
    protected readonly context: WeaponBehaviorContext,
  ) {}

  /** Phần hồi chiêu còn lại, 0..1. Vũ khí đánh liên tục thì luôn bằng 0. */
  get cooldownRatio(): number {
    return this.timer / this.duration;
  }

  /** @param level cấp hiện tại. Bằng 0 là chưa có, nhưng những gì đang bay vẫn phải được cập nhật. */
  abstract update(dt: number, level: number, camera: THREE.Camera): void;

  /** Cất hết những gì đang bay và ra đòn lại từ đầu. */
  reset(): void {
    this.timer = 0;
  }

  /** Chỉ số ở cấp `level`. Quá cấp cuối là dạng tiến hoá. */
  protected statsAt(level: number): L {
    const { levels, evolution } = this.weapon;
    return level > levels.length ? evolution.stats : levels[level - 1];
  }

  protected colorAt(level: number): number {
    const { color, levels, evolution } = this.weapon;
    return level > levels.length ? evolution.color : color;
  }

  /** Đếm ngược hồi chiêu. Trả về true khi đã có vũ khí và sẵn sàng ra đòn. */
  protected isReady(dt: number, level: number): boolean {
    this.timer = Math.max(0, this.timer - dt);
    return this.timer === 0 && level > 0;
  }

  protected startCooldown(cooldown: number): void {
    this.timer = this.duration = cooldown * this.context.stats.cooldown;
    this.context.onFire(this.id);
  }
}
