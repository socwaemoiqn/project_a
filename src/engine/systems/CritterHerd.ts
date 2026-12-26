/**
 * @file Hành vi của vật nuôi trên sân (gà, chó): đi lại quanh chỗ của mình, nhìn theo người lạ, bỏ chạy khi bị lại gần hoặc giật mình vì cú lướt.
 * `EnvironmentSystem` cập nhật và báo lực mạnh qua `startle`. Số liệu ở `CRITTERS`, chỗ ở ghi ở `critters` của từng sân trong arenas.ts.
 */
import * as THREE from 'three';
import type { ArenaDefinition } from '../../data/arenas';
import { CRITTERS, CRITTER_SOUND_GAP, type CritterSound } from '../../data/environment';
import { CritterRenderer, type CritterView } from '../entities/CritterRenderer';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';

/** Quay người nhanh bao nhiêu radian mỗi giây, lúc thong thả và lúc chạy. */
const TURN = { calm: 5, flee: 14 };
/** Đi được ít hơn chừng này phần quãng đường muốn đi là đang vướng, phải rẽ sang bên. */
const BLOCKED = 0.5;
const DETOUR = { angle: 1.5, seconds: 0.45 };
/** Mỗi lần giật mình thì chạy ít nhất chừng này giây. */
const PANIC = 0.7;

type Mode = 'rest' | 'walk' | 'watch' | 'flee';

interface Critter extends CritterView {
  readonly position: THREE.Vector3;
  readonly homeX: number;
  readonly homeZ: number;
  mode: Mode;
  /** Số giây còn lại của việc đang làm. */
  timer: number;
  /** Hướng muốn đi, tính bằng radian trên mặt sàn. */
  heading: number;
  /** Còn đang rẽ để tránh vật cản chừng này giây, theo hướng `heading`. */
  detour: number;
  yaw: number;
  stride: number;
  gait: number;
  peck: number;
  wag: number;
}

export interface CritterContext {
  arena: ArenaBuilder;
  random: () => number;
  playSound(name: CritterSound): void;
}

export class CritterHerd {
  private readonly renderer = new CritterRenderer();
  readonly group = this.renderer.group;
  private critters: Critter[] = [];
  private time = 0;
  private quiet = 0;

  constructor(private readonly context: CritterContext) {}

  /** Đưa vật nuôi của sân về chỗ của chúng. */
  populate({ critters = [] }: ArenaDefinition): void {
    const { random } = this.context;
    this.critters = critters.map(([id, x, z], index) => {
      const { coats, scale } = CRITTERS[id];
      const angle = random() * Math.PI * 2;
      return {
        id, homeX: x, homeZ: z, position: new THREE.Vector3(x, 0, z), scale: scale * (0.92 + random() * 0.16), coat: coats[index % coats.length],
        mode: 'rest', timer: random() * 3, heading: angle, detour: 0, yaw: -angle, stride: random() * 6, gait: 0, peck: 0, wag: 0,
      };
    });
    this.quiet = 0;
  }

  /** Lực mạnh làm mọi con trong tầm hoảng chạy ra xa. */
  startle(x: number, z: number, radius: number): void {
    for (const critter of this.critters) {
      const dx = critter.position.x - x;
      const dz = critter.position.z - z;
      if (Math.hypot(dx, dz) <= radius + CRITTERS[critter.id].shy) this.flee(critter, dx, dz);
    }
  }

  update(dt: number, player: Readonly<THREE.Vector3>): void {
    this.quiet = Math.max(0, this.quiet - dt);
    this.time += dt;
    for (const critter of this.critters) {
      this.decide(critter, dt, player);
      this.move(critter, dt);
      this.animate(critter, dt);
    }
    this.separate();
    this.renderer.draw(this.critters, this.context.arena.sceneryTint);
  }

  private decide(critter: Critter, dt: number, player: Readonly<THREE.Vector3>): void {
    const { shy, calm, watch, roam, rest } = CRITTERS[critter.id];
    const { random } = this.context;
    const dx = critter.position.x - player.x;
    const dz = critter.position.z - player.z;
    const distance = Math.hypot(dx, dz);
    critter.timer -= dt;
    critter.detour = Math.max(0, critter.detour - dt);
    if (distance < shy) this.flee(critter, dx, dz);
    if (critter.mode === 'flee') {
      if (critter.timer > 0 || distance < calm) {
        if (critter.detour === 0) critter.heading = Math.atan2(dz, dx);
        return;
      }
      critter.mode = 'rest';
      critter.timer = 0.6;
    }
    if (distance < watch) {
      critter.mode = 'watch';
      critter.heading = Math.atan2(-dz, -dx);
      return;
    }
    if (critter.mode === 'watch') critter.timer = 0;
    if (critter.timer > 0) return;
    if (critter.mode === 'rest') {
      // Đi loanh quanh, xa nhà quá thì quay về.
      const backX = critter.homeX - critter.position.x;
      const backZ = critter.homeZ - critter.position.z;
      const away = Math.hypot(backX, backZ);
      critter.mode = 'walk';
      critter.heading = away > roam ? Math.atan2(backZ, backX) : random() * Math.PI * 2;
      critter.timer = away > roam ? away / CRITTERS[critter.id].walk : 0.8 + random() * 1.8;
    } else {
      critter.mode = 'rest';
      critter.timer = rest[0] + random() * (rest[1] - rest[0]);
    }
  }

  private flee(critter: Critter, dx: number, dz: number): void {
    if (critter.mode !== 'flee') {
      critter.mode = 'flee';
      critter.detour = 0;
      critter.heading = Math.atan2(dz, dx);
      if (this.quiet === 0) {
        this.quiet = CRITTER_SOUND_GAP;
        this.context.playSound(CRITTERS[critter.id].sound);
      }
    }
    critter.timer = PANIC;
  }

  private move(critter: Critter, dt: number): void {
    const { walk, run, radius } = CRITTERS[critter.id];
    const isMoving = critter.mode === 'walk' || critter.mode === 'flee';
    const speed = critter.mode === 'flee' ? run : walk;
    const gap = wrapAngle(-critter.heading - critter.yaw);
    const step = (critter.mode === 'flee' ? TURN.flee : TURN.calm) * dt;
    if (isMoving || critter.mode === 'watch') critter.yaw += Math.max(-step, Math.min(step, gap));
    const target = isMoving ? (critter.mode === 'flee' ? 1 : 0.45) : 0;
    critter.gait += (target - critter.gait) * Math.min(1, dt * 12);
    if (!isMoving) return;
    const { position } = critter;
    const { x, z } = position;
    position.x += Math.cos(critter.heading) * speed * dt;
    position.z += Math.sin(critter.heading) * speed * dt;
    this.context.arena.resolveCircle(position, radius);
    if (Math.hypot(position.x - x, position.z - z) >= speed * dt * BLOCKED) return;
    if (critter.mode === 'walk') {
      critter.timer = 0;
    } else if (critter.detour === 0) {
      critter.heading += this.context.random() < 0.5 ? DETOUR.angle : -DETOUR.angle;
      critter.detour = DETOUR.seconds;
    } else {
      critter.heading += Math.PI;
    }
  }

  private animate(critter: Critter, dt: number): void {
    critter.stride += critter.gait * dt * CRITTERS[critter.id].cadence;
    const isResting = critter.mode === 'rest';
    // Mổ vài cái rồi ngẩng lên, mỗi con một nhịp.
    const beat = this.time * 1.3 + critter.homeX * 5 + critter.homeZ * 3;
    const peck = isResting && Math.sin(beat) > 0.1 ? 0.55 + 0.45 * Math.sin(beat * 7) : 0;
    critter.peck += (peck - critter.peck) * Math.min(1, dt * 14);
    critter.wag = critter.mode === 'watch' ? Math.sin(this.time * 16) : critter.wag * Math.exp(-4 * dt);
  }

  /** Không để hai con đứng chồng lên nhau. Cả sân chỉ có vài con nên xét từng cặp. */
  private separate(): void {
    const { critters } = this;
    for (let i = 0; i < critters.length; i++) {
      for (let j = i + 1; j < critters.length; j++) {
        const a = critters[i].position;
        const b = critters[j].position;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const distance = Math.hypot(dx, dz);
        const overlap = CRITTERS[critters[i].id].radius + CRITTERS[critters[j].id].radius - distance;
        if (overlap <= 0 || distance < 0.001) continue;
        const push = overlap / 2 / distance;
        a.x -= dx * push;
        a.z -= dz * push;
        b.x += dx * push;
        b.z += dz * push;
        // Đẩy nhau xong có thể lún vào rào.
        this.context.arena.resolveCircle(a, CRITTERS[critters[i].id].radius);
        this.context.arena.resolveCircle(b, CRITTERS[critters[j].id].radius);
      }
    }
  }
}

/** Đưa góc về -π..π. */
const wrapAngle = (angle: number): number => angle - Math.round(angle / (Math.PI * 2)) * Math.PI * 2;

