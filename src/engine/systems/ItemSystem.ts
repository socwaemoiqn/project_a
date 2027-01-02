/**
 * @file Vật phẩm hiếm trên sân: rơi khi quái chết, nằm chờ và biến mất khi người chơi đi tới nhặt.
 * Hình là ảnh icon của vật phẩm; ảnh chưa tải xong hoặc thiếu thì hiện hình pixel vẽ sẵn ở đây.
 * Ván đã dùng Thiên Nghịch Châu thì tỉ lệ rơi giảm qua `dropScale`.
 * Nghe `enemy:killed`, phát `item:used`. Tác dụng ở ItemEffects.ts, số liệu ở src/data/items.ts.
 * `reset` xoá cả hình, vì ở thôn `update` không chạy để vẽ lại.
 */
import * as THREE from 'three';
import type { CharacterController } from '../character/CharacterController';
import type { Party } from '../core/Party';
import { gameRandom } from '../core/gameRandom';
import { iconUrl } from '../../data/icons';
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
  /** Chơi chung thì đồ nằm chung trên sân, ai chạm trước thì người đó được. */
  party: Party;
  arena: ArenaBuilder;
  events: RunEvents;
  /** Hệ số nhân vào tỉ lệ rơi, 1 là bình thường. */
  dropScale(): number;
}

const POP_TIME = 0.4;
const REST_HEIGHT = 0.5;
/** Vật phẩm cách tường hoặc rào ít nhất chừng này. */
const EDGE_MARGIN = 0.5;
const SPARKLE_INTERVAL = 0.18;
/** Cạnh của canvas chứa hình vật phẩm, đơn vị pixel. */
const ART_SIZE = 128;
/** Cạnh của tấm hình trên sân. */
const WORLD_SIZE = 0.9;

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
      // Canvas giữ nguyên cỡ để ảnh tải xong chỉ việc vẽ đè, texture không phải cấp phát lại.
      const canvas = Object.assign(document.createElement('canvas'), { width: ART_SIZE, height: ART_SIZE });
      const ctx = canvas.getContext('2d');
      const pixels = paintPixels(rows, palette);
      const width = (ART_SIZE * pixels.width) / pixels.height;
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pixels, (ART_SIZE - width) / 2, 0, width, ART_SIZE);
      }
      const batch = new SpriteBatch(id, canvas, WORLD_SIZE, WORLD_SIZE, MAX_ITEMS);
      const image = new Image();
      image.onload = () => {
        const texture = batch.mesh.material.map;
        if (!ctx || !texture) return;
        ctx.clearRect(0, 0, ART_SIZE, ART_SIZE);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, ART_SIZE, ART_SIZE);
        texture.magFilter = texture.minFilter = THREE.LinearFilter;
        texture.needsUpdate = true;
      };
      image.src = iconUrl(id);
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
      if (this.cooldowns[id] > 0 || gameRandom() >= ITEMS[id].dropChance * this.context.dropScale()) continue;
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
    const { arena, vfx, events, party } = this.context;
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
      let taker: CharacterController | null = null;
      for (const member of party.members) {
        if (taker || (party.isShared && member.isDead)) continue;
        if (Math.hypot(member.position.x - position.x, member.position.z - position.z) <= ITEM_REACH) taker = member;
      }
      if (taker && item.age >= POP_TIME && applyItem(item.id, taker === this.context.player ? this.context : { ...this.context, player: taker })) {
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
