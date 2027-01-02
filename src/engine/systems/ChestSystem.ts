/**
 * @file Rương trên sân: tinh anh chết thì rơi, nằm đó cho tới khi người chơi đi tới, không biến mất và không bị giới hạn vật phẩm.
 * Nghe `enemy:killed`, phát `chest:collected` để `RunFlow` mở. Bậc và tỉ lệ ở src/data/chests.ts.
 * `reset` xoá cả hình, vì ở thôn `update` không chạy để vẽ lại.
 */
import * as THREE from 'three';
import { CHEST_REACH } from '../../data/chests';
import type { Party } from '../core/Party';
import type { RunEvents } from '../core/RunEvents';
import { ObjectPool, type Poolable } from '../core/ObjectPool';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { FrameContext, GameSystem } from './GameSystem';

export interface ChestContext {
  /** Chơi chung thì ai còn đứng chạm vào trước cũng mở được, và cả hai cùng có thưởng. */
  party: Party;
  arena: ArenaBuilder;
  vfx: VFXManager;
  events: RunEvents;
}

interface Chest extends Poolable {
  age: number;
  sparkleTime: number;
  readonly position: THREE.Vector3;
}

/** Số rương nằm trên sân cùng lúc. Nhiều hơn số tinh anh của mọi màn; nếu vẫn đầy thì rương mở luôn chứ không mất. */
const MAX_CHESTS = 8;
/** Rương không nằm lấn vào cột hoặc tường quá mức này. */
const CHEST_RADIUS = 0.6;
const POP_TIME = 0.5;
const HEIGHT = 1.1;
const SPARKLE_INTERVAL = 0.09;
const SPARKLE_COLOR = 0xffd257;

const ART = [
  '..oooooooooo..',
  '.oyrrrrrrrryo.',
  'oyrwwrrrrrrryo',
  'oyrrrrrrrrrryo',
  'oyyyyyggyyyyyo',
  'ooooooggoooooo',
  'oyddddggddddyo',
  'oyrrrrrrrrrryo',
  'oyrrrrrrrrrryo',
  'oydddddddddyyo',
  'oooooooooooooo',
];
const PALETTE = { o: '#3a1218', y: '#e0b045', r: '#a8322c', w: '#e8766a', d: '#7a2020', g: '#ffef9a' };

export class ChestSystem implements GameSystem {
  readonly mesh: THREE.Object3D;
  private readonly chests = new ObjectPool<Chest>(MAX_CHESTS, () => ({
    poolIndex: -1, age: 0, sparkleTime: 0, position: new THREE.Vector3(),
  }));
  private readonly batch = new SpriteBatch('chests', paintPixels(ART, PALETTE), (HEIGHT * ART[0].length) / ART.length, HEIGHT, MAX_CHESTS);

  constructor(private readonly context: ChestContext) {
    this.mesh = this.batch.mesh;
    context.events.on('enemy:killed', ({ championId, isFinale, position }) => {
      // Hạ tinh anh cuối là hết ván, rương không còn ai nhặt.
      if (championId && !isFinale) this.drop(position.x, position.z);
    });
  }

  /** Các rương chưa mở. */
  get active(): readonly { position: THREE.Vector3 }[] {
    return this.chests.active;
  }

  /** Tinh anh có thể chết khi còn ở ngoài sân, nên rương luôn được đưa về chỗ đi tới được. */
  drop(x: number, z: number): void {
    const chest = this.chests.acquire();
    if (!chest) {
      this.context.events.emit('chest:collected', null);
      return;
    }
    chest.age = chest.sparkleTime = 0;
    chest.position.set(x, 0, z);
    this.context.arena.resolveCircle(chest.position, CHEST_RADIUS);
  }

  reset(): void {
    this.chests.releaseAll();
    this.batch.clear();
  }

  update(dt: number, { billboard, isRunning }: FrameContext): void {
    const { party, vfx, events } = this.context;
    const { active } = this.chests;
    this.batch.begin();
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const chest = active[i];
      const { position } = chest;
      chest.age += dt;
      this.context.arena.clampInside(position, CHEST_RADIUS); // Rào trận pháp khép lại thì đẩy rương vào theo.
      let isNear = false;
      for (const member of party.members) {
        if (party.isShared && member.isDead) continue;
        isNear ||= Math.hypot(member.position.x - position.x, member.position.z - position.z) <= CHEST_REACH;
      }
      if (isRunning && isNear && chest.age >= POP_TIME) {
        this.chests.release(chest);
        events.emit('chest:collected', null);
        continue;
      }
      position.y = HEIGHT / 2 + Math.sin(Math.min(1, chest.age / POP_TIME) * Math.PI) * 1.2;
      chest.sparkleTime -= dt;
      if (chest.sparkleTime <= 0) {
        chest.sparkleTime = SPARKLE_INTERVAL;
        vfx.trail(position.x + (Math.random() - 0.5) * 1.4, position.y + Math.random() * 0.8, position.z, SPARKLE_COLOR);
      }
      this.batch.add(position, billboard, 1, 0xffffff);
    }
    this.batch.end();
  }
}
