/**
 * @file Hình của kiểu kỹ năng cầu lửa: quả cầu kéo đuôi lửa, chớp nổ, vùng cháy trên sàn và các ngọn lửa pixel.
 * `MeteorBehavior` sở hữu. Mọi mesh nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { GlowBatch, paintHalo, paintStreak } from '../../entities/GlowBatch';
import { paintPixels, SpriteBatch } from '../../entities/SpriteBatch';
import { GroundDiscs } from './GroundDiscs';

/** Cầu lửa rơi chéo từ phía trên bên trái: lệch và cao chừng này so với chỗ chạm đất. */
const FROM_X = -3.2;
const FROM_Y = 8;
const FROM_Z = -1.2;
/** Chớp nổ kéo dài chừng này giây sau khi chạm đất. */
const FLASH_TIME = 0.22;
/** Số ngọn lửa trên mỗi vùng cháy. */
const FLAMES = 7;
const FLAME_FPS = 9;

const BALL = [
  '......rrrr..',
  '..rr.rooooor',
  '.r.rrooyyyor',
  'rroorooywwyo',
  '..rooooywwyo',
  'r.rroooyyyor',
  '.rr..rooooor',
  '......rrrr..',
];
const FLAME_A = [
  '...r....',
  '...rr...',
  '.r.ror..',
  '.rroor.r',
  'rrooyorr',
  'royyyyor',
  'roywwyor',
  '.roywyr.',
];
const FLAME_B = [
  '....r...',
  '..rr....',
  '..ror.r.',
  'r.roorr.',
  'rroyoorr',
  'royyyyor',
  'roywwyor',
  '.rywyor.',
];
const FIRE_COLORS = { r: '#d9381e', o: '#ff7a24', y: '#ffc53d', w: '#fff3c4' };

export class FireArt {
  readonly object = new THREE.Group();
  private readonly balls: SpriteBatch;
  private readonly flames: readonly SpriteBatch[];
  private readonly glows: GlowBatch;
  private readonly tails: GlowBatch;
  private readonly ground: GroundDiscs;
  private readonly billboard = new THREE.Quaternion();
  private readonly roll = new THREE.Quaternion();
  private readonly position = new THREE.Vector3();
  private readonly fall = new THREE.Vector3(-FROM_X, -FROM_Y, -FROM_Z);
  private readonly facing = new THREE.Vector3();

  /** @param capacity số cầu lửa và vùng cháy cùng lúc */
  constructor(capacity: number) {
    this.object.name = 'meteorSkill';
    this.balls = new SpriteBatch('meteor-ball', paintPixels(BALL, FIRE_COLORS), 1.5, 1, capacity);
    this.flames = [FLAME_A, FLAME_B].map((rows, i) => new SpriteBatch(`meteor-flame-${i}`, paintPixels(rows, FIRE_COLORS), 1, 1, capacity * FLAMES));
    this.glows = new GlowBatch('meteor-glow', paintHalo(), capacity * 2);
    this.tails = new GlowBatch('meteor-tail', paintStreak(), capacity);
    this.ground = new GroundDiscs('meteor-ground', capacity, SCORCH, false);
    this.object.add(this.ground.mesh, this.balls.mesh, ...this.flames.map(({ mesh }) => mesh), this.tails.mesh, this.glows.mesh);
  }

  begin(dt: number, camera: THREE.Camera): void {
    this.billboard.copy(camera.quaternion);
    // Hướng rơi nhìn trên màn hình, để đầu cầu lửa chúc đúng chiều.
    this.facing.copy(this.fall).applyQuaternion(this.roll.copy(this.billboard).invert());
    this.roll.setFromAxisAngle(FORWARD, Math.atan2(this.facing.y, this.facing.x)).premultiply(this.billboard);
    this.balls.begin();
    this.glows.begin();
    this.tails.begin();
    this.ground.begin(dt);
    for (const batch of this.flames) batch.begin();
  }

  /** @param progress phần đường rơi đã đi, 0..1 */
  addBall(x: number, z: number, progress: number, radius: number, color: number): void {
    const left = 1 - progress * progress;
    this.position.set(x + FROM_X * left, 0.3 + FROM_Y * left, z + FROM_Z * left);
    this.balls.add(this.position, this.roll, radius * 0.75, 0xffffff);
    this.tails.addStreak(this.position, this.fall, this.billboard, radius * 2.6, radius * 1.1, color, 0.9);
    this.glows.add(this.position, this.billboard, radius * 2.4, color, 0.6);
  }

  /** @param burnt phần thời gian cháy đã qua, 0..1. `age` là số giây từ lúc chạm đất */
  addFire(x: number, z: number, radius: number, burnt: number, age: number, color: number): void {
    this.ground.add(x, z, radius, color, burnt, x * 3.1 + z);
    if (age < FLASH_TIME) {
      const flash = age / FLASH_TIME;
      this.position.set(x, 0.6, z);
      this.glows.add(this.position, this.billboard, radius * (2 + 1.6 * flash), color, 1 - flash);
    }
    // Lửa bùng lên lúc nổ, rồi thấp dần tới khi tắt.
    const height = (1 + 0.9 * Math.max(0, 1 - age / 0.3)) * Math.min(1, (1 - burnt) * 3);
    for (let i = 0; i < FLAMES; i++) {
      const angle = i * 2.4 + x;
      const distance = radius * 0.82 * Math.sqrt((i + 0.3) / FLAMES);
      const size = radius * (0.42 + 0.1 * Math.sin(age * 11 + i * 2)) * height;
      this.position.set(x + Math.cos(angle) * distance, size * 0.42, z + Math.sin(angle) * distance);
      this.flames[(Math.floor(age * FLAME_FPS) + i) % 2].add(this.position, this.billboard, size, 0xffffff);
    }
  }

  end(): void {
    this.balls.end();
    this.glows.end();
    this.tails.end();
    this.ground.end();
    for (const batch of this.flames) batch.end();
  }

  clear(): void {
    this.balls.mesh.count = this.glows.mesh.count = this.tails.mesh.count = 0;
    for (const { mesh } of this.flames) mesh.count = 0;
    this.ground.clear();
  }
}

const FORWARD = new THREE.Vector3(0, 0, 1);

/** Đất cháy sém có than hồng nứt sáng. `state.x` là phần thời gian cháy đã qua, `state.y` là hạt giống. */
const SCORCH = /* glsl */ `
  float rough = noise(vWorld * 2.2 + state.y);
  float edge = r + (rough - 0.5) * 0.3;
  float ember = smoothstep(0.42, 0.62, noise(vWorld * 4.0 + vec2(state.y, -uTime * 0.6)));
  float heat = (1.0 - state.x) * smoothstep(1.0, 0.3, edge);
  a = smoothstep(1.0, 0.78, edge) * (1.0 - smoothstep(0.75, 1.0, state.x)) * 0.85;
  color = mix(vec3(0.09, 0.045, 0.03), vColor, ember * heat);
  color += vec3(0.5, 0.32, 0.08) * ember * ember * heat;
`;
