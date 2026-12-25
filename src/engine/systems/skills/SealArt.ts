/**
 * @file Hình của kiểu kỹ năng đặt ấn: ấn tròn xoay trên sàn, lá bùa lơ lửng, xích sáng nối các ấn và cột sáng lúc nổ.
 * `SealBehavior` sở hữu. Mọi mesh nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { GlowBatch, paintHalo, paintStreak } from '../../entities/GlowBatch';
import { paintPixels, SpriteBatch } from '../../entities/SpriteBatch';
import { GroundDiscs } from './GroundDiscs';

const BURST_TIME = 0.35;
const TALISMAN_Y = 0.75;
/** Số xích nối nhiều nhất trên mỗi ấn. */
const LINKS_PER_SEAL = 6;
const LINK_Y = 0.25;

/** Lá bùa vàng chữ đỏ. */
const TALISMAN = [
  'dyyyyyd',
  'yyyryyy',
  'yrrrrry',
  'yyyryyy',
  'yyrrryy',
  'yryryry',
  'yyyryyy',
  'yrrrrry',
  'yryyyry',
  'yrrrrry',
  'dyyyyyd',
  '.d.y.d.',
];
const TALISMAN_COLORS = { y: '#f3d77a', d: '#a9812f', r: '#b3171c' };

interface Burst {
  x: number;
  z: number;
  radius: number;
  color: number;
  age: number;
}

export class SealArt {
  readonly object = new THREE.Group();
  private readonly discs: GroundDiscs;
  private readonly talismans: SpriteBatch;
  private readonly streaks: GlowBatch;
  private readonly halos: GlowBatch;
  private readonly bursts: readonly Burst[];
  private nextBurst = 0;
  private clock = 0;
  private readonly billboard = new THREE.Quaternion();
  private readonly position = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();

  /** @param capacity số ấn nhiều nhất trên sân */
  constructor(capacity: number) {
    this.object.name = 'sealSkill';
    this.discs = new GroundDiscs('seal-disc', capacity, SEAL, true);
    this.talismans = new SpriteBatch('seal-talisman', paintPixels(TALISMAN, TALISMAN_COLORS), 0.32, 0.55, capacity);
    this.streaks = new GlowBatch('seal-streak', paintStreak(), capacity * (LINKS_PER_SEAL * 2 + 1));
    this.halos = new GlowBatch('seal-halo', paintHalo(), capacity);
    this.bursts = Array.from({ length: capacity }, () => ({ x: 0, z: 0, radius: 0, color: 0, age: BURST_TIME }));
    this.object.add(this.discs.mesh, this.talismans.mesh, this.streaks.mesh, this.halos.mesh);
  }

  begin(dt: number, camera: THREE.Camera): void {
    this.clock += dt;
    this.billboard.copy(camera.quaternion);
    this.discs.begin(dt);
    this.talismans.begin();
    this.streaks.begin();
    this.halos.begin();
    for (const burst of this.bursts) burst.age = Math.min(BURST_TIME, burst.age + dt);
  }

  /**
   * @param armed phần đã khắc xong, 0..1
   * @param fade 1 là còn lâu mới hết hạn, về 0 thì tắt
   * @param isLit ấn bên cạnh vừa nổ, sắp tới lượt ấn này
   */
  addSeal(x: number, z: number, radius: number, color: number, armed: number, fade: number, isLit: boolean): void {
    this.discs.add(x, z, radius, color, armed * fade, isLit ? 1 : 0);
    this.position.set(x, TALISMAN_Y * armed + 0.08 * Math.sin(this.clock * 3 + x), z);
    this.talismans.add(this.position, this.billboard, armed * Math.min(1, fade * 2), 0xffffff);
  }

  /** Xích sáng nối hai ấn. Hai vệt ngược chiều, để hai đầu đều sáng. */
  addLink(fromX: number, fromZ: number, toX: number, toZ: number, color: number): void {
    const length = Math.hypot(toX - fromX, toZ - fromZ);
    if (length < 0.01) return;
    const strength = 0.55 + 0.25 * Math.sin(this.clock * 8 + fromX);
    this.direction.set(toX - fromX, 0, toZ - fromZ);
    this.streaks.addStreak(this.position.set(toX, LINK_Y, toZ), this.direction, this.billboard, length, 0.16, color, strength);
    this.direction.negate();
    this.streaks.addStreak(this.position.set(fromX, LINK_Y, fromZ), this.direction, this.billboard, length, 0.16, color, strength);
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
      const height = radius * (1.4 + 2 * Math.min(1, t * 4));
      // Cột sáng: chân đậm ở sàn, ngọn tan dần lên trời.
      this.streaks.addStreak(this.position.set(x, 0, z), DOWN, this.billboard, height, radius * 1.1 * (1 - t * 0.6), color, (1 - t * t) * 0.8);
      this.halos.add(this.position.set(x, 0.5, z), this.billboard, radius * (2.2 + t), color, (1 - t) * 0.45);
    }
    this.discs.end();
    this.talismans.end();
    this.streaks.end();
    this.halos.end();
  }

  clear(): void {
    for (const burst of this.bursts) burst.age = BURST_TIME;
    this.discs.clear();
    this.talismans.mesh.count = this.streaks.mesh.count = this.halos.mesh.count = 0;
  }
}

const DOWN = new THREE.Vector3(0, -1, 0);

/** Ấn cấm chế: hai vòng, một ngôi sao tám cánh xoay và các nét khắc. `state.x` là độ hiện, `state.y` là 1 khi sắp nổ. */
const SEAL = /* glsl */ `
  float turn = uTime * (0.7 + state.y * 9.0);
  vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
  vec2 d = vec2(q.x + q.y, q.x - q.y) * 0.7071;
  float square = min(abs(max(abs(q.x), abs(q.y)) - 0.52), abs(max(abs(d.x), abs(d.y)) - 0.52));
  float rings = smoothstep(0.035, 0.012, abs(r - 0.93)) + smoothstep(0.03, 0.01, abs(r - 0.78));
  float runes = step(0.8, r) * step(r, 0.9) * step(0.45, fract((angle - turn * 0.6) * 3.8197)) * step(0.3, hash(vec2(floor((angle - turn * 0.6) * 3.8197), 3.0)));
  float eye = smoothstep(0.03, 0.01, abs(r - 0.2)) + smoothstep(0.14, 0.05, r);
  float lines = rings + smoothstep(0.03, 0.01, square) + runes * 0.8 + eye;
  float pulse = 0.75 + 0.25 * sin(uTime * 4.0 + vWorld.x);
  a = (lines * 0.9 * pulse + smoothstep(1.0, 0.5, r) * 0.3) * step(r, 0.97) * state.x;
  color = mix(vColor, vec3(1.0), clamp(lines * 0.08 + state.y * 0.3, 0.0, 1.0));
`;
