import type * as THREE from 'three';
import { WEAPON_IDS, WEAPONS, type WeaponId, type WeaponSprite } from '../../data/weapons';
import type { FrameContext, GameSystem } from './GameSystem';
import { BoomerangBehavior, MAX_FLYING, ProjectileBehavior } from './weapons/FlyingBehaviors';
import { LightningBehavior } from './weapons/LightningBehavior';
import { OrbitBehavior, orbitCapacity } from './weapons/OrbitBehavior';
import { PulseBehavior } from './weapons/PulseBehavior';
import type { WeaponBehavior, WeaponBehaviorContext } from './weapons/WeaponBehavior';
import { WeaponSprites } from './weapons/WeaponSprites';

export interface WeaponContext extends Omit<WeaponBehaviorContext, 'sprites'> {
  /** Cấp hiện tại của từng vũ khí, 0 là chưa có. */
  levels: Readonly<Record<WeaponId, number>>;
}

interface Entry {
  readonly id: WeaponId;
  readonly behavior: WeaponBehavior;
}

/** Các vũ khí tự động. Chạy ở mọi trạng thái của nhân vật, nên không ảnh hưởng đến chém, đỡ và chiêu. */
export class WeaponSystem implements GameSystem {
  readonly object: THREE.Object3D;
  private readonly sprites = new WeaponSprites(countSprites());
  private readonly entries: readonly Entry[];
  private readonly behaviors: Readonly<Record<WeaponId, WeaponBehavior>>;

  constructor(private readonly context: WeaponContext) {
    this.object = this.sprites.object;
    this.entries = WEAPON_IDS.map((id) => ({ id, behavior: createBehavior(id, { ...context, sprites: this.sprites }) }));
    this.behaviors = Object.fromEntries(this.entries.map(({ id, behavior }) => [id, behavior])) as Record<WeaponId, WeaponBehavior>;
  }

  /** Cất hết những gì đang bay và ra đòn lại từ đầu. */
  reset(): void {
    for (const { behavior } of this.entries) behavior.reset();
  }

  /** Phần hồi chiêu còn lại, 0..1. */
  cooldownRatio(id: WeaponId): number {
    return this.behaviors[id].cooldownRatio;
  }

  update(dt: number, { camera, canFight }: FrameContext): void {
    if (!canFight) return;
    this.sprites.begin(dt, camera);
    for (const { id, behavior } of this.entries) behavior.update(dt, this.context.levels[id], camera);
    this.sprites.end();
  }
}

/** Kiểu vũ khí mới cần một nhánh ở đây, thiếu thì TypeScript báo lỗi. */
function createBehavior(id: WeaponId, context: WeaponBehaviorContext): WeaponBehavior {
  const weapon = WEAPONS[id];
  switch (weapon.type) {
    case 'projectile':
      return new ProjectileBehavior(id, weapon, context);
    case 'orbit':
      return new OrbitBehavior(id, weapon, context);
    case 'pulse':
      return new PulseBehavior(id, weapon, context);
    case 'lightning':
      return new LightningBehavior(id, weapon, context);
    case 'boomerang':
      return new BoomerangBehavior(id, weapon, context);
  }
}

/** Mỗi loại hình cần đủ chỗ cho mọi vũ khí dùng nó. */
function countSprites(): Record<WeaponSprite, number> {
  const total: Record<WeaponSprite, number> = { sword: 0, wheel: 0 };
  for (const id of WEAPON_IDS) {
    const weapon = WEAPONS[id];
    if (weapon.type === 'orbit') total[weapon.sprite] += orbitCapacity(weapon);
    else if (weapon.type === 'projectile' || weapon.type === 'boomerang') total[weapon.sprite] += MAX_FLYING[weapon.type];
  }
  return total;
}
