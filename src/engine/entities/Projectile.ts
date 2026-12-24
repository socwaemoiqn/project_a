/**
 * @file Trạng thái của một vật đang bay: phi kiếm, bánh xe lửa hoặc đạn của quái. Không sở hữu mesh.
 * Dùng bởi `FlyingBehaviors`, `EnemyBulletSystem` và `DragonSystem`; bên dùng tự di chuyển, xét trúng và vẽ.
 */
import * as THREE from 'three';
import type { Poolable } from '../core/ObjectPool';
import type { CombatTarget, PiercingHit } from '../systems/CombatSystem';

/** Phần giống nhau của mọi viên trong một loạt. Bên bắn giữ một object và dùng lại cho mọi loạt. */
export interface Shot {
  speed: number;
  range: number;
  /** Bán kính va chạm. */
  radius: number;
  knockback: number;
  /** Trúng được bao nhiêu mục tiêu. */
  hits: number;
}

/** Một thanh phi kiếm, bánh xe lửa hoặc viên đạn đang bay. Không sở hữu mesh; hệ thống giữ pool di chuyển, xét trúng và vẽ cả loạt. */
export class Projectile implements Poolable, PiercingHit {
  poolIndex = -1;
  readonly position = new THREE.Vector3();
  /** Vector đơn vị trên mặt sàn. */
  directionX = 1;
  directionZ = 0;
  speed = 0;
  damage = 0;
  knockback = 0;
  /** Quãng đường còn bay được. */
  distanceLeft = 0;
  /** Số mục tiêu còn được trúng. Về 0 thì biến mất. */
  hitsLeft = 0;
  /** Bán kính va chạm. */
  radius = 0;
  /** Phong Hoả Luân đang trên đường về. */
  isReturning = false;
  /** Đếm nhịp thả vệt sáng. */
  trailTime = 0;
  /** Những mục tiêu đã trúng, để kiếm xuyên qua không trúng lại cùng một con. */
  readonly struck: CombatTarget[] = [];

  launch(x: number, y: number, z: number, angle: number, damage: number, shot: Readonly<Shot>): void {
    this.position.set(x, y, z);
    this.directionX = Math.cos(angle);
    this.directionZ = Math.sin(angle);
    this.speed = shot.speed;
    this.distanceLeft = shot.range;
    this.radius = shot.radius;
    this.knockback = shot.knockback;
    this.isReturning = false;
    this.damage = damage;
    this.hitsLeft = shot.hits;
    this.trailTime = 0;
    this.struck.length = 0;
  }

  advance(dt: number): void {
    const step = Math.min(this.distanceLeft, this.speed * dt);
    this.position.x += this.directionX * step;
    this.position.z += this.directionZ * step;
    this.distanceLeft -= step;
  }
}
