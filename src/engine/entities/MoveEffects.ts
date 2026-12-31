/**
 * @file Vẽ hình kèm đòn của quái con: cầu lửa rơi, lá bùa bay xuống, chuỳ quay, mũi tên giương sẵn, đá và mảnh gỗ văng.
 * Chỉ để nhìn, không gây sát thương. enemySpecials.ts gọi; hình ở moveArt.ts. `reset` xoá cả hình đang vẽ.
 */
import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool';
import type { FrameContext, GameSystem } from '../systems/GameSystem';
import { MOVE_SPRITES, screenTurn, type MoveSpriteId } from './moveArt';
import { paintPixels, SpriteBatch } from './SpriteBatch';

const CAPACITY = 64;
const IDS = Object.keys(MOVE_SPRITES) as MoveSpriteId[];
/** Lá bùa bay xuống từ độ cao này, lắc ngang theo biên độ và nhịp này. */
const DROP = { height: 3.4, floor: 0.35, sway: 0.25, rate: 9, size: 0.7 } as const;
/** Mảnh văng: tốc độ ngang, tốc độ bật lên, trọng lực, thời gian sống. */
const DEBRIS = { speed: 3.2, lift: 3.6, gravity: 12, life: 0.55, size: 0.45, spin: 11 } as const;

class Piece {
  poolIndex = -1;
  sprite: MoveSpriteId = 'rock';
  /** Rơi theo đường định sẵn, không theo trọng lực. */
  isDrop = false;
  /** Trồi từ sàn lên rồi đứng đó, như gai xương. */
  isRise = false;
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  time = 0;
  life = 0;
}

interface Held {
  sprite: MoveSpriteId;
  readonly position: THREE.Vector3;
  angle: number;
  size: number;
}

export class MoveEffects implements GameSystem {
  readonly group = new THREE.Group();
  private readonly batches: Readonly<Record<MoveSpriteId, SpriteBatch>>;
  private readonly pieces = new ObjectPool(CAPACITY, () => new Piece());
  /** Hình chỉ vẽ trong frame này, dùng lại object giữa các frame. */
  private readonly held: Held[] = [];
  private heldCount = 0;
  private readonly turn = new THREE.Quaternion();

  constructor() {
    this.batches = Object.fromEntries(IDS.map((id) => {
      const { rows, palette, width, height } = MOVE_SPRITES[id];
      const batch = new SpriteBatch(`moveEffects-${id}`, paintPixels(rows, palette), width, height, CAPACITY);
      this.group.add(batch.mesh);
      return [id, batch];
    })) as Record<MoveSpriteId, SpriteBatch>;
  }

  /** Vẽ một hình trong frame này. Muốn giữ thì gọi lại mỗi frame. @param angle hướng trên sàn, radian, 0 là theo trục x */
  hold(sprite: MoveSpriteId, x: number, y: number, z: number, angle: number, size: number): void {
    if (this.heldCount === this.held.length) this.held.push({ sprite, position: new THREE.Vector3(), angle, size });
    const held = this.held[this.heldCount++];
    held.sprite = sprite;
    held.position.set(x, y, z);
    held.angle = angle;
    held.size = size;
  }

  /** Một tấm bay từ trên xuống (x, z) trong `duration` giây. */
  drop(sprite: MoveSpriteId, x: number, z: number, duration: number): void {
    const piece = this.pieces.acquire();
    if (!piece) return;
    piece.sprite = sprite;
    piece.isDrop = true;
    piece.isRise = false;
    piece.position.set(x, DROP.height, z);
    piece.time = 0;
    piece.life = duration;
  }

  /** Một hình trồi từ sàn lên tại (x, z), đứng `life` giây rồi mất. */
  erupt(sprite: MoveSpriteId, x: number, z: number, life: number): void {
    const piece = this.pieces.acquire();
    if (!piece) return;
    piece.sprite = sprite;
    piece.isDrop = false;
    piece.isRise = true;
    piece.position.set(x, 0, z);
    piece.time = 0;
    piece.life = life;
  }

  /** Mảnh văng ra từ chỗ (x, z). */
  burst(sprite: MoveSpriteId, x: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const piece = this.pieces.acquire();
      if (!piece) return;
      const angle = Math.random() * Math.PI * 2;
      const speed = DEBRIS.speed * (0.4 + Math.random() * 0.6);
      piece.sprite = sprite;
      piece.isDrop = false;
      piece.isRise = false;
      piece.position.set(x, 0.3, z);
      piece.velocity.set(Math.cos(angle) * speed, DEBRIS.lift * (0.5 + Math.random() * 0.5), Math.sin(angle) * speed);
      piece.time = 0;
      piece.life = DEBRIS.life;
    }
  }

  reset(): void {
    this.pieces.releaseAll();
    this.heldCount = 0;
    for (const id of IDS) this.batches[id].clear();
  }

  /** Chạy sau mọi hệ thống gọi `hold` trong frame. */
  update(dt: number, { billboard }: FrameContext): void {
    for (const id of IDS) this.batches[id].begin();
    const { active } = this.pieces;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const piece = active[i];
      piece.time += dt;
      if (piece.time >= piece.life) {
        this.pieces.release(piece);
        continue;
      }
      const { position, velocity, sprite } = piece;
      if (piece.isRise) {
        const t = Math.min(1, piece.time / 0.1);
        position.y = -0.3 + 0.95 * t;
        this.batches[sprite].add(position, billboard, 0.6 + 0.4 * t, 0xffffff);
      } else if (piece.isDrop) {
        const t = piece.time / piece.life;
        position.y = DROP.floor + (DROP.height - DROP.floor) * (1 - t * t);
        const sway = Math.sin(piece.time * DROP.rate) * DROP.sway * (1 - t);
        this.batches[sprite].add(position, screenTurn(this.turn, billboard, 1, sway), DROP.size, 0xffffff);
      } else {
        velocity.y -= DEBRIS.gravity * dt;
        position.addScaledVector(velocity, dt);
        position.y = Math.max(0.1, position.y);
        const angle = piece.time * DEBRIS.spin + i;
        this.batches[sprite].add(position, screenTurn(this.turn, billboard, Math.cos(angle), Math.sin(angle)), DEBRIS.size, 0xffffff);
      }
    }
    for (let i = 0; i < this.heldCount; i++) {
      const { sprite, position, angle, size } = this.held[i];
      this.batches[sprite].add(position, screenTurn(this.turn, billboard, Math.cos(angle), Math.sin(angle)), size, 0xffffff);
    }
    this.heldCount = 0;
    for (const id of IDS) this.batches[id].end();
  }
}
