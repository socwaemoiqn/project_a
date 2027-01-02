/**
 * @file Linh Khí trên sân: rơi ra khi quái chết, bị hút về người chơi và báo XP. Vẽ cả ánh sao, vệt bay và quầng chớp khi nhặt.
 * Nghe `enemy:killed`, phát `xp:collected` cho `RunFlow`. Mỗi viên là một `XPOrb`, phần phát sáng vẽ bằng `GlowBatch`,
 * số liệu ở src/data/upgrades.ts.
 * `reset` xoá cả hình, vì ở thôn `update` không chạy để vẽ lại.
 */
import type { Party } from '../core/Party';
import { gameRandom } from '../core/gameRandom';
import * as THREE from 'three';
import { XP_ORB } from '../../data/upgrades';
import type { StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import { ObjectPool } from '../core/ObjectPool';
import type { RunEvents } from '../core/RunEvents';
import { GlowBatch, paintHalo, paintStar, paintStreak } from '../entities/GlowBatch';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import { XPOrb } from '../entities/XPOrb';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import { xpOf } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface PickupContext {
  party: Party;
  player: CharacterController;
  arena: ArenaBuilder;
  stats: Readonly<Record<StatId, number>>;
  events: RunEvents;
}

/** Tinh thể trắng xám, nhuộm màu theo bậc bằng instance color. */
const GEM = [
  '...oo...',
  '..owwo..',
  '.owwggo.',
  'owwgggdo',
  'owggggdo',
  'owgggddo',
  '.oggddo.',
  '..oddo..',
  '...oo...',
];
const GEM_COLORS = { o: '#2a2f45', w: '#ffffff', g: '#d9d9d9', d: '#9a9a9a' };

/** Ánh sao: cỡ so với viên đá, và độ sáng cao nhất. */
const STAR = { size: 3.8, strength: 1 };
/** Vệt bay: dài bằng quãng đường trong `seconds` giây nhưng không quá `maxLength`; `width` so với cỡ viên đá. */
const STREAK = { seconds: 0.11, maxLength: 1.7, width: 0.95, strength: 0.75 };
/**
 * Quầng chớp quanh người chơi. Mỗi viên cộng thêm `perOrb` độ sáng, không quá 1, rồi tắt dần trong `seconds` giây.
 * Quầng nằm sau lưng nhân vật và ngả cùng góc nên không che hình.
 */
const FLASH = { perOrb: 0.6, seconds: 0.28, size: 2.5, growth: 0.4, strength: 0.8, height: 1, behind: 0.35 };

/** Linh Khí trên sân: rơi ra khi quái chết, bị hút về và cộng XP khi chạm vào người chơi. */
export class PickupSystem implements GameSystem {
  readonly group = new THREE.Group();
  private readonly orbs = new ObjectPool(XP_ORB.maxAlive, () => new XPOrb());
  private readonly batch = new SpriteBatch('xpOrbs', paintPixels(GEM, GEM_COLORS), 0.89, 1, XP_ORB.maxAlive);
  private readonly stars = new GlowBatch('xpStars', paintStar(), XP_ORB.maxAlive);
  private readonly streaks = new GlowBatch('xpStreaks', paintStreak(), XP_ORB.maxAlive);
  private readonly halo = new GlowBatch('xpFlash', paintHalo(), 1);
  private readonly haloPosition = new THREE.Vector3();
  private flashLevel = 0;
  private flashColor = 0;

  constructor(private readonly context: PickupContext) {
    this.group.name = 'pickups';
    this.group.add(this.batch.mesh, this.stars.mesh, this.streaks.mesh, this.halo.mesh);
    context.events.on('enemy:killed', ({ position, definition, isBoss }) => {
      if (!isBoss) this.drop(position.x, position.z, xpOf(definition));
    });
  }

  drop(x: number, z: number, xp: number): void {
    const orb = this.orbs.acquire();
    if (orb) {
      orb.spawn(x, z, xp);
      return;
    }
    // Hết chỗ: dồn vào một viên bất kỳ, để không mất XP.
    const { active } = this.orbs;
    active[Math.floor(gameRandom() * active.length)].absorb(xp);
  }

  /** Hút hết các viên đang có trên sân về người chơi. */
  attractAll(): void {
    for (const orb of this.orbs.active) orb.attract();
  }

  reset(): void {
    this.orbs.releaseAll();
    this.flashLevel = 0;
    for (const batch of [this.batch, this.stars, this.streaks, this.halo]) batch.clear();
  }

  update(dt: number, { billboard }: FrameContext): void {
    const { party, arena, events } = this.context;
    const { active } = this.orbs;
    this.flashLevel = Math.max(0, this.flashLevel - dt / FLASH.seconds);
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const orb = active[i];
      // Viên nằm ngoài rào trận pháp thì không đi tới được, nên tự bay về.
      if (arena.isConfined && !arena.isInside(orb.position, 0)) orb.attract();
      // Bay về người gần nhất, tầm hút theo chỉ số của người đó (`stats` đọc theo `party.focus`).
      const player = party.focus = party.nearest(orb.position.x, orb.position.z);
      if (!orb.update(dt, player.position, XP_ORB.magnetRadius * this.context.stats.magnet)) continue;
      this.orbs.release(orb);
      this.flashLevel = Math.min(1, this.flashLevel + FLASH.perOrb);
      this.flashColor = orb.color;
      events.emit('xp:collected', orb.xp);
    }
    this.draw(billboard);
  }

  private draw(billboard: THREE.Quaternion): void {
    const { batch, stars, streaks, halo, flashLevel } = this;
    batch.begin();
    stars.begin();
    streaks.begin();
    halo.begin();
    for (const { position, velocity, size, color, twinkle } of this.orbs.active) {
      batch.add(position, billboard, size, color);
      if (twinkle > 0) stars.add(position, billboard, size * STAR.size * (0.5 + 0.5 * twinkle), color, twinkle * STAR.strength, 0.1);
      const length = Math.min(STREAK.maxLength, velocity.length() * STREAK.seconds);
      if (length > 0) streaks.addStreak(position, velocity, billboard, length, size * STREAK.width, color, STREAK.strength);
    }
    if (flashLevel > 0) {
      // Nhân vật ngả ra sau từ bàn chân, nên chiều cao phải đo dọc theo thân chứ không theo trục đứng.
      this.haloPosition.set(0, FLASH.height, -FLASH.behind).applyQuaternion(billboard).add(this.context.player.position);
      const size = FLASH.size * (1 + FLASH.growth * (1 - flashLevel));
      halo.add(this.haloPosition, billboard, size, this.flashColor, flashLevel * FLASH.strength);
    }
    batch.end();
    stars.end();
    streaks.end();
    halo.end();
  }
}
