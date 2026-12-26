/**
 * @file Bản bay thử của Thanh Mộc Giao Long: bật từ bảng Debug thì rồng lượn quanh người chơi, thỉnh thoảng lao cắt qua sân.
 * Chỉ để xem dáng bay, không gây và không nhận sát thương. Hình ở `SerpentDragon`, số liệu ở serpentDragon.ts.
 */
import * as THREE from 'three';
import { SERPENT_DRAGON } from '../../data/serpentDragon';
import type { CharacterController } from '../character/CharacterController';
import { SerpentDragon } from '../entities/SerpentDragon';
import type { FrameContext, GameSystem } from '../systems/GameSystem';
import type { ArenaBuilder } from './ArenaBuilder';

export interface SerpentPreviewContext {
  player: CharacterController;
  arena: ArenaBuilder;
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
  private readonly position = new THREE.Vector3();
  private readonly goal = new THREE.Vector3();
  /** Chỗ gần nhất còn cách cột và tường đủ xa. */
  private readonly clear = new THREE.Vector3();

  constructor(private readonly context: SerpentPreviewContext) {}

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
  }

  update(dt: number, { camera }: FrameContext): void {
    if (!this.active || !this.dragon) return;
    this.clock += dt;
    this.steer(dt);
    this.dragon.update(dt, this.position.x, this.position.z, camera);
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
    this.position.set(x - SERPENT_DRAGON.orbitRadius, 0, z - SERPENT_DRAGON.orbitRadius * 0.6);
    this.dragon?.place(this.position.x, this.position.z, 1, 0);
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
