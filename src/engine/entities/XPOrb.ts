/**
 * @file Trạng thái của một viên Linh Thạch: nảy ra, bị hút về người chơi và gộp XP. Không sở hữu mesh.
 * `PickupSystem` giữ pool và vẽ. Số liệu ở `XP_ORB` trong src/data/upgrades.ts.
 */
import * as THREE from 'three';
import { ORB_TIERS, XP_ORB } from '../../data/upgrades';
import type { Poolable } from '../core/ObjectPool';

/** Thời gian viên đá nảy lên khi vừa rơi ra. */
const POP_TIME = 0.35;
const REST_HEIGHT = 0.32;

/** Một viên Linh Thạch. Không sở hữu mesh; `PickupSystem` vẽ tất cả bằng một batch. */
export class XPOrb implements Poolable {
  poolIndex = -1;
  readonly position = new THREE.Vector3();
  xp = 0;
  color: number = ORB_TIERS[0].color;
  size: number = ORB_TIERS[0].size;

  /** Đã bị hút thì đuổi theo người chơi tới cùng, kể cả khi người chơi chạy ra xa. */
  private isAttracted = false;
  private speed = 0;
  private age = 0;

  spawn(x: number, z: number, xp: number): void {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * XP_ORB.scatter;
    this.position.set(x + Math.cos(angle) * distance, REST_HEIGHT, z + Math.sin(angle) * distance);
    this.xp = 0;
    this.isAttracted = false;
    this.speed = 0;
    this.age = 0;
    this.absorb(xp);
  }

  /** Bay về người chơi dù đang ở bao xa. */
  attract(): void {
    this.isAttracted = true;
  }

  /** Cộng thêm XP vào viên này và đổi màu theo bậc mới. */
  absorb(xp: number): void {
    this.xp += xp;
    for (const tier of ORB_TIERS) {
      if (this.xp < tier.minXp) break;
      this.color = tier.color;
      this.size = tier.size;
    }
  }

  /** @returns true khi đã chạm vào người chơi */
  update(dt: number, target: THREE.Vector3, magnetRadius: number): boolean {
    this.age += dt;
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    // Chờ nảy xong mới hút, để kịp thấy viên đá rơi ra.
    if (distance <= magnetRadius && this.age >= POP_TIME) this.isAttracted = true;
    const pop = Math.sin(Math.min(1, this.age / POP_TIME) * Math.PI) * 0.6;
    this.position.y = REST_HEIGHT + pop + Math.sin(this.age * 4) * 0.05;
    if (!this.isAttracted) return false;

    this.speed = Math.min(XP_ORB.maxSpeed, this.speed + XP_ORB.acceleration * dt);
    const step = this.speed * dt;
    if (distance <= XP_ORB.collectRadius + step) return true;
    this.position.x += (dx / distance) * step;
    this.position.z += (dz / distance) * step;
    return false;
  }
}
