/**
 * @file Hiệu ứng bất lợi mà mỗi hệ để lại trên quái (`AFFLICTIONS`): Kim phá giáp, Mộc gây độc, Thủy làm chậm rồi đóng băng, Hỏa thiêu đốt, Thổ làm choáng; và độc của quái lên người chơi. Chỉ có số liệu.
 * Kỹ năng nào thuộc hệ nào ở elements.ts. `Afflictions` giữ trạng thái trên từng con, `CombatSystem` gây ra, `AfflictionSystem` chạy đồng hồ, `AfflictionMarks` vẽ biểu tượng, `AfflictionBodies` vẽ hiệu ứng trên thân.
 */
import type { EnemyRank } from './difficulty';
import type { DamageElement, ElementSource } from './elements';

/** Cháy: mất thêm một phần sát thương của đòn, chia đều theo nhịp. Đòn mạnh hơn thay đòn cũ, không cộng dồn. */
export interface BurnEffect {
  kind: 'burn';
  /** Tổng sát thương cháy so với sát thương của đòn. */
  ratio: number;
  seconds: number;
  /** Mỗi nhịp cách nhau chừng này giây. `seconds` nên chia hết cho số này. */
  interval: number;
}

/** Lạnh: mỗi lần trúng chậm thêm một tầng, đủ tầng thì đóng băng. */
export interface ChillEffect {
  kind: 'chill';
  /** Mỗi tầng chậm đi chừng này phần tốc độ. */
  slow: number;
  /** Số tầng để đóng băng. */
  stacks: number;
  /** Mọi tầng tan sau chừng này giây không trúng thêm. */
  seconds: number;
  /** Đóng băng bao nhiêu giây. 0 là hạng này không bao giờ bị đóng băng. */
  freeze: Readonly<Record<EnemyRank, number>>;
  /** Chậm nhiều nhất chừng này, dù bao nhiêu tầng. */
  maxSlow: Readonly<Record<EnemyRank, number>>;
  /** Tan băng rồi thì chừng này giây không cộng tầng, để không con nào bị giữ mãi. */
  rest: number;
}

/** Độc: mỗi lần trúng thêm một tầng, càng nhiều tầng càng mất máu nhanh. Trúng thêm thì tính lại thời gian của mọi tầng. */
export interface PoisonEffect {
  kind: 'poison';
  /** Mỗi tầng mỗi giây gây chừng này phần sát thương của đòn. */
  ratio: number;
  seconds: number;
  interval: number;
  /** Số tầng tối đa. */
  stacks: number;
}

/** Choáng rất ngắn, đủ để ngắt những đòn có `breakStun` thấp hơn. */
export interface StunEffect {
  kind: 'stun';
  /** 0 là hạng này không bao giờ bị choáng. */
  seconds: Readonly<Record<EnemyRank, number>>;
  /** Hai lần choáng của cùng một con cách nhau ít nhất chừng này giây, để không con nào bị giữ mãi. */
  rest: number;
}

/** Phá giáp: mỗi lần trúng thêm một tầng, càng nhiều tầng càng nhận thêm sát thương từ mọi đòn. Trúng thêm thì tính lại thời gian của mọi tầng. */
export interface SunderEffect {
  kind: 'sunder';
  /** Mỗi tầng nhận thêm chừng này phần sát thương. */
  bonus: number;
  /** Số tầng tối đa. */
  stacks: number;
  seconds: number;
}

/** Mã của từng hiệu ứng. */
export type AfflictionKind = AfflictionEffect['kind'];
export type AfflictionEffect = BurnEffect | ChillEffect | PoisonEffect | StunEffect | SunderEffect;

/** Hệ không có ở đây thì chỉ gây sát thương. */
export const AFFLICTIONS: Readonly<Partial<Record<DamageElement, AfflictionEffect>>> = {
  metal: { kind: 'sunder', bonus: 0.03, stacks: 5, seconds: 4 },
  wood: { kind: 'poison', ratio: 0.05, seconds: 4, interval: 0.5, stacks: 5 },
  earth: { kind: 'stun', seconds: { minion: 0.45, elite: 0.45, champion: 0, boss: 0 }, rest: 3 },
  fire: { kind: 'burn', ratio: 0.25, seconds: 2, interval: 0.5 },
  water: {
    kind: 'chill', slow: 0.15, stacks: 3, seconds: 5, rest: 4,
    freeze: { minion: 1, elite: 1, champion: 0, boss: 0 },
    maxSlow: { minion: 0.3, elite: 0.3, champion: 0.3, boss: 0.1 },
  },
};

/**
 * Kháng bất lợi của từng hạng: hiệu ứng ngắn đi chừng này phần, 0..1. Trúng là luôn dính. Riêng độc thì yếu đi chứ không ngắn đi,
 * vì kỹ năng Mộc đánh thưa, độc ngắn thì tầng cũ tan trước khi kịp cộng tầng mới.
 */
export const AFFLICTION_RESIST: Readonly<Record<EnemyRank, number>> = { minion: 0.15, elite: 0.25, champion: 0.35, boss: 0.5 };

/**
 * Giữ chân (Thanh Đằng Thuật): con bị giữ không đi, không lao và không bị đẩy, nhưng vẫn đánh được ai đứng sát nó. Hạng không có trong
 * `ranks` không bao giờ bị giữ. Hết giữ rồi thì `rest` giây sau mới giữ lại được, để không con nào bị giữ mãi.
 */
export const ROOT: { readonly ranks: readonly EnemyRank[]; readonly rest: number } = { ranks: ['minion', 'elite'], rest: 3 };

/** Cửu U Trấn Hồn kéo được những hạng này. Con đang bị giữ chân hoặc đóng băng thì không. */
export const PULL_RANKS: readonly EnemyRank[] = ['minion', 'elite'];

/** Độc của nguồn này mạnh gấp mấy lần bình thường, nên Độc bạo sinh ra từ nó cũng vậy. Không có tên ở đây là 1. */
export const POISON_POWER: Readonly<Partial<Record<ElementSource, number>>> = { vines: 2 };

/** Hai chiêu này đã giữ hoặc làm chậm cả bầy theo cách riêng, nên không để lại thêm hiệu ứng của hệ. */
export const WITHOUT_AFFLICTION: readonly ElementSource[] = ['freeze', 'rain'];

/** Các phản ứng khi hai hệ gặp nhau trên cùng một con. */
export type ReactionId = 'toxicBlast' | 'shatter';

/** Chữ bật lên trên đầu quái: vừa bị đóng băng, hoặc vừa có phản ứng. */
export type ElementWord = 'frozen' | ReactionId | 'dodge';

/** Kết hợp hệ. Phản ứng dùng hết tầng đang có, không để lại hiệu ứng mới và không nổ dây chuyền. */
export const REACTIONS = {
  /** Hỏa trúng con có từ `stacks` tầng độc: nổ quanh nó, gây ngay lượng độc của `seconds` giây. Mỗi frame nhiều nhất `perFrame` vụ. */
  toxicBlast: { stacks: 3, seconds: 6, radius: 1.8, perFrame: 4, color: 0xa6e84a, sparks: 9 },
  /** Thổ trúng con đang đóng băng, hoặc lạnh từ `stacks` tầng: chịu thêm `ratio` sát thương của đòn, rồi `rest` giây không cộng tầng lạnh. */
  shatter: { stacks: 2, ratio: 0.6, rest: 4, color: 0xa9e6ff, sparks: 10 },
} as const;

/** Phá giáp và Hoán Vũ cộng lại không vượt quá mức này, 1.3 là nhận thêm 30%. */
export const MAX_DAMAGE_TAKEN = 1.3;

/**
 * Độc của quái lên người chơi, cho đòn có `poisons`. Nhẹ hơn độc lên quái: không cộng tầng, đòn mạnh hơn thay đòn cũ, không làm chết,
 * và lướt là hết. `ratio` là tổng sát thương so với đòn đã trúng.
 */
export const PLAYER_POISON = { ratio: 0.4, seconds: 4, interval: 0.5 } as const;

/** Biểu tượng nhỏ trên đầu quái đang dính hiệu ứng. Boss không có, vì đã hiện ở khung thông tin boss. Khoảng cách theo đơn vị world. */
export const AFFLICTION_MARK = {
  size: 0.6,
  /** Của tinh anh. */
  majorSize: 0.85,
  /** Cách đỉnh đầu, đủ chỗ cho thanh máu ở giữa. */
  gap: 0.36,
  /** Mờ dần trong chừng này giây cuối. */
  fade: 0.4,
} as const;

/** Hình vẽ trùm lên thân quái: khối băng, bọt độc, vết nứt giáp. Cháy và choáng chỉ có biểu tượng trên đầu và ám màu. Số nhân theo cỡ của từng con. */
export const AFFLICTION_BODY = {
  /** Bề ngang so với đường kính va chạm của nó. */
  width: 1.75,
  /** `height` là phần chiều cao của hình. Boss mờ hơn để còn thấy rõ dáng ra đòn. */
  looks: {
    ice: { height: 1.02, opacity: 0.85, bossOpacity: 0.85 },
    poison: { height: 1, opacity: 0.85, bossOpacity: 0.65 },
    sunder: { height: 0.9, opacity: 0.9, bossOpacity: 0.7 },
  },
  /** Dời về phía camera chừng này, để luôn nằm trước thân con đó. */
  toCamera: 0.08,
} as const;

/** Hai chữ báo cùng loại cách nhau ít nhất chừng này giây, vì cả đám có thể đóng băng hoặc nổ cùng lúc. */
export const ELEMENT_WORD_GAP = 0.25;
