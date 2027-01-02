/**
 * @file Trạng thái của một viên Linh Khí: văng ra từ quái, nằm lấp lánh, lượn cong về người chơi và gộp XP. Không sở hữu mesh.
 * `PickupSystem` giữ pool và vẽ. Số liệu ở `XP_ORB` trong src/data/upgrades.ts.
 */
import { gameRandom } from '../core/gameRandom';
import * as THREE from 'three';
import { ORB_TIERS, XP_ORB } from '../../data/upgrades';
import type { Poolable } from '../core/ObjectPool';

/** Từ lúc văng ra tới lúc nằm yên. Trong lúc này chưa bị hút. */
const POP_TIME = 0.45;
/** Phần của `POP_TIME` dành cho cú văng đầu, còn lại là nhịp nảy nhỏ sau khi chạm sàn. */
const FIRST_HOP = 0.7;
const FIRST_HOP_HEIGHT = 0.9;
const SECOND_HOP_HEIGHT = 0.16;
/** Độ cao trên thân quái, nơi viên đá văng ra. */
const BURST_HEIGHT = 0.6;
const REST_HEIGHT = 0.32;
/** Độ cao trên thân người chơi, nơi viên đá bay tới. */
const TARGET_HEIGHT = 0.75;
const BOB_HEIGHT = 0.06;
const BOB_SPEED = 3.5;
/** Ánh sao lóe trong chừng này giây, rồi nghỉ một khoảng ngẫu nhiên giữa hai số dưới. */
const TWINKLE_TIME = 0.4;
const TWINKLE_GAP = { min: 1.6, max: 3.6 };

const random = (min: number, max: number): number => min + gameRandom() * (max - min);

/** Một viên Linh Khí. Không sở hữu mesh; `PickupSystem` vẽ tất cả bằng một batch. */
export class XPOrb implements Poolable {
  poolIndex = -1;
  readonly position = new THREE.Vector3();
  /** Vận tốc lúc đang bị hút, để vẽ vệt sáng. Bằng 0 khi chưa bay. */
  readonly velocity = new THREE.Vector3();
  xp = 0;
  color: number = ORB_TIERS[0].color;
  size: number = ORB_TIERS[0].size;
  /** Độ sáng của ánh sao, 0..1. */
  twinkle = 0;

  /** Đã bị hút thì đuổi theo người chơi tới cùng, kể cả khi người chơi chạy ra xa. */
  private isAttracted = false;
  private age = 0;
  private originX = 0;
  private originZ = 0;
  private restX = 0;
  private restZ = 0;
  /** Số giây tới lần lóe kế tiếp; âm là đang lóe. */
  private twinkleIn = 0;
  private speed = 0;
  private flightTime = 0;
  /** Bay lệch trong chừng này giây, tính lúc bắt đầu bị hút. */
  private curveTime = 0;
  /** Lượn sang trái (-1) hay phải (1). */
  private curveSide = 1;

  spawn(x: number, z: number, xp: number): void {
    const angle = gameRandom() * Math.PI * 2;
    const distance = random(XP_ORB.scatterMin, XP_ORB.scatterMax);
    this.originX = x;
    this.originZ = z;
    this.restX = x + Math.cos(angle) * distance;
    this.restZ = z + Math.sin(angle) * distance;
    this.position.set(x, BURST_HEIGHT, z);
    this.velocity.set(0, 0, 0);
    this.xp = 0;
    this.isAttracted = false;
    this.age = this.speed = this.flightTime = this.curveTime = this.twinkle = 0;
    this.curveSide = gameRandom() < 0.5 ? -1 : 1;
    this.twinkleIn = random(0, TWINKLE_GAP.max);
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
    // Chờ nảy xong mới hút, để kịp thấy viên đá rơi ra.
    if (this.age < POP_TIME) {
      this.pop(this.age / POP_TIME);
      return false;
    }
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= magnetRadius) this.isAttracted = true;
    if (this.isAttracted) return this.fly(dt, dx, dz, distance, target.y);

    const settled = this.age - POP_TIME;
    this.position.set(this.restX, REST_HEIGHT + Math.sin(settled * BOB_SPEED) * BOB_HEIGHT, this.restZ);
    this.twinkleIn -= dt;
    if (this.twinkleIn <= -TWINKLE_TIME) this.twinkleIn = random(TWINKLE_GAP.min, TWINKLE_GAP.max);
    this.twinkle = this.twinkleIn < 0 ? Math.sin((-this.twinkleIn / TWINKLE_TIME) * Math.PI) : 0;
    return false;
  }

  /** Văng theo vòng cung từ thân quái, chạm sàn rồi nảy thêm một nhịp. `progress` từ 0 tới 1. */
  private pop(progress: number): void {
    const isFirst = progress < FIRST_HOP;
    const hop = isFirst ? progress / FIRST_HOP : (progress - FIRST_HOP) / (1 - FIRST_HOP);
    const base = isFirst ? BURST_HEIGHT + (REST_HEIGHT - BURST_HEIGHT) * hop : REST_HEIGHT;
    this.position.set(
      this.originX + (this.restX - this.originX) * progress,
      base + 4 * hop * (1 - hop) * (isFirst ? FIRST_HOP_HEIGHT : SECOND_HOP_HEIGHT),
      this.originZ + (this.restZ - this.originZ) * progress,
    );
  }

  /** Lệch hẳn sang một bên lúc đầu rồi vòng dần vào người chơi, càng bay càng nhanh. */
  private fly(dt: number, dx: number, dz: number, distance: number, targetY: number): boolean {
    if (this.flightTime === 0) this.curveTime = XP_ORB.curveTime + XP_ORB.curveTimePerUnit * distance;
    this.twinkle = 0;
    this.flightTime += dt;
    this.speed = Math.min(XP_ORB.maxSpeed, this.speed + (XP_ORB.acceleration + XP_ORB.accelerationGain * this.flightTime) * dt);
    const step = this.speed * dt;
    if (distance <= XP_ORB.collectRadius + step) return true;
    const angle = this.curveSide * XP_ORB.curveAngle * Math.max(0, 1 - this.flightTime / this.curveTime);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const directionX = (dx * cos - dz * sin) / distance;
    const directionZ = (dx * sin + dz * cos) / distance;
    this.velocity.set(directionX * this.speed, 0, directionZ * this.speed);
    this.position.x += directionX * step;
    this.position.z += directionZ * step;
    this.position.y += (targetY + TARGET_HEIGHT - this.position.y) * Math.min(1, dt * 6);
    return false;
  }
}
