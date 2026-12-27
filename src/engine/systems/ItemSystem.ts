/**
 * @file Vật phẩm hiếm trên sân: rơi khi quái chết, nằm chờ và biến mất khi người chơi đi tới nhặt.
 * Nghe `enemy:killed`, phát `item:used`. Tác dụng ở ItemEffects.ts, số liệu ở src/data/items.ts.
 * `reset` xoá cả hình, vì ở thôn `update` không chạy để vẽ lại.
 */
import * as THREE from 'three';
import { ITEM_IDS, ITEM_REACH, ITEMS, MAX_ITEMS, type ItemId } from '../../data/items';
import { ObjectPool, type Poolable } from '../core/ObjectPool';
import { fillRecord } from '../core/records';
import type { RunEvents } from '../core/RunEvents';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { FrameContext, GameSystem } from './GameSystem';
import { applyItem, type ItemEffectContext } from './ItemEffects';

interface Item extends Poolable {
  id: ItemId;
  age: number;
  sparkleTime: number;
  readonly position: THREE.Vector3;
}

export interface ItemContext extends ItemEffectContext {
  arena: ArenaBuilder;
  events: RunEvents;
}

const POP_TIME = 0.4;
const REST_HEIGHT = 0.5;
/** Vật phẩm cách tường hoặc rào ít nhất chừng này. */
const EDGE_MARGIN = 0.5;
const SPARKLE_INTERVAL = 0.18;

/** Hình pixel của từng vật phẩm: bình hồ lô đỏ và lá bùa vàng. */
const ART: Readonly<Record<ItemId, { rows: readonly string[]; palette: Readonly<Record<string, string>> }>> = {
  dan_duoc: {
    rows: [
      '....oo....',
      '...oggo...',
      '....oo....',
      '...orro...',
      '..orwrro..',
      '..orrrdo..',
      '...oyyo...',
      '..orrrro..',
      '.orwrrrdo.',
      '.orwrrrdo.',
      '.orrrrddo.',
      '..orrddo..',
      '...oooo...',
    ],
    palette: { o: '#3a1218', g: '#7ed66b', r: '#e8443c', w: '#ffc2b0', d: '#a3242c', y: '#ffd166' },
  },
  tu_linh_phu: {
    rows: [
      '.oooooooo.',
      '.oyyyyyyo.',
      '.oyrrrryo.',
      '.oyyrryyo.',
      '.oyrrrryo.',
      '.oyryyryo.',
      '.oyrrrryo.',
      '.oyyrryyo.',
      '.oyrryryo.',
      '.oyyrryyo.',
      '.oyyyyydo.',
      '.oyddddyo.',
      '.oooooooo.',
    ],
    palette: { o: '#5a3a10', y: '#ffe27a', r: '#d1332b', d: '#e0b045' },
  },
};

/** Vật phẩm hiếm rơi từ quái, phải tự đi tới nhặt. */
export class ItemSystem implements GameSystem {
  readonly group = new THREE.Group();
  private readonly items = new ObjectPool<Item>(MAX_ITEMS, () => ({
    poolIndex: -1, id: 'dan_duoc', age: 0, sparkleTime: 0, position: new THREE.Vector3(),
  }));
  private readonly batches: Readonly<Record<ItemId, SpriteBatch>>;
  /** Số giây còn lại trước khi mỗi loại được rơi tiếp. */
  private readonly cooldowns: Record<ItemId, number> = fillRecord(ITEM_IDS, 0);

  constructor(private readonly context: ItemContext) {
    const createBatch = (id: ItemId): SpriteBatch => {
      const { rows, palette } = ART[id];
      const batch = new SpriteBatch(id, paintPixels(rows, palette), (0.9 * rows[0].length) / rows.length, 0.9, MAX_ITEMS);
      this.group.add(batch.mesh);
      return batch;
    };
    this.batches = Object.fromEntries(ITEM_IDS.map((id) => [id, createBatch(id)])) as Record<ItemId, SpriteBatch>;
    context.events.on('enemy:killed', ({ position, isBoss }) => {
      if (!isBoss) this.roll(position.x, position.z);
    });
  }

  /** Gọi mỗi khi diệt một con quái. Mỗi con rơi nhiều nhất một vật phẩm. */
  roll(x: number, z: number): void {
    for (const id of ITEM_IDS) {
      if (this.cooldowns[id] > 0 || Math.random() >= ITEMS[id].dropChance) continue;
      const item = this.items.acquire();
      if (!item) return;
      this.cooldowns[id] = ITEMS[id].dropCooldown;
      item.id = id;
      item.age = item.sparkleTime = 0;
      item.position.set(x, REST_HEIGHT, z);
      return;
    }
  }

  reset(): void {
    this.items.releaseAll();
    for (const id of ITEM_IDS) {
      this.cooldowns[id] = 0;
      this.batches[id].clear();
    }
  }

  update(dt: number, { billboard }: FrameContext): void {
    const { arena, vfx, events, player: { position: target } } = this.context;
    const { active } = this.items;
    for (const id of ITEM_IDS) {
      this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
      this.batches[id].begin();
    }
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const item = active[i];
      const { position } = item;
      item.age += dt;
      arena.clampInside(position, EDGE_MARGIN); // Quái chết ngoài sân, hoặc rào trận pháp khép lại, thì vẫn nhặt được.
      const isNear = Math.hypot(target.x - position.x, target.z - position.z) <= ITEM_REACH;
      if (isNear && item.age >= POP_TIME && applyItem(item.id, this.context)) {
        this.items.release(item);
        events.emit('item:used', item.id);
        continue;
      }
      const pop = Math.sin(Math.min(1, item.age / POP_TIME) * Math.PI) * 0.8;
      position.y = REST_HEIGHT + pop + Math.sin(item.age * 3) * 0.08;
      item.sparkleTime -= dt;
      if (item.sparkleTime <= 0) {
        item.sparkleTime = SPARKLE_INTERVAL;
        vfx.trail(position.x + (Math.random() - 0.5) * 0.7, position.y, position.z, ITEMS[item.id].color);
      }
      this.batches[item.id].add(position, billboard, 1, 0xffffff);
    }
    for (const id of ITEM_IDS) this.batches[id].end();
  }
}
