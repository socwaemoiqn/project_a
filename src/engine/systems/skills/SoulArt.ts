/**
 * @file Hình trói hồn của kiểu kỹ năng hồn phách: quầng sáng và xích quấn quanh con bị trói, chớp sáng lúc nổ.
 * `HomingBehavior` sở hữu; bản thân hồn vẽ bằng `SkillSprites`. Mesh nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { GlowBatch, paintHalo, paintStar, paintStreak } from '../../entities/GlowBatch';

const BURST_TIME = 0.32;
/** Xích và chớp nằm cao chừng này, để không bị cả bầy che. */
const HEIGHT = 1.1;
const CHAIN_WIDTH = 0.2;

interface Burst {
  x: number;
  z: number;
  radius: number;
  color: number;
  age: number;
}

export class SoulArt {
  readonly object = new THREE.Group();
  private readonly halos: GlowBatch;
  private readonly stars: GlowBatch;
  private readonly chains: GlowBatch;
  private readonly bursts: readonly Burst[];
  private nextBurst = 0;
  private readonly billboard = new THREE.Quaternion();
  private readonly position = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();

  /**
   * @param capacity số con bị trói cùng lúc
   * @param chainsEach số xích trên mỗi con
   */
  constructor(capacity: number, chainsEach: number) {
    this.object.name = 'soulSkill';
    this.halos = new GlowBatch('soul-halo', paintHalo(), capacity * 2);
    this.stars = new GlowBatch('soul-star', paintStar(), capacity);
    this.chains = new GlowBatch('soul-chain', paintStreak(), capacity * chainsEach);
    this.bursts = Array.from({ length: capacity }, () => ({ x: 0, z: 0, radius: 0, color: 0, age: BURST_TIME }));
    this.object.add(this.chains.mesh, this.halos.mesh, this.stars.mesh);
  }

  begin(dt: number, camera: THREE.Camera): void {
    this.billboard.copy(camera.quaternion);
    this.halos.begin();
    this.stars.begin();
    this.chains.begin();
    for (const burst of this.bursts) burst.age = Math.min(BURST_TIME, burst.age + dt);
  }

  /** Xích từ con bị trói ra tới một hồn đang xoay quanh nó. */
  addChain(x: number, z: number, soul: THREE.Vector3, color: number): void {
    this.direction.set(soul.x - x, 0, soul.z - z);
    this.chains.addStreak(soul, this.direction, this.billboard, this.direction.length() * 1.5, CHAIN_WIDTH, color, 0.9);
  }

  /** @param tightness 0 lúc vừa trói, 1 là sắp nổ */
  addBind(x: number, z: number, tightness: number, color: number): void {
    this.halos.add(this.position.set(x, HEIGHT * 0.7, z), this.billboard, 1.9 - 0.7 * tightness, color, 0.3 + 0.5 * tightness);
  }

  burst(x: number, z: number, radius: number, color: number): void {
    const burst = this.bursts[this.nextBurst];
    this.nextBurst = (this.nextBurst + 1) % this.bursts.length;
    burst.x = x;
    burst.z = z;
    burst.radius = radius;
    burst.color = color;
    burst.age = 0;
  }

  end(): void {
    for (const { x, z, radius, color, age } of this.bursts) {
      if (age >= BURST_TIME) continue;
      const t = age / BURST_TIME;
      this.position.set(x, HEIGHT, z);
      this.halos.add(this.position, this.billboard, radius * (1.4 + 1.2 * t), color, (1 - t) * 0.8);
      this.stars.add(this.position, this.billboard, radius * (1 + 1.4 * t), color, 1 - t * t);
    }
    this.halos.end();
    this.stars.end();
    this.chains.end();
  }

  clear(): void {
    for (const burst of this.bursts) burst.age = BURST_TIME;
    this.halos.mesh.count = this.stars.mesh.count = this.chains.mesh.count = 0;
  }
}
