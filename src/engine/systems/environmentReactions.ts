/**
 * @file Từng phản ứng của vật trên sân (`REACTIONS`): lắc lư, văng mảnh, phát tiếng, rơi Linh Thạch, tung lá, nổ, đổ nước.
 * `EnvironmentSystem` gọi theo danh sách `onTouch`, `onBreak` của vật trong src/data/environment.ts. Không phản ứng nào hỏi vật là loại gì.
 */
import { DROPS_PER_RUN, PROPS, type Foliage, type HazardDamage, type PropReaction, type PropSound } from '../../data/environment';
import type { PropRenderer, PropView } from '../entities/PropRenderer';

/** Một vật đang có trên sân. */
export interface Prop extends PropView {
  /** Cỡ lúc nguyên vẹn. */
  readonly fullScale: number;
  scale: number;
  tilt: number;
  /** Biên độ lắc còn lại, và đồng hồ của nhịp lắc. */
  wobble: number;
  wobbleTime: number;
  /** Số giây nữa thì được mọc lại. Chỉ tính khi đã vỡ. */
  respawn: number;
  isBroken: boolean;
  /** Số lần còn phải trúng đòn. */
  hitsLeft: number;
  /** Số giây nữa thì nổ. 0 là chưa bén lửa. */
  fuse: number;
  /** Đang đổ hoặc đã nằm xuống. */
  topple: Topple | null;
  lean: number;
  leanX: number;
  leanZ: number;
}

export interface Topple {
  /** Tốc độ ngã, radian mỗi giây. */
  speed: number;
  /** Số giây còn nằm chặn đường. */
  timer: number;
  /** Gỡ vật cản. Null là chưa chạm đất. */
  clear: (() => void) | null;
}

export interface ReactionContext {
  renderer: PropRenderer;
  random(): number;
  playSound(name: PropSound): void;
  dust(x: number, z: number): void;
  dropOrb(x: number, z: number, xp: number): void;
  toss(x: number, z: number, count: number, foliage: Foliage): void;
  explode(x: number, z: number, radius: number, damage: HazardDamage): void;
  pour(x: number, z: number, radius: number, seconds: number): void;
  /** Số lần đồ vỡ đã rơi Linh Thạch trong ván. */
  drops: number;
}

type Handler<T extends PropReaction['type']> = (
  context: ReactionContext, prop: Prop, reaction: Extract<PropReaction, { type: T }>, directionX: number, directionZ: number,
) => void;

const REACTIONS: { readonly [T in PropReaction['type']]: Handler<T> } = {
  wobble: (_context, prop, { angle }) => {
    // Đang lắc mạnh thì để nó lắc nốt, nếu không đứng cạnh vật sẽ làm nó kẹt ở đầu nhịp.
    if (prop.wobble > angle * 0.3) return;
    prop.wobble = angle;
    prop.wobbleTime = 0;
  },
  debris: ({ renderer, dust }, { id, x, z, fullScale }, { parts }, directionX, directionZ) => {
    renderer.shatter(x, z, Math.min(1, PROPS[id].height) * fullScale, directionX, directionZ, parts, fullScale);
    dust(x, z);
  },
  foliage: ({ toss }, { x, z }, { count, shapes, colors }) => toss(x, z, count, { shapes, colors }),
  explode: ({ explode }, { x, z }, { radius, damage }) => explode(x, z, radius, damage),
  pour: ({ pour }, { x, z }, { radius, seconds }) => pour(x, z, radius, seconds),
  sound: ({ playSound }, _prop, { name }) => playSound(name),
  drop: (context, { x, z }, { chance, orbs, xp }) => {
    if (context.drops >= DROPS_PER_RUN || context.random() >= chance) return;
    context.drops++;
    for (let i = 0; i < orbs; i++) context.dropOrb(x, z, xp);
  },
};

export function react(context: ReactionContext, prop: Prop, reactions: readonly PropReaction[], directionX: number, directionZ: number): void {
  // TypeScript không nối được kiểu của hàm với kiểu của phản ứng qua phép tra bảng, nhưng khoá của bảng bảo đảm chúng khớp.
  for (const reaction of reactions) (REACTIONS[reaction.type] as Handler<PropReaction['type']>)(context, prop, reaction as never, directionX, directionZ);
}
