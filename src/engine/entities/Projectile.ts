import * as THREE from 'three';
import type { Poolable } from '../core/ObjectPool';
import type { CombatTarget } from '../systems/CombatSystem';

/** Một thanh phi kiếm hoặc một bánh Phong Hoả Luân đang bay. Không sở hữu mesh; `WeaponSystem` di chuyển, xét trúng và vẽ cả loạt. */
export class Projectile implements Poolable {
  poolIndex = -1;
  readonly position = new THREE.Vector3();
  /** Vector đơn vị trên mặt sàn. */
  directionX = 1;
  directionZ = 0;
  speed = 0;
  damage = 0;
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

  launch(
    x: number, y: number, z: number, angle: number, speed: number, range: number, radius: number, damage: number,
    hits: number,
  ): void {
    this.position.set(x, y, z);
    this.directionX = Math.cos(angle);
    this.directionZ = Math.sin(angle);
    this.speed = speed;
    this.distanceLeft = range;
    this.radius = radius;
    this.isReturning = false;
    this.damage = damage;
    this.hitsLeft = hits;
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
