/**
 * @file Long Châu của Thanh Mộc Giao Long: bình thường nằm trước miệng rồng, trong đòn Long Châu Dẫn Lôi thì rơi xuống sân, có máu riêng và đánh vỡ được.
 * Chỉ giữ trạng thái, không có hình: `serpentSpecials` nhả và tính tia sét, `SerpentBossSystem` đăng ký làm mục tiêu và cập nhật, `SerpentDragon` cùng `SerpentAura` vẽ.
 * Cỡ và thời gian ở `SERPENT_MOVES.orb` trong serpentDragon.ts, máu ở `orbLink` trong enemies.json.
 */
import * as THREE from 'three';
import { SERPENT_MOVES } from '../../data/serpentDragon';
import type { IncomingHit } from '../character/CharacterController';
import type { CombatTarget } from '../systems/CombatSystem';

/** Hai đầu của một tia sét qua Long Châu, ở hai mép sân. */
export interface OrbBeam {
  readonly root: THREE.Vector3;
  readonly tip: THREE.Vector3;
}

const createBeam = (): OrbBeam => ({ root: new THREE.Vector3(), tip: new THREE.Vector3() });

export class SerpentOrb implements CombatTarget {
  /** Chỗ trên sàn mà Long Châu rơi xuống. */
  readonly position = new THREE.Vector3();
  readonly radius = SERPENT_MOVES.orb.radius;
  /** Tia đầu đi qua đầu rồng, tia sau quay ngược chiều. */
  readonly beams: readonly OrbBeam[] = [createBeam(), createBeam()];
  /** Hướng của trục đối xứng giữa hai tia, radian. Hai tia luôn gặp nhau trên trục này và trên đường vuông góc với nó. */
  axis = 0;
  /** Tia sét mạnh bao nhiêu: 0 là không có, dưới 1 là đang báo trước, 1 là đang gây sát thương. */
  link = 0;
  /** Đã rời miệng rồng bao nhiêu, 0..1. */
  away = 0;
  /** Đã mọc lại bao nhiêu sau khi vỡ, 0..1. */
  growth = 1;
  /** Vừa trúng đòn thì bằng 1 rồi tắt dần. */
  flash = 0;

  private isOut = false;
  private isPlaced = false;
  private isShattered = false;
  private travelTime = 1;
  private hp = 0;
  private fullHp = 1;

  /** Đã nằm trên sân và chưa vỡ. */
  get isTargetable(): boolean {
    return this.isPlaced && this.hp > 0;
  }
  /** Vừa bị đánh hết máu, chờ đòn đánh xử lý. */
  get isBroken(): boolean {
    return this.isPlaced && this.hp <= 0;
  }
  /** Phần máu còn lại, 0..1. */
  get health(): number {
    return Math.max(0, this.hp / this.fullHp);
  }

  /** Nhả xuống (x, z), tới nơi sau `seconds` giây. */
  release(x: number, z: number, seconds: number): void {
    this.position.set(x, 0, z);
    for (const { root, tip } of this.beams) {
      root.copy(this.position);
      tip.copy(this.position);
    }
    this.travelTime = seconds;
    this.isOut = true;
    this.isPlaced = this.isShattered = false;
    this.growth = 1;
  }

  /** Đã chạm sân: từ đây đánh trúng được. @param axis xem `axis` */
  place(hp: number, axis: number): void {
    this.axis = axis;
    this.hp = this.fullHp = hp;
    this.isPlaced = true;
  }

  /** Vỡ tan. Mọc lại trước miệng rồng khi rồng hết choáng. */
  shatter(): void {
    this.recall();
    this.isShattered = true;
    this.growth = this.away = 0;
  }

  /** Bay về miệng rồng. Gọi nhiều lần không sao. */
  recall(): void {
    this.isOut = this.isPlaced = false;
    this.link = 0;
  }

  /** Về trạng thái đầu trận. */
  reset(): void {
    this.recall();
    this.isShattered = false;
    this.growth = 1;
    this.away = this.flash = 0;
  }

  receiveHit({ damage }: IncomingHit): boolean {
    if (!this.isTargetable) return false;
    this.hp -= damage;
    this.flash = 1;
    return true;
  }

  /** @param canGrow rồng đã hết choáng, nên viên đã vỡ mọc lại được */
  advance(dt: number, canGrow: boolean): void {
    const { returnTime, growTime } = SERPENT_MOVES.orb;
    this.away = THREE.MathUtils.clamp(this.away + (this.isOut ? dt / this.travelTime : -dt / returnTime), 0, 1);
    this.flash = Math.max(0, this.flash - dt * 6);
    if (this.isShattered && !canGrow) return;
    this.isShattered = false;
    this.growth = Math.min(1, this.growth + dt / growTime);
  }
}
