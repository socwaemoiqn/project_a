/**
 * @file Tương tác với môi trường: các loại vật trên sân và phản ứng của chúng (`PROPS`), lực của từng hành động (`IMPULSES`),
 * cỏ rạp rồi bật dậy (`GRASS_BEND`), dấu vết của chiêu (`GROUND_MARKS`), lá và cỏ vụn (`LITTER`), hạt bay tản ra (`MOTE_SCATTER`), tác dụng lên trận đánh (`HAZARDS`), vật nuôi (`CRITTERS`), khói bếp (`SMOKE`). Vật và vật nuôi đặt ở đâu thì ghi ở `props`, `critters` của từng sân trong arenas.ts.
 * `EnvironmentSystem` dùng. Thêm vật mới: thêm mã vào `PROP_IDS`, khai báo ở `PROPS`, vẽ hình trong propArt.ts. Vật nuôi mới cũng vậy, với `CRITTER_IDS`, `CRITTERS` và critterArt.ts.
 */

import type { DamageSource } from './skills';

export const PROP_IDS = ['jar', 'basket', 'plant', 'oilBarrel', 'waterVat', 'deadTree', 'spring'] as const;
export type PropId = (typeof PROP_IDS)[number];

/** Một vật trên sân: loại, chỗ đứng, và cỡ so với hình gốc (bỏ trống là 1). */
export type PropPlacement = readonly [id: PropId, x: number, z: number, scale?: number];

/** Tiếng vỡ của vật, là tên trong `SfxName`. */
export type PropSound = 'jarBreak' | 'basketBreak' | 'fuse' | 'treeCreak';
/** Tiếng của những thứ ảnh hưởng tới trận đánh, là tên trong `SfxName`. */
export type HazardSound = 'explosion' | 'splash' | 'electric' | 'treeFall' | 'heal';

/** Mảnh vỡ: mảnh sành, vành miệng, nan tre, miếng đan, ván, đai sắt, cành khô. Hình ở debrisArt.ts. */
export type DebrisShape = 'shard' | 'rim' | 'slat' | 'weave' | 'plank' | 'hoop' | 'twig';

export interface DebrisPart {
  shape: DebrisShape;
  count: number;
  /** Bề dài của mảnh, đơn vị world. */
  size: number;
  colors: readonly number[];
}

/** Kiểu lá, xếp theo thứ tự ô trong ảnh của leafArt.ts. */
export const LEAF_SHAPES = ['bamboo', 'broad', 'maple', 'grass'] as const;
export type LeafShape = (typeof LEAF_SHAPES)[number];

/** Một loại lá rụng: các kiểu và các màu, bốc ngẫu nhiên. */
export interface Foliage {
  shapes: readonly LeafShape[];
  colors: readonly number[];
}

/** Sát thương của môi trường lên quái. */
export interface HazardDamage {
  /** Phần máu tối đa bị mất: của quái thường, và của boss cùng tinh anh. */
  share: number;
  majorShare: number;
  /** Lên mục tiêu lẻ như hình nộm. */
  flat: number;
  knockback: number;
  /** Làm choáng quái thường chừng này giây. */
  stun?: number;
}

/**
 * Các phản ứng ghép được với nhau. Kiểu mới thì thêm vào đây rồi thêm hàm cùng tên ở `REACTIONS` trong environmentReactions.ts
 * (thiếu thì TypeScript báo).
 */
export type PropReaction =
  /** Lắc lư, nghiêng tối đa `angle` radian. */
  | { type: 'wobble'; angle: number }
  /** Văng mảnh vỡ và bụi. */
  | { type: 'debris'; parts: readonly DebrisPart[] }
  /** Lá của chính vật đó tung ra. */
  | ({ type: 'foliage'; count: number } & Foliage)
  | { type: 'sound'; name: PropSound }
  /** Có `chance` phần cơ hội rơi `orbs` viên Linh Khí, mỗi viên `xp`. Cả ván không quá `DROPS_PER_RUN` lần. */
  | { type: 'drop'; chance: number; orbs: number; xp: number }
  /** Nổ, đau quái chứ không đau người chơi. Nổ lây sang vật khác vì cũng là một lực. */
  | { type: 'explode'; radius: number; damage: HazardDamage }
  /** Đổ ra vũng nước, khô sau `seconds` giây. */
  | { type: 'pour'; radius: number; seconds: number };

export interface PropDefinition {
  /** Bán kính để xét trúng đòn. Vật không chặn đường ai, trừ cây đã đổ (`topple`). */
  radius: number;
  height: number;
  /** Lực từ mức này trở lên thì vỡ. Bỏ trống là không bao giờ vỡ. */
  toughness?: number;
  /** Phải trúng chừng này lần mới vỡ. Bỏ trống là một lần. */
  hits?: number;
  /** Trúng đòn thì xì lửa chừng này giây rồi mới vỡ. */
  fuse?: number;
  /** Vỡ bằng cách đổ xuống theo hướng bị đánh: đè quái trên dải đất này, nằm chặn đường `seconds` giây rồi mục nát. */
  topple?: { length: number; width: number; seconds: number; damage: HazardDamage };
  /** Bị chạm mà chưa vỡ. */
  onTouch: readonly PropReaction[];
  onBreak: readonly PropReaction[];
}

export const PROPS: Readonly<Record<PropId, PropDefinition>> = {
  jar: {
    radius: 0.38, height: 0.8, toughness: 0.7,
    onTouch: [{ type: 'wobble', angle: 0.16 }],
    onBreak: [
      { type: 'debris', parts: [{ shape: 'shard', count: 4, size: 0.3, colors: [0x8a6450, 0x755443, 0xb39a7c] }, { shape: 'rim', count: 1, size: 0.36, colors: [0x8f6a54] }] },
      { type: 'sound', name: 'jarBreak' },
      { type: 'drop', chance: 0.4, orbs: 3, xp: 2 },
    ],
  },
  basket: {
    radius: 0.42, height: 0.5, toughness: 0.7,
    onTouch: [{ type: 'wobble', angle: 0.12 }],
    onBreak: [
      { type: 'debris', parts: [{ shape: 'slat', count: 4, size: 0.42, colors: [0xc9a35c, 0xb88f4c] }, { shape: 'weave', count: 1, size: 0.42, colors: [0xc9a35c] }] },
      { type: 'sound', name: 'basketBreak' },
      { type: 'drop', chance: 0.25, orbs: 2, xp: 2 },
    ],
  },
  plant: {
    radius: 0.42, height: 1, toughness: 0.7,
    onTouch: [{ type: 'wobble', angle: 0.14 }],
    onBreak: [
      { type: 'debris', parts: [{ shape: 'shard', count: 3, size: 0.28, colors: [0x86b3a8, 0x5f8f86] }, { shape: 'twig', count: 1, size: 0.45, colors: [0x7a5d42] }] },
      { type: 'foliage', count: 5, shapes: ['broad'], colors: [0x55904a, 0x6fa85a, 0x3f7338] },
      { type: 'sound', name: 'jarBreak' },
      { type: 'drop', chance: 0.3, orbs: 2, xp: 2 },
    ],
  },
  /** Thùng dầu: trúng đòn thì bén lửa rồi nổ. */
  oilBarrel: {
    radius: 0.42, height: 0.95, toughness: 0.7, fuse: 0.55,
    onTouch: [{ type: 'wobble', angle: 0.08 }],
    onBreak: [
      { type: 'debris', parts: [{ shape: 'plank', count: 5, size: 0.62, colors: [0x6b4a30, 0x4a3222, 0x2c211b] }, { shape: 'hoop', count: 2, size: 0.6, colors: [0x5a5f63] }] },
      { type: 'explode', radius: 3, damage: { share: 0.7, majorShare: 0.04, flat: 40, knockback: 7 } },
    ],
  },
  /** Vại nước: vỡ ra thành vũng, sét đánh vào thì dẫn điện. */
  waterVat: {
    radius: 0.5, height: 0.72, toughness: 0.7,
    onTouch: [{ type: 'wobble', angle: 0.08 }],
    onBreak: [
      { type: 'debris', parts: [{ shape: 'shard', count: 5, size: 0.34, colors: [0x6f8791, 0x566c77] }, { shape: 'rim', count: 1, size: 0.5, colors: [0x86a0a8] }] },
      { type: 'sound', name: 'jarBreak' },
      { type: 'pour', radius: 2.3, seconds: 25 },
    ],
  },
  /** Cây khô: chém đủ ba nhát thì đổ theo hướng chém. */
  deadTree: {
    radius: 0.42, height: 4.2, toughness: 1, hits: 3,
    topple: { length: 4, width: 1, seconds: 18, damage: { share: 0.55, majorShare: 0.03, flat: 30, knockback: 5, stun: 1.2 } },
    onTouch: [],
    onBreak: [{ type: 'debris', parts: [{ shape: 'twig', count: 6, size: 0.6, colors: [0x7a6a58, 0x5f5145] }, { shape: 'plank', count: 3, size: 0.55, colors: [0x7a6a58] }] }],
  },
  /** Bồn đá của linh tuyền. Phần hồi máu ở `HAZARDS.spring`. */
  spring: { radius: 0.95, height: 0.3, onTouch: [], onBreak: [] },
};

/**
 * Những thứ của sân ảnh hưởng tới trận đánh. `shock`: chiêu hệ Lôi chạm vũng nước, mỗi vũng dính một lần trong `seconds` giây.
 * `spring`: đứng trong `radius` thì cứ `interval` giây hồi `share` máu, hết `total` thì cạn và đầy lại sau `recharge` giây; `basin` là bán kính mặt nước.
 */
export const HAZARDS = {
  shock: { share: 0.3, majorShare: 0.015, flat: 20, knockback: 1, stun: 0.6, seconds: 0.9 },
  spring: { radius: 1.35, basin: 0.78, share: 0.03, interval: 0.5, total: 0.24, recharge: 45 },
} as const;

/** Số lần rơi Linh Khí từ đồ vỡ nhiều nhất trong một ván, để không ai cần đi đập đồ mới đủ cấp. */
export const DROPS_PER_RUN = 12;

/** Vật vỡ mọc lại sau chừng này giây, và chỉ khi người chơi đứng xa hơn `distance`. */
export const PROP_RESPAWN = { seconds: 80, distance: 15 } as const;

/**
 * Lực của từng hành động, 0..1: cỏ rạp bao nhiêu và vật có vỡ không. Đòn chém và vụ nổ dùng bán kính của chính nó; `margin` là
 * phần đạn bay quét rộng thêm. `burn` là vụ nổ không có lực đẩy, như từng nhịp của vùng cháy: rạp cỏ chứ không đập vỡ gì.
 */
export const IMPULSES = {
  step: { radius: 0.75, power: 0.6 },
  enemyStep: { radius: 0.6, power: 0.5 },
  dash: { radius: 1, power: 0.95 },
  strike: { power: 1 },
  blast: { power: 1 },
  burn: { power: 0.6 },
  pierce: { margin: 0.35, power: 0.8 },
} as const;

/** Cỏ bị đè. `lean` và `flatten`: ngọn cỏ ngả ra và thấp xuống bao nhiêu phần chiều cao. `stiffness`, `damping`: bật dậy nhanh và đung đưa bao lâu. */
export const GRASS_BEND = { lean: 0.95, flatten: 0.6, stiffness: 34, damping: 4.6 } as const;

/** Dấu một chiêu để lại trên mặt sân. */
export interface GroundMark {
  /** `scorch` là mảng cháy sém, `crack` là vết nứt toả từ tâm. */
  kind: 'scorch' | 'crack';
  /** Rộng bao nhiêu so với bán kính của đòn. */
  size: number;
  /** Mờ hẳn sau chừng này giây. */
  seconds: number;
  /** Màu tàn lửa hoặc linh khí lúc vết còn mới. */
  ember: number;
}

/** Chiêu và kỹ năng nào để lại dấu. Không có tên ở đây là không để lại gì. */
export const GROUND_MARKS: Readonly<Partial<Record<DamageSource, GroundMark>>> = {
  environment: { kind: 'scorch', size: 0.8, seconds: 9, ember: 0xff7a24 },
  mountainSeal: { kind: 'crack', size: 0.85, seconds: 8, ember: 0xe2b45c },
  slam: { kind: 'crack', size: 0.8, seconds: 7, ember: 0xffd27a },
  dragon: { kind: 'crack', size: 0.9, seconds: 8, ember: 0x3ff0b8 },
  bagua: { kind: 'crack', size: 0.75, seconds: 9, ember: 0xffb23a },
  thien_loi: { kind: 'scorch', size: 0.9, seconds: 5, ember: 0xb9a2ff },
  hoa_cau: { kind: 'scorch', size: 0.85, seconds: 6, ember: 0xff6a2b },
  pha_diet_cam: { kind: 'scorch', size: 0.7, seconds: 5, ember: 0x4fa8ff },
};

/**
 * Lá khô và cỏ vụn bị hất tung bởi lực từ `minPower` trở lên. `clippings`: số chỗ thử cắt cỏ mỗi lần, chỉ chỗ có cỏ cao mới ra
 * cỏ vụn. `leaves`: số lá khô mỗi lần, ở sân có `litter`. Thả liền tối đa `burst` chiếc, rồi hồi lại `perSecond` chiếc mỗi giây. Còn lại là chuyển động: tốc độ văng, hất lên, rơi, cản gió, và số giây tồn tại.
 */
export const LITTER = {
  minPower: 0.9, clippings: 6, leaves: 2, burst: 8, perSecond: 7, size: 0.3, speed: 2.8, lift: 2.4, fall: 4.2, drag: 1.9, seconds: 2.6,
  grass: { shapes: ['grass'], colors: [0x8fae4c, 0x7f9a45, 0xb4cf66] } as Foliage,
} as const;

/** Đom đóm và bụi nắng dạt khỏi người chơi trong bán kính `radius`, xa thêm `push`. `gust`: vụ nổ đẩy xa bao nhiêu và lặng lại sau bao nhiêu giây. */
export const MOTE_SCATTER = { radius: 2.6, push: 1.5, gust: { push: 2.4, margin: 2.5, seconds: 1.8 } } as const;

export const CRITTER_IDS = ['chicken', 'dog', 'cat'] as const;
export type CritterId = (typeof CRITTER_IDS)[number];

/** Một con vật nuôi trên sân: loại và chỗ nó hay quanh quẩn. */
export type CritterPlacement = readonly [id: CritterId, x: number, z: number];

/** Tiếng kêu lúc bỏ chạy, là tên trong `SfxName`. */
export type CritterSound = 'cluck' | 'bark' | 'meow';

export interface CritterDefinition {
  /** Bán kính khi va với tường và với nhau, bề dài thân, và cỡ so với hình gốc. */
  radius: number;
  length: number;
  scale: number;
  /** Tốc độ lúc thong thả và lúc chạy, đơn vị world mỗi giây. Người chơi đi khoảng 5. */
  walk: number;
  run: number;
  /** Chân bước nhanh bao nhiêu radian mỗi giây lúc chạy hết sức. */
  cadence: number;
  /** Người tới gần hơn `shy` thì bỏ chạy, xa hơn `calm` thì thôi. Trong tầm `watch` thì đứng nhìn theo và vẫy đuôi; 0 là mặc kệ. */
  shy: number;
  calm: number;
  watch: number;
  /** Đi loanh quanh xa chỗ của mình tối đa chừng này. */
  roam: number;
  /** Số giây đứng nghỉ, ít nhất và nhiều nhất. */
  rest: readonly [number, number];
  sound: CritterSound;
  /** Màu lông, các con lần lượt lấy. */
  coats: readonly number[];
}

export const CRITTERS: Readonly<Record<CritterId, CritterDefinition>> = {
  chicken: {
    radius: 0.24, length: 0.5, scale: 1.25, walk: 0.8, run: 5.2, cadence: 26, shy: 1.9, calm: 3.6, watch: 0, roam: 2.4, rest: [1.5, 4.5],
    sound: 'cluck', coats: [0xf4ead6, 0xa88a68, 0x7d5c48, 0xdccdae],
  },
  dog: {
    radius: 0.38, length: 1, scale: 1.2, walk: 1.2, run: 6, cadence: 17, shy: 1.5, calm: 3.4, watch: 6, roam: 3, rest: [2, 5],
    sound: 'bark', coats: [0xb39a78, 0x6b5a4c],
  },
  cat: {
    radius: 0.28, length: 0.6, scale: 1.25, walk: 0.7, run: 5.6, cadence: 22, shy: 1.2, calm: 3, watch: 3.5, roam: 1.6, rest: [4, 9],
    sound: 'meow', coats: [0xe0a25a, 0x8a8580, 0xf2ead8],
  },
};

/** Cả đàn kêu cách nhau ít nhất chừng này giây. */
export const CRITTER_SOUND_GAP = 2.2;

/** Khói bếp: số cụm khói của mỗi mái, bay lên cao bao nhiêu trong bao nhiêu giây, dạt theo gió, cỡ lúc mới ra và lúc tan, độ đậm. */
/** Đám cháy của thôn: số lưỡi lửa, độ cao bay, thời gian một lưỡi, độ tản chân lửa, cỡ lúc mới và lúc tàn, độ sáng, quầng hắt và cột khói đen. */
export const FIRE = {
  color: 0xff7a1e, core: 0xffc04a, tongues: 20, rise: 3.4, seconds: 0.9, spread: 1.2, size: [2.3, 0.45], strength: 0.85,
  glow: { size: 6, strength: 0.3 },
  smoke: { color: 0x241c1c, puffs: 8, rise: 6.5, seconds: 6, size: [1.2, 3.6], strength: 0.55 },
} as const;

export const SMOKE = { color: 0xd9d4cc, puffs: 9, rise: 3.6, seconds: 7, drift: [1.1, -0.35], size: [0.8, 2.6], strength: 0.6 } as const;
