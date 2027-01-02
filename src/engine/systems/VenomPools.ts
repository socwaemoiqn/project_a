/**
 * @file Vũng độc đọng trên sàn của Độc Chu: đứng trong vũng thì mất máu và dính độc (đỡ không chặn được), hết giờ thì tan.
 * Đòn `pool` ở enemySpecials.ts thả vũng; sát thương đi qua `CombatSystem.hitPlayer`, số liệu ở `specials` trong enemies.json.
 * `reset` xoá mọi vũng: ván mới, boss ra, hết trận và Thiên Nghịch Châu quay ngược.
 */
import { HORDE_COMBAT, VENOM_POOL } from '../../data/enemies';
import type { CharacterController } from '../character/CharacterController';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import { GroundDiscs } from './skills/GroundDiscs';

/** Vũng loang ra và tan đi trong chừng này giây. */
const FADE = { in: 0.25, out: 0.6 } as const;
const COLOR = 0x7ee03a;

/** Mép loang lổ, lòng sẫm, có bọt nổi. `state.x` là độ đậm, `state.y` lệch pha giữa các vũng. */
const POOL = /* glsl */ `
  float edge = 0.86 + (noise(vec2(angle * 3.0 + state.y, uTime * 0.6)) - 0.5) * 0.26;
  float body = 1.0 - smoothstep(edge - 0.05, edge, r);
  float rim = smoothstep(edge - 0.22, edge - 0.05, r) * body;
  float bubbles = smoothstep(0.72, 0.8, noise(p * 6.0 + vec2(state.y, uTime * 0.9))) * body;
  color = mix(vColor * 0.28, vColor, max(rim, bubbles));
  a = body * (0.68 + rim * 0.25 + bubbles * 0.3) * state.x;
`;

interface Pool {
  x: number;
  z: number;
  radius: number;
  damage: number;
  /** Đã đọng bao lâu, và đọng tất cả bao lâu. Hết giờ hoặc chưa dùng thì `time >= duration`. */
  time: number;
  duration: number;
  /** Có thì đây là hố làm chậm chừng này giây, không gây độc. */
  slows: number;
  /** Vũng của boss hoặc tinh anh. */
  isFromMajor: boolean;
}

/** Màu hố hồn làm chậm. */
const SLOW_COLOR = 0x6a2fb8;

export class VenomPools implements GameSystem {
  /** Còn bao lâu vũng mới trúng tiếp. Cú bị đỡ không cho bất tử, nên thiếu nhịp này thì đỡ trong vũng là vỡ trận ngay. */
  private wait = 0;
  private readonly discs = new GroundDiscs('venom-pools', VENOM_POOL.max, POOL, false, 0.012);
  readonly mesh = this.discs.mesh;
  private readonly pools: readonly Pool[] = Array.from({ length: VENOM_POOL.max }, () => ({ x: 0, z: 0, radius: 0, damage: 0, time: 0, duration: 0, slows: 0, isFromMajor: false }));

  constructor(private readonly context: { player: CharacterController; combat: CombatSystem }) {}

  /** Thả một vũng. Đã đủ số vũng thì vũng cũ nhất nhường chỗ. */
  cast(x: number, z: number, radius: number, duration: number, damage: number, slows = 0): void {
    let pool = this.pools[0];
    for (const other of this.pools) if (other.duration - other.time < pool.duration - pool.time) pool = other;
    pool.x = x;
    pool.z = z;
    pool.radius = radius;
    pool.damage = damage;
    pool.slows = slows;
    pool.isFromMajor = this.context.combat.isMajorStrike;
    pool.time = 0;
    pool.duration = duration;
  }

  reset(): void {
    for (const pool of this.pools) pool.time = pool.duration = 0;
    this.discs.clear();
    this.wait = 0;
  }

  update(dt: number, _frame: FrameContext): void {
    const { player, combat } = this.context;
    this.discs.begin(dt);
    this.wait = Math.max(0, this.wait - dt);
    for (let i = 0; i < this.pools.length; i++) {
      const pool = this.pools[i];
      if (pool.time >= pool.duration) continue;
      pool.time += dt;
      const { x, z, radius, time, duration } = pool;
      const alpha = Math.max(0, Math.min(1, time / FADE.in, (duration - time) / FADE.out));
      this.discs.add(x, z, radius, pool.slows ? SLOW_COLOR : COLOR, alpha, i * 2.3);
      const dx = player.position.x - x;
      // Đứng yên trong vũng thì trúng lại theo nhịp `hitGrace`, các vũng chồng nhau dùng chung nhịp.
      if (this.wait === 0 && time < duration && Math.hypot(dx, player.position.z - z) <= radius) {
        const result = combat.hitPlayer({ damage: pool.damage, knockback: 0, directionX: dx || 0.01, directionZ: player.position.z - z, poisons: !pool.slows, slow: pool.slows || undefined, isUnblockable: true, isFromMajor: pool.isFromMajor });
        if (result !== 'IGNORED') this.wait = HORDE_COMBAT.hitGrace;
      }
    }
    this.discs.end();
  }
}
