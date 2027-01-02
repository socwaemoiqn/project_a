/**
 * @file Số liệu của các chiêu đặc biệt chạy theo khung chung (`SPELLS`): Hoả Xà Thuật, Băng Trùy Thuật, Thanh Đằng Thuật, Trấn Sơn Ấn và Cửu U Trấn Hồn.
 * `SpellSystem` chạy chiêu theo `kind`, `CharacterController` giữ hồi chiêu và hướng ngắm, `specialInfo.ts` lấy số cho lời mô tả.
 * Chiêu mới thuộc kiểu có sẵn chỉ cần thêm mã và một mục ở đây; chỗ còn thiếu (tên, hình, cách mở) thì TypeScript báo.
 */

export const SPELL_IDS = ['fireSnake', 'iceSpikes', 'vines', 'mountainSeal', 'soulSeal'] as const;
export type SpellId = (typeof SPELL_IDS)[number];

/** Tiếng của chiêu, là tên trong `SfxName`. */
export type SpellSound = SpellId | 'soulSealBlast';

/** Khoảng cách theo đơn vị world, góc tính bằng radian, thời gian tính bằng giây. */
interface SpellBase {
  /** `direction` bay theo hướng ngắm, `point` đánh vào một chỗ trên sàn, `self` nổ quanh người. */
  aim: 'direction' | 'point' | 'self';
  /** Động tác tung chiêu: đẩy chưởng về phía trước, hoặc nện xuống đất. */
  gesture: 'thrust' | 'slam';
  /** Tính từ lúc tung chiêu. */
  cooldown: number;
  /** Sát thương của mỗi nhịp. Con nào còn đứng trong vùng thì trúng mọi nhịp. */
  damage: number;
  /** Số nhịp, và quãng giữa hai nhịp. */
  pulses: number;
  interval: number;
  /** Từ lúc tung tới nhịp đầu. Bỏ trống là đánh ngay. */
  delay?: number;
  knockback: number;
  /** Bớt chừng này phần sát thương nhận vào, từ lúc tung cho tới khi mọi nhịp đã xong. Không tính máu mất dần vì độc. */
  guard?: number;
  color: number;
  /** Tiếng và độ rung của mỗi nhịp. */
  sound: SpellSound;
  shake: number;
}

/** Hình quạt trước mặt, đi theo người trong lúc phun. */
export interface ConeSpell extends SpellBase {
  kind: 'cone';
  reach: number;
  halfAngle: number;
}

/** Gai trồi lên quanh chỗ tung chiêu, mỗi nhịp một lượt gai phủ cả vùng. */
export interface EruptionSpell extends SpellBase {
  kind: 'eruption';
  radius: number;
}

/** Chiêu đánh vào một chỗ trên sàn. */
interface PointSpell extends SpellBase {
  aim: 'point';
  /** Ngắm xa nhất chừng này, tính từ người chơi. */
  range: number;
  radius: number;
}

/** Dây mọc lên ở chỗ ngắm, giữ chân quái và đánh theo nhịp. */
export interface SnareSpell extends PointSpell {
  kind: 'snare';
  /** Giữ chân chừng này giây. Hạng nào bị giữ và nghỉ bao lâu ở `ROOT` trong afflictions.ts. */
  root: number;
}

/** Vật nặng rơi xuống chỗ ngắm, chạm đất sau `delay` giây. */
export interface DropSpell extends PointSpell {
  kind: 'drop';
}

/** Ấn quanh chỗ ngắm sáng lần lượt, mỗi nhịp một ấn kéo quái vào giữa, đủ ấn thì nổ ở tâm. */
export interface GatherSpell extends PointSpell {
  kind: 'gather';
  /** Mỗi nhịp kéo vào chừng này. Hạng nào bị kéo ở `PULL_RANKS` trong afflictions.ts. */
  pull: number;
  /** Cú nổ, `delay` giây sau nhịp cuối. */
  blast: { readonly delay: number; readonly radius: number; readonly damage: number; readonly sound: SpellSound; readonly shake: number };
  /** Thu Hồn: mỗi con chết trong vùng kéo trước lúc nổ cho cú nổ thêm chừng này phần sát thương, tính tối đa `max` con. */
  harvest: { readonly bonus: number; readonly max: number };
}

export type SpellDefinition = ConeSpell | EruptionSpell | SnareSpell | DropSpell | GatherSpell;

/** Không ngắm bằng chuột thì đánh vào chỗ phía trước, cách người chừng này phần của tầm ngắm. */
export const SPOT_FORWARD = 0.55;
/** Chỗ ngắm cách mép sân ít nhất chừng này. */
export const SPOT_MARGIN = 0.5;

export const SPELLS = {
  /** Hoả Xà Thuật. Hệ Hỏa nên để lại thiêu đốt. Tô vàng cam, vì đỏ là màu vùng cảnh báo của quái. */
  fireSnake: {
    kind: 'cone', aim: 'direction', gesture: 'thrust', cooldown: 8,
    damage: 17, pulses: 3, interval: 0.22, knockback: 1.5, guard: 0.4,
    reach: 8, halfAngle: (35 * Math.PI) / 180,
    color: 0xffb33c, sound: 'fireSnake', shake: 0.18,
  },
  /** Băng Trùy Thuật. Hệ Thủy: mỗi nhịp thêm một tầng lạnh. Không đẩy lùi, để nhịp sau vẫn trúng đủ. */
  iceSpikes: {
    kind: 'eruption', aim: 'self', gesture: 'slam', cooldown: 9,
    damage: 18, pulses: 3, interval: 0.35, knockback: 0,
    radius: 4.5,
    color: 0x8fdcff, sound: 'iceSpikes', shake: 0.35,
  },
  /** Thanh Đằng Thuật. Hệ Mộc: bốn nhịp là bốn tầng độc, đủ để đòn Hỏa kích Độc bạo; độc mạnh hơn theo `POISON_POWER`. Mọi nhịp nằm trong lúc còn giữ chân. */
  vines: {
    kind: 'snare', aim: 'point', gesture: 'slam', cooldown: 11,
    damage: 12, pulses: 4, interval: 0.32, knockback: 0,
    range: 7, radius: 2.5, root: 1.2,
    color: 0x86d957, sound: 'vines', shake: 0.12,
  },
  /** Trấn Sơn Ấn. Hệ Thổ nên làm choáng ngắn, và làm vỡ băng con đang có từ 2 tầng lạnh. */
  mountainSeal: {
    kind: 'drop', aim: 'point', gesture: 'slam', cooldown: 10,
    damage: 60, pulses: 1, interval: 0, delay: 0.3, knockback: 4,
    range: 7, radius: 4.4,
    color: 0xe2b45c, sound: 'mountainSeal', shake: 0.7,
  },
  /** Cửu U Trấn Hồn. Hệ Ám nên không để lại hiệu ứng, và Cửu U Yêu Vương miễn nhiễm. Vùng nổ nhỏ hơn vùng kéo, vì quái đã bị gom vào giữa. */
  soulSeal: {
    kind: 'gather', aim: 'point', gesture: 'slam', cooldown: 10,
    damage: 6, pulses: 9, interval: 0.2, knockback: 0,
    range: 7, radius: 5.5, pull: 0.5,
    blast: { delay: 0.28, radius: 3, damage: 70, sound: 'soulSealBlast', shake: 0.75 },
    harvest: { bonus: 0.06, max: 10 },
    color: 0xb48cff, sound: 'soulSeal', shake: 0.06,
  },
} as const satisfies Readonly<Record<SpellId, SpellDefinition>>;

/**
 * Bản tiến hóa của chiêu bằng Mảnh công pháp (manuals.ts). Chỉ ghi chỗ khác bản gốc; lớp của chiêu đọc khi bậc từ 1 trở lên.
 * Bậc Trúc Cơ của cả năm chiêu ngũ hành (Nhất Kiếm Trảm cũng ở đây dù không chạy theo `SPELLS`). Mạnh hơn bản gốc chút ít.
 * - "Tam Xà Bạo": quạt lửa rộng hơn, và sau nhịp cuối ba đầu rắn nổ ở cuối ba làn.
 * - "Băng Liên Trận": vùng rộng hơn, sau nhịp cuối thêm một đợt gai lớn.
 * - "Cửu Đằng Tỏa": vùng rộng hơn, sau nhịp cuối một chùm đại đằng trồi ở giữa.
 * - "Tam Sơn Ấn": sau ấn chính, hai ấn nhỏ giáng hai bên.
 * - "Kiếm Khí Tam Phân": thêm hai đường kiếm nhỏ chém chéo hai bên.
 */
export const SPELL_EVOLUTIONS = {
  sword: { angle: (22 * Math.PI) / 180, damageRatio: 0.2, width: 0.65 },
  iceSpikes: { radius: 5.3, finale: { delay: 0.3, damage: 10 } },
  vines: { radius: 4.2, density: 1.7, finale: { delay: 0.25, damage: 10, radius: 2.2, height: 2.1 } },
  mountainSeal: { sides: { offset: 3.6, radius: 2.4, delay: 0.3, damage: 13, knockback: 2 } },
  fireSnake: {
    halfAngle: (45 * Math.PI) / 180,
    burst: { delay: 0.34, reach: 0.82, spread: 0.72, radius: 1.8, damage: 10, knockback: 1 },
  },
} as const;

/** Những chiêu phải ngắm, vào một hướng hoặc một chỗ. */
export type AimedSpellId = { [K in SpellId]: (typeof SPELLS)[K]['aim'] extends 'self' ? never : K }[SpellId];
export function isAimedSpell(id: SpellId): id is AimedSpellId {
  return SPELLS[id].aim !== 'self';
}
/** Số giây từ lúc tung tới khi mọi nhịp đã xong, mỗi nhịp tính cả quãng của nó. */
export function spellTime({ delay = 0, pulses, interval }: SpellDefinition): number {
  return delay + pulses * interval;
}
export function isSpell(id: string): id is SpellId {
  return id in SPELLS;
}
