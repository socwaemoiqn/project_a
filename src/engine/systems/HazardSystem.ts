/**
 * @file Tác dụng của môi trường lên trận đánh: thùng dầu nổ, vũng nước dẫn sét, linh tuyền hồi máu, cây đổ đè quái rồi chặn đường. Vũng nước có hai kiểu vẽ, sân chọn bằng `look.paintedWater`.
 * `EnvironmentSystem` gọi khi vật vỡ hoặc khi sét đánh; sát thương đi qua `CombatSystem.hurt` với nguồn `environment`. Số liệu ở `HAZARDS`, `PROPS` trong src/data/environment.ts.
 */
import * as THREE from 'three';
import type { ArenaDefinition } from '../../data/arenas';
import { HAZARDS, type HazardDamage, type HazardSound } from '../../data/environment';
import type { CharacterController } from '../character/CharacterController';
import { Enemy } from '../entities/Enemy';
import { ExplosionArt } from '../entities/ExplosionArt';
import { GlowBatch, paintHalo } from '../entities/GlowBatch';
import type { DamageNumbers } from '../sandbox/DamageNumbers';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem, CombatTarget } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import { GroundDiscs } from './skills/GroundDiscs';

export interface HazardContext {
  player: CharacterController;
  combat: CombatSystem;
  vfx: VFXManager;
  numbers: DamageNumbers;
  playSound(name: HazardSound): void;
  shake(amount: number): void;
}

const MAX_PUDDLES = 16;
const FIRE_COLOR = 0xff8a3a;
const SHOCK_COLOR = 0xb9a2ff;
const SPRING_COLOR = 0x6dffd0;
/** Đốm sáng bay lên từ linh tuyền: số đốm, bay cao và nhanh bao nhiêu. */
const SPARKLE = { count: 6, rise: 1.6, speed: 0.38 };
const MAX_SPRINGS = 4;
/** Số tia sét nhảy giữa các con trong một vũng. */
const MAX_BOLTS = 4;
/** Trên trận đồ và bóng bake sẵn, dưới bóng tiếp xúc và vùng cảnh báo. */
const FLOOR = 0.012;

interface Puddle {
  x: number;
  z: number;
  radius: number;
  /** Số giây còn lại. `Infinity` là vũng có sẵn của sân. */
  life: number;
  /** Đang có điện, 1 lúc mới dính rồi giảm về 0. Trong lúc đó không dính thêm lần nữa. */
  shock: number;
}

interface Spring {
  readonly x: number;
  readonly z: number;
  /** Phần máu còn hồi được, 0..1 của cả tuyền. */
  charge: number;
  /** Đã cạn, đang chờ đầy lại. */
  isDry: boolean;
}

export class HazardSystem implements GameSystem {
  readonly group = new THREE.Group();
  private readonly explosions: ExplosionArt;
  private readonly plainWater = new GroundDiscs('puddles', MAX_PUDDLES, WATER, false, FLOOR);
  private readonly paintedWater = new GroundDiscs('puddles-painted', MAX_PUDDLES, PAINTED_WATER, false, FLOOR);
  /** Hình vũng nước của sân đang đứng, theo `look.paintedWater`. */
  private water = this.plainWater;
  private readonly pool = new GroundDiscs('springs', MAX_SPRINGS, SPRING, false, FLOOR + 0.06);
  private readonly glow = new GlowBatch('spring-glow', paintHalo(), MAX_SPRINGS * SPARKLE.count);
  private puddles: Puddle[] = [];
  private springs: Spring[] = [];
  private time = 0;
  /** Số giây tới lần hồi máu kế. */
  private healTick = 0;
  private readonly targets: CombatTarget[] = [];
  private readonly shocked: CombatTarget[] = [];
  private readonly spot = new THREE.Vector3();
  private readonly billboard = new THREE.Quaternion();

  constructor(private readonly context: HazardContext) {
    let seed = 131;
    this.explosions = new ExplosionArt(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
    this.group.name = 'hazards';
    // Nước nằm dưới mọi vùng cảnh báo.
    this.plainWater.mesh.renderOrder = this.paintedWater.mesh.renderOrder = this.pool.mesh.renderOrder = -1;
    this.group.add(this.plainWater.mesh, this.paintedWater.mesh, this.pool.mesh, this.glow.mesh, this.explosions.mesh);
  }

  /** Dựng lại vũng nước và linh tuyền của sân. */
  populate({ pools = [], props = [], look }: ArenaDefinition): void {
    this.water.clear();
    this.water = look?.paintedWater ? this.paintedWater : this.plainWater;
    this.puddles = pools.map(([x, z, radius]) => ({ x, z, radius, life: Infinity, shock: 0 }));
    this.springs = props.filter(([id]) => id === 'spring').map(([, x, z]) => ({ x, z, charge: 1, isDry: false }));
    this.explosions.clear();
    // Trong thôn hệ thống này không được cập nhật, nên hình của sân trước phải xoá ngay ở đây.
    this.water.clear();
    this.pool.clear();
    this.glow.mesh.count = 0;
  }

  explode(x: number, z: number, radius: number, damage: HazardDamage): void {
    const { combat, vfx, shake, playSound } = this.context;
    combat.findTouching(x, z, radius, this.targets);
    for (const target of this.targets) {
      const at = this.pointOf(target, x, z);
      this.hurt(target, damage, at.x - x, at.z - z, FIRE_COLOR);
    }
    this.explosions.play(x, z, radius);
    vfx.shockwave(x, z, radius, FIRE_COLOR);
    vfx.sparkBurst(x, 0.7, z, 0, 18, 0xffc53d);
    vfx.flashLight(x, 1.4, z, FIRE_COLOR, 14);
    shake(0.45);
    playSound('explosion');
  }

  /** Nước đổ ra sàn. Đầy chỗ thì vũng tạm cũ nhất mất đi. */
  pour(x: number, z: number, radius: number, seconds: number): void {
    if (this.puddles.length >= MAX_PUDDLES) {
      const oldest = this.puddles.findIndex(({ life }) => life < Infinity);
      if (oldest < 0) return;
      this.puddles.splice(oldest, 1);
    }
    this.puddles.push({ x, z, radius, life: seconds, shock: 0 });
    this.context.playSound('splash');
  }

  /** Sét chạm vào nước: điện lan khắp vũng và sang các vũng chạm nhau. */
  conduct(x: number, z: number, radius: number): void {
    this.shocked.length = 0;
    let hasShock = false;
    for (const puddle of this.puddles) if (isTouching(puddle, x, z, radius)) hasShock = this.electrify(puddle) || hasShock;
    if (hasShock) this.context.playSound('electric');
  }

  /** Thân cây đổ xuống dải đất dài `length`, tính từ gốc. */
  crush(x: number, z: number, directionX: number, directionZ: number, length: number, width: number, damage: HazardDamage): void {
    const { combat, vfx, shake, playSound } = this.context;
    combat.findTouching(x + (directionX * length) / 2, z + (directionZ * length) / 2, length / 2 + width, this.targets);
    for (const target of this.targets) {
      const at = this.pointOf(target, x, z);
      const dx = at.x - x;
      const dz = at.z - z;
      const along = dx * directionX + dz * directionZ;
      const side = dz * directionX - dx * directionZ;
      if (along < -target.radius || along > length + target.radius || Math.abs(side) > width / 2 + target.radius) continue;
      // Văng sang hai bên thân cây.
      const push = Math.sign(side) || 1;
      this.hurt(target, damage, -directionZ * push, directionX * push, 0xc9a36a);
    }
    for (let step = 0.25; step <= 1; step += 0.25) vfx.mistRing(x + directionX * length * step, z + directionZ * length * step, 0.3, 5);
    shake(0.35);
    playSound('treeFall');
  }

  update(dt: number, { billboard, canFight }: FrameContext): void {
    this.time += dt;
    this.billboard.copy(billboard);
    this.explosions.update(dt, billboard);
    this.water.begin(dt);
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const puddle = this.puddles[i];
      puddle.life -= dt;
      puddle.shock = Math.max(0, puddle.shock - dt / HAZARDS.shock.seconds);
      if (puddle.life <= 0) this.puddles.splice(i, 1);
    }
    for (const { x, z, radius, life, shock } of this.puddles) this.water.add(x, z, radius, SHOCK_COLOR, Math.min(1, life / 3), shock);
    this.water.end();
    this.updateSprings(dt, canFight);
  }

  reset(): void {
    this.puddles = this.puddles.filter(({ life }) => life === Infinity);
    for (const puddle of this.puddles) puddle.shock = 0;
    for (const spring of this.springs) {
      spring.charge = 1;
      spring.isDry = false;
    }
    this.explosions.clear();
  }

  /** Chỗ chạm của mục tiêu với điểm `(x, z)`: với rồng là điểm trên thân gần nhất, còn lại là chỗ đứng. */
  private pointOf(target: CombatTarget, x: number, z: number): { x: number; z: number } {
    return target instanceof Enemy && target.serpent ? target.serpent.contactAt(x, z) : target.position;
  }

  /** @returns false nếu vũng này vừa dính điện, chưa dính tiếp được */
  private electrify(puddle: Puddle): boolean {
    if (puddle.shock > 0) return false;
    puddle.shock = 1;
    const { combat, vfx } = this.context;
    const targets: CombatTarget[] = [];
    combat.findTouching(puddle.x, puddle.z, puddle.radius, targets);
    let bolts = 0;
    let fromX = puddle.x;
    let fromZ = puddle.z;
    for (const target of targets) {
      if (this.shocked.includes(target)) continue;
      this.shocked.push(target);
      const { x, z } = this.pointOf(target, puddle.x, puddle.z);
      if (bolts++ < MAX_BOLTS) vfx.bolt(fromX, 0.35, fromZ, x, 0.6, z, this.billboard, SHOCK_COLOR);
      fromX = x;
      fromZ = z;
      this.hurt(target, HAZARDS.shock, x - puddle.x, z - puddle.z, SHOCK_COLOR);
    }
    for (const other of this.puddles) if (other !== puddle && isTouching(other, puddle.x, puddle.z, puddle.radius)) this.electrify(other);
    return true;
  }

  /** Sát thương theo phần máu tối đa, để vật trên sân có ích từ đầu tới cuối ván. Boss và tinh anh chịu phần nhỏ hơn. */
  private hurt(target: CombatTarget, { share, majorShare, flat, knockback, stun }: HazardDamage, directionX: number, directionZ: number, color: number): void {
    const enemy = target instanceof Enemy ? target : null;
    const isMajor = enemy !== null && (enemy.isBoss || enemy.championId !== null);
    const damage = enemy ? enemy.maxHp * (isMajor ? majorShare : share) : flat;
    if (!this.context.combat.hurt(target, { damage, knockback, directionX, directionZ, isFixed: true }, color, 'environment')) return;
    if (stun && enemy?.isAlive && !isMajor) enemy.stun(stun);
  }

  private updateSprings(dt: number, canFight: boolean): void {
    const { player, numbers, vfx, playSound } = this.context;
    const { radius, share, interval, total, recharge } = HAZARDS.spring;
    this.healTick = Math.max(0, this.healTick - dt);
    this.pool.begin(dt);
    this.glow.begin();
    for (const spring of this.springs) {
      const { x, z } = spring;
      const isInside = Math.hypot(player.position.x - x, player.position.z - z) <= radius;
      if (spring.isDry) {
        spring.charge = Math.min(1, spring.charge + dt / recharge);
        if (spring.charge === 1) spring.isDry = false;
      } else if (isInside && canFight && this.healTick === 0) {
        const gained = player.heal(share);
        // Đầy máu thì tuyền không hao.
        if (gained > 0) {
          this.healTick = interval;
          if (spring.charge === 1) playSound('heal');
          spring.charge = Math.max(0, spring.charge - share / total);
          spring.isDry = spring.charge < 0.001;
          numbers.spawn(player.position.x, 1.9, player.position.z + 0.3, gained, 0x7dff8a, 1);
          vfx.sparkBurst(player.position.x, 0.7, player.position.z + 0.2, 0, 5, SPRING_COLOR);
        }
      }
      const strength = spring.isDry ? spring.charge * 0.35 : 0.35 + 0.65 * spring.charge;
      this.pool.add(x, z, HAZARDS.spring.basin, SPRING_COLOR, strength, isInside && !spring.isDry ? 1 : 0);
      if (spring.isDry) continue;
      for (let i = 0; i < SPARKLE.count; i++) {
        const age = (this.time * SPARKLE.speed + i / SPARKLE.count) % 1;
        const angle = i * 2.4 + this.time * 0.6;
        this.spot.set(x + Math.cos(angle) * 0.4, 0.2 + age * SPARKLE.rise, z + Math.sin(angle) * 0.4);
        this.glow.add(this.spot, this.billboard, 0.2, SPRING_COLOR, Math.sin(age * Math.PI) * 0.9 * strength);
      }
    }
    this.pool.end();
    this.glow.end();
  }
}

function isTouching(puddle: Puddle, x: number, z: number, radius: number): boolean {
  return Math.hypot(puddle.x - x, puddle.z - z) <= puddle.radius + radius;
}

/** Vũng nước mép lồi lõm: đáy sẫm, ánh trời loang, gợn lăn tăn; `state` là độ rõ và lượng điện đang chạy. */
const WATER = /* glsl */ `
  float edge = 0.86 - noise(p * 1.8 + vColor.r + vWorld * 0.35) * 0.34 + noise(p * 4.5) * 0.06;
  float inside = smoothstep(edge, edge - 0.05, r);
  float depth = smoothstep(edge, edge - 0.45, r);
  float swell = noise(vWorld * 2.2 + vec2(uTime * 0.35, -uTime * 0.22)) * 0.6 + noise(vWorld * 5.0 - uTime * 0.4) * 0.4;
  color = mix(vec3(0.17, 0.2, 0.15), vec3(0.06, 0.13, 0.14), depth);
  color += vec3(0.34, 0.46, 0.44) * smoothstep(0.52, 0.85, swell) * 0.5;
  // Viền nước bắt sáng.
  color += vec3(0.5, 0.62, 0.6) * smoothstep(0.07, 0.0, abs(r - edge + 0.06)) * 0.22;
  a = inside * mix(0.4, 0.72, depth) * state.x;
  float vein = abs(noise(vWorld * 3.4 + floor(uTime * 16.0) * 3.7) - 0.5);
  float arc = smoothstep(0.05, 0.0, vein) * state.y;
  color = mix(color, mix(vColor, vec3(1.0), 0.55), max(arc, state.y * 0.25));
  a = max(a, inside * arc);
`;

/**
 * Vũng nước vẽ tay: bờ đất ướt, nước sâu dần theo từng mảng màu, viền bọt đứt quãng, vân sáng dưới đáy và vệt trời phản
 * chiếu. Lúc dẫn điện vẫn là tia tím như `WATER`.
 */
const PAINTED_WATER = /* glsl */ `
  float edge = 0.82 - noise(p * 1.8 + vColor.r + vWorld * 0.35) * 0.3 + noise(p * 4.5) * 0.06;
  float inside = smoothstep(edge, edge - 0.025, r);
  float bank = smoothstep(edge + 0.17, edge + 0.03, r + noise(vWorld * 7.0) * 0.05);
  float depth = clamp((edge - r) / 0.55, 0.0, 1.0);
  // Ba mảng màu mép mềm, như tô bằng cọ.
  float wash = depth + (noise(vWorld * 2.6) - 0.5) * 0.25;
  vec3 water = mix(vec3(0.105, 0.19, 0.115), vec3(0.035, 0.125, 0.12), smoothstep(0.16, 0.3, wash));
  water = mix(water, vec3(0.012, 0.062, 0.088), smoothstep(0.5, 0.68, wash));
  vec2 flow = vWorld * 2.4 + vec2(noise(vWorld * 1.7 + uTime * 0.25), noise(vWorld * 1.7 - uTime * 0.2)) * 1.6;
  float caustic = smoothstep(0.09, 0.0, abs(noise(flow) - 0.5)) * (1.0 - depth * 0.7);
  water += vec3(0.16, 0.3, 0.2) * caustic * 0.55;
  float sky = smoothstep(0.62, 0.78, noise(vec2(vWorld.x * 1.1 + uTime * 0.12, vWorld.y * 3.2)));
  water += vec3(0.13, 0.23, 0.3) * sky * depth;
  float glint = smoothstep(0.83, 0.93, noise(vWorld * vec2(5.0, 11.0) + vec2(uTime * 0.6, 0.0)));
  water += vec3(0.6, 0.75, 0.7) * glint * 0.5;
  float broken = smoothstep(0.3, 0.6, noise(vWorld * 4.0 + uTime * 0.3));
  float foam = smoothstep(0.045, 0.012, abs(r - edge + 0.035 + sin(uTime * 1.4 + angle * 3.0) * 0.008)) * (0.25 + 0.75 * broken);
  water = mix(water, vec3(0.45, 0.56, 0.42), foam * 0.85);
  color = mix(vec3(0.045, 0.036, 0.016), water, inside);
  a = max(inside * mix(0.82, 0.93, depth), bank * 0.55) * state.x;
  float vein = abs(noise(vWorld * 3.4 + floor(uTime * 16.0) * 3.7) - 0.5);
  float arc = smoothstep(0.05, 0.0, vein) * state.y;
  color = mix(color, mix(vColor, vec3(1.0), 0.55), max(arc, state.y * 0.3) * inside);
  a = max(a, inside * arc);
`;

/** Mặt linh tuyền: nước ngọc xoáy vào giữa, sáng theo lượng còn lại. */
const SPRING = /* glsl */ `
  float swirl = noise(vec2(angle * 1.2 + r * 3.0 - uTime * 0.9, r * 4.0 + uTime * 0.5)) * 0.6 + noise(p * 5.0 + uTime * 0.6) * 0.4;
  float ripple = 0.5 + 0.5 * sin(r * 22.0 - uTime * (3.0 + state.y * 5.0));
  color = mix(vec3(0.05, 0.16, 0.17), vColor * 0.75, state.x * (0.35 + swirl * 0.8));
  color += vec3(0.7, 1.0, 0.92) * smoothstep(0.62, 0.8, swirl) * state.x * 0.6;
  color += vColor * ripple * ripple * state.y * 0.25 * (1.0 - r);
  a = smoothstep(1.0, 0.94, r) * 0.95;
`;
