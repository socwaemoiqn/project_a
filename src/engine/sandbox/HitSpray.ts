/**
 * @file Tia và giọt văng ra sau lưng mục tiêu khi trúng đòn, theo hướng đòn đánh, mang màu của từng loại quái.
 * `CombatSystem.hurt` gọi qua `VFXManager.hitSpray`. Pool cố định, vẽ cả đám bằng một `GlowBatch`. Không chứa luật chơi.
 */
import * as THREE from 'three';
import { GlowBatch, paintStreak } from '../entities/GlowBatch';
import type { HitStyle } from '../systems/CombatSystem';

/** Loại đòn quyết định văng nhiều hay ít. `kill` là đòn kết liễu, dù do kỹ năng nào. */
export type SprayPower = HitStyle | 'kill';

/** Số tia mỗi lần trúng, và hệ số nhân vào tốc độ lẫn cỡ. */
const SPRAY: Readonly<Record<SprayPower, { count: number; force: number }>> = {
  auto: { count: 4, force: 0.9 },
  light: { count: 5, force: 1 },
  full: { count: 9, force: 1.1 },
  kill: { count: 12, force: 1.3 },
};
/**
 * Hình dạng của chùm tia, mỗi cặp là khoảng ngẫu nhiên. `spread` là nửa góc hình nón (radian), `speed` và `lift` là tốc độ
 * ngang và lên cao, `life` tính bằng giây, `stretch` là độ dài tia trên mỗi đơn vị tốc độ.
 */
const SHAPE = {
  spread: 0.5, speed: [4, 9.5], lift: [0.5, 4], life: [0.2, 0.38], width: [0.11, 0.2], gravity: 15, stretch: 0.085, strength: 1.7,
} as const;
/** Số tia tối đa trên sân. Đầy thì tia mới thay tia cũ nhất. */
const CAPACITY = 256;
/** Số tia mới tối đa mỗi frame, để một chiêu trúng cả bầy không phủ kín sân. */
const FRAME_BUDGET = 96;
/** Tia chạm sàn thì trượt chậm lại ở độ cao này. */
const FLOOR = 0.04;

interface Drop {
  life: number;
  maxLife: number;
  width: number;
  color: number;
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
}

const random = (min: number, max: number): number => min + Math.random() * (max - min);
const between = ([min, max]: readonly [number, number]): number => random(min, max);

/** Geometry, material và texture nằm trong scene nên `SandboxEngine.dispose` tự giải phóng. */
export class HitSpray {
  private readonly batch = new GlowBatch('hitSpray', paintStreak(), CAPACITY);
  private readonly drops: Drop[] = Array.from({ length: CAPACITY }, () => ({
    life: 0, maxLife: 1, width: 0, color: 0, position: new THREE.Vector3(), velocity: new THREE.Vector3(),
  }));
  private next = 0;
  private budget = FRAME_BUDGET;

  get mesh(): THREE.Object3D {
    return this.batch.mesh;
  }

  /**
   * Một chùm tia hình nón bay ra ở phía sau mục tiêu.
   * @param radius bán kính mục tiêu; con to thì tia văng từ xa tâm hơn và to hơn
   * @param directionX,directionZ chiều của đòn đánh, không cần chuẩn hoá. Bằng 0 (sét đánh từ trên xuống) thì văng toả quanh.
   */
  burst(x: number, z: number, radius: number, directionX: number, directionZ: number, color: number, power: SprayPower): void {
    const { count, force } = SPRAY[power];
    const amount = Math.min(count, this.budget);
    this.budget -= amount;
    const hasDirection = Math.hypot(directionX, directionZ) > 0.001;
    const heading = Math.atan2(directionZ, directionX);
    const spread = hasDirection ? SHAPE.spread : Math.PI;
    const bulk = Math.min(1.6, 0.75 + radius * 0.6);
    for (let i = 0; i < amount; i++) {
      const drop = this.drops[this.next];
      this.next = (this.next + 1) % CAPACITY;
      const angle = heading + random(-spread, spread);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const speed = between(SHAPE.speed) * force;
      // Nhích về phía camera một chút, để tia không chìm trong tấm hình của quái.
      drop.position.set(x + cos * radius * 0.9, random(0.65, 1.15) * bulk, z + sin * radius * 0.9 + 0.3);
      drop.velocity.set(cos * speed, between(SHAPE.lift) * force, sin * speed);
      drop.life = drop.maxLife = between(SHAPE.life);
      drop.width = between(SHAPE.width) * force * bulk;
      drop.color = color;
    }
  }

  update(dt: number, billboard: THREE.Quaternion): void {
    const { batch } = this;
    this.budget = FRAME_BUDGET;
    batch.begin();
    for (const drop of this.drops) {
      if (drop.life <= 0) continue;
      drop.life -= dt;
      if (drop.life <= 0) continue;
      const { position, velocity } = drop;
      velocity.y -= SHAPE.gravity * dt;
      position.addScaledVector(velocity, dt);
      if (position.y < FLOOR) {
        position.y = FLOOR;
        velocity.set(velocity.x * 0.3, 0, velocity.z * 0.3);
      }
      const remaining = drop.life / drop.maxLife;
      const width = drop.width * Math.sqrt(remaining);
      // Bay nhanh thì thành tia dài, chậm lại thì thu về thành giọt.
      const length = Math.max(width * 1.6, velocity.length() * SHAPE.stretch);
      batch.addStreak(position, velocity, billboard, length, width, drop.color, SHAPE.strength * Math.min(1, remaining * 2));
    }
    batch.end();
  }
}
