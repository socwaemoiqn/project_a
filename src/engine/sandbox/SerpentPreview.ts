/**
 * @file Bản bay thử của Thanh Mộc Giao Long: bật từ bảng Debug thì rồng lượn quanh người chơi, thỉnh thoảng lao cắt qua sân hoặc ngẩng đầu gầm.
 * Chỉ để xem, không gây và không nhận sát thương. Hình ở `SerpentDragon`, trời giông ở `SerpentStorm`, số liệu ở serpentDragon.ts.
 */
import * as THREE from 'three';
import { SERPENT_DRAGON, SERPENT_ROAR } from '../../data/serpentDragon';
import type { CharacterController } from '../character/CharacterController';
import { SerpentDragon } from '../entities/SerpentDragon';
import type { FrameContext, GameSystem } from '../systems/GameSystem';
import type { ArenaBuilder } from './ArenaBuilder';
import { SerpentStorm } from './SerpentStorm';
import type { SkyMood } from './SkyMood';
import type { VFXManager } from './VFXManager';

export interface SerpentPreviewContext {
  player: CharacterController;
  arena: ArenaBuilder;
  vfx: VFXManager;
  sky: SkyMood;
  shake(amount: number): void;
  onRoar(): void;
  onThunder(): void;
  onChange(isActive: boolean): void;
}

/** Góc nhìn trước trên vòng bay, để đầu luôn hướng tới một điểm phía trước. */
const LOOK_AHEAD = 0.55;
/** Tới gần đích của cú lao cắt chừng này thì trở lại bay vòng. */
const ARRIVE = 1.8;
/** Đích bay cách mép sân ít nhất chừng này. */
const EDGE = 2.6;
/** Vòng bay dẹt theo chiều sâu và lệch lên phía trên, để phần gần camera không chui xuống dưới HUD. */
const ORBIT_DEPTH = 0.78;
const ORBIT_SHIFT = 1.1;
/** Còn cách cột hoặc tường chừng này thì bắt đầu bẻ lái tránh, và tránh gắt đến đâu. Chỉ bẻ lái chứ không đẩy vị trí, để thân không bị gãy khúc. */
const AVOID_RADIUS = 2.6;
const AVOID_STRENGTH = 1.3;
/** Chỉ bắt đầu gầm khi đang bay ngang màn hình ít nhất chừng này (1 là ngang hẳn), để thấy rõ mặt rồng. */
const ROAR_FACING = 0.75;
const ROAR_TIME = SERPENT_ROAR.windup + SERPENT_ROAR.hold + SERPENT_ROAR.settle;

export class SerpentPreview implements GameSystem {
  readonly group = new THREE.Group();

  private dragon: SerpentDragon | null = null;
  private isLoading = false;
  private isDisposed = false;
  private active = false;
  /** Hướng bay chung, chưa tính nhịp đảo đầu. */
  private heading = 0;
  /** Đang bẻ lái nhanh bao nhiêu, radian mỗi giây. */
  private turning = 0;
  private clock = 0;
  private orbitTime = 0;
  private spin: 1 | -1 = 1;
  private sweeps = 0;
  private isSweeping = false;
  /** Còn bao lâu tới tiếng gầm kế. */
  private untilRoar = 0;
  /** Tiếng gầm đang diễn ra được bao lâu, từ lúc bắt đầu ngẩng đầu. Từ `ROAR_TIME` trở lên là không gầm. */
  private roarTime = ROAR_TIME;
  private ringsShown = 0;
  private readonly storm: SerpentStorm;
  private readonly orb = new THREE.Vector3();
  private readonly position = new THREE.Vector3();
  private readonly goal = new THREE.Vector3();
  /** Chỗ gần nhất còn cách cột và tường đủ xa. */
  private readonly clear = new THREE.Vector3();

  constructor(private readonly context: SerpentPreviewContext) {
    this.storm = new SerpentStorm(context);
  }

  get isActive(): boolean {
    return this.active;
  }

  setActive(isActive: boolean): void {
    if (this.active === isActive) return;
    this.active = this.group.visible = isActive;
    if (isActive) {
      this.enter();
      if (!this.dragon) void this.load();
    }
    this.context.onChange(isActive);
  }

  reset(): void {
    this.setActive(false);
    this.storm.reset();
  }

  update(dt: number, { camera }: FrameContext): void {
    const { dragon } = this;
    // Rồng đã đi thì trời vẫn còn quang dần.
    this.storm.update(dt, this.active && dragon !== null);
    if (!this.active || !dragon) return;
    const raise = this.advanceRoar(dt, dragon);
    // Chậm cả nhịp bay lẫn nhịp bẻ lái, nên lúc gầm rồng vẫn đi đúng đường cong cũ.
    const pace = dt * THREE.MathUtils.lerp(1, SERPENT_ROAR.pace, raise);
    this.clock += pace;
    this.steer(pace);
    dragon.update(dt, this.position.x, this.position.z, camera);
  }

  dispose(): void {
    this.isDisposed = true;
    this.active = false;
    this.dragon?.dispose();
    this.dragon = null;
  }

  private async load(): Promise<void> {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      const dragon = await SerpentDragon.load();
      if (this.isDisposed) {
        dragon.dispose();
        return;
      }
      this.dragon = dragon;
      this.group.add(dragon.group);
      this.enter();
    } catch (error) {
      console.warn('SerpentPreview: could not load the dragon', error);
      if (!this.isDisposed) this.setActive(false);
    } finally {
      this.isLoading = false;
    }
  }

  /** Vào sân từ bên trái người chơi, bay sang phải. */
  private enter(): void {
    const { x, z } = this.context.player.position;
    this.heading = this.turning = this.clock = this.orbitTime = this.sweeps = 0;
    this.spin = 1;
    this.isSweeping = false;
    this.untilRoar = SERPENT_ROAR.first;
    this.roarTime = ROAR_TIME;
    this.position.set(x - SERPENT_DRAGON.orbitRadius, 0, z - SERPENT_DRAGON.orbitRadius * 0.6);
    this.dragon?.place(this.position.x, this.position.z, 1, 0);
  }

  /** Chạy nhịp gầm và phát hiệu ứng đúng lúc. Trả về đầu đang ngẩng bao nhiêu, 0..1. */
  private advanceRoar(dt: number, dragon: SerpentDragon): number {
    const { windup, hold, rest, rings, ringGap, shake, rumble, orb } = SERPENT_ROAR;
    const { vfx, shake: shakeCamera, onRoar } = this.context;
    if (this.roarTime >= ROAR_TIME) {
      this.untilRoar -= dt;
      const heading = this.heading + Math.sin(this.clock * SERPENT_DRAGON.weave.speed) * SERPENT_DRAGON.weave.angle;
      if (this.untilRoar > 0 || Math.abs(Math.cos(heading)) < ROAR_FACING) return 0;
      this.roarTime = this.ringsShown = 0;
      this.untilRoar = rest;
    }
    const wasQuiet = this.roarTime < windup;
    this.roarTime += dt;
    const { roarTime } = this;
    const { smoothstep } = THREE.MathUtils;
    const raise = smoothstep(roarTime, 0, windup) * (1 - smoothstep(roarTime, windup + hold, ROAR_TIME));
    const voice = roarTime < windup ? 0 : 1 - smoothstep(roarTime, windup + hold * 0.6, windup + hold);
    dragon.setRoar(raise, voice);
    if (roarTime < windup) return raise;
    if (wasQuiet) {
      dragon.burst();
      dragon.orbAt(this.orb);
      vfx.flashLight(this.orb.x, this.orb.y, this.orb.z, orb.color, orb.light);
      shakeCamera(shake);
      onRoar();
    }
    if (voice > 0) shakeCamera(rumble * voice);
    if (this.ringsShown < rings.length && roarTime >= windup + this.ringsShown * ringGap) {
      vfx.shockwave(this.position.x, this.position.z, rings[this.ringsShown++], orb.color);
    }
    return raise;
  }

  private steer(dt: number): void {
    const { player, arena } = this.context;
    const { speed, turnRate, turnEase, weave, orbitRadius, orbitTime, sweepAngles } = SERPENT_DRAGON;
    const { position, goal } = this;
    const { x } = player.position;
    const z = player.position.z - ORBIT_SHIFT;
    if (this.isSweeping) {
      if (Math.hypot(goal.x - position.x, goal.z - position.z) < ARRIVE) {
        this.isSweeping = false;
        this.orbitTime = 0;
        this.spin = this.spin === 1 ? -1 : 1;
      }
    } else {
      this.orbitTime += dt;
      const angle = Math.atan2((position.z - z) / ORBIT_DEPTH, position.x - x) + LOOK_AHEAD * this.spin;
      this.aim(x + Math.cos(angle) * orbitRadius, z + Math.sin(angle) * orbitRadius * ORBIT_DEPTH);
      if (this.orbitTime >= orbitTime) {
        this.isSweeping = true;
        const sweep = sweepAngles[this.sweeps++ % sweepAngles.length];
        // Lao sang phía xa hơn của trục này, để luôn cắt qua gần người chơi.
        const away = (position.x - x) * Math.cos(sweep) + (position.z - z) * Math.sin(sweep) > 0 ? -1 : 1;
        this.aim(x + Math.cos(sweep) * orbitRadius * 1.4 * away, z + Math.sin(sweep) * orbitRadius * 1.4 * ORBIT_DEPTH * away);
      }
    }
    arena.resolveCircle(this.clear.copy(position), AVOID_RADIUS);
    const ahead = Math.max(0.01, Math.hypot(goal.x - position.x, goal.z - position.z));
    const wanted = Math.atan2(
      (goal.z - position.z) / ahead + (this.clear.z - position.z) * AVOID_STRENGTH,
      (goal.x - position.x) / ahead + (this.clear.x - position.x) * AVOID_STRENGTH,
    );
    const turn = Math.atan2(Math.sin(wanted - this.heading), Math.cos(wanted - this.heading));
    const steering = THREE.MathUtils.clamp(turn * 2.5, -turnRate, turnRate);
    this.turning += (steering - this.turning) * (1 - Math.exp(-dt / turnEase));
    this.heading += this.turning * dt;
    const direction = this.heading + Math.sin(this.clock * weave.speed) * weave.angle;
    position.x += Math.cos(direction) * speed * dt;
    position.z += Math.sin(direction) * speed * dt;
  }

  private aim(x: number, z: number): void {
    const limit = this.context.arena.halfSize - EDGE;
    this.goal.set(THREE.MathUtils.clamp(x, -limit, limit), 0, THREE.MathUtils.clamp(z, -limit, limit));
  }
}
