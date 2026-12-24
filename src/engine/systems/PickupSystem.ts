/**
 * @file Linh Thạch trên sân: rơi ra khi quái chết, bị hút về người chơi và báo XP.
 * Nghe `enemy:killed`, phát `xp:collected` cho `RunFlow`. Mỗi viên là một `XPOrb`, số liệu ở src/data/upgrades.ts.
 */
import type * as THREE from 'three';
import { XP_ORB } from '../../data/upgrades';
import type { StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import { ObjectPool } from '../core/ObjectPool';
import type { RunEvents } from '../core/RunEvents';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import { XPOrb } from '../entities/XPOrb';
import { xpOf } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface PickupContext {
  player: CharacterController;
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

/** Linh Thạch trên sân: rơi ra khi quái chết, bị hút về và cộng XP khi chạm vào người chơi. */
export class PickupSystem implements GameSystem {
  readonly mesh: THREE.Object3D;
  private readonly orbs = new ObjectPool(XP_ORB.maxAlive, () => new XPOrb());
  private readonly batch = new SpriteBatch('xpOrbs', paintPixels(GEM, GEM_COLORS), 0.89, 1, XP_ORB.maxAlive);

  constructor(private readonly context: PickupContext) {
    this.mesh = this.batch.mesh;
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
    active[Math.floor(Math.random() * active.length)].absorb(xp);
  }

  /** Hút hết các viên đang có trên sân về người chơi. */
  attractAll(): void {
    for (const orb of this.orbs.active) orb.attract();
  }

  reset(): void {
    this.orbs.releaseAll();
  }

  update(dt: number, { billboard }: FrameContext): void {
    const { player, stats, events } = this.context;
    const magnetRadius = XP_ORB.magnetRadius * stats.magnet;
    const { active } = this.orbs;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const orb = active[i];
      if (!orb.update(dt, player.position, magnetRadius)) continue;
      this.orbs.release(orb);
      events.emit('xp:collected', orb.xp);
    }
    this.batch.begin();
    for (const orb of active) this.batch.add(orb.position, billboard, orb.size, orb.color);
    this.batch.end();
  }
}
