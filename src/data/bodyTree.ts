/**
 * @file Cây Thể Tu (Phase 9C): bốn cấp thân thể, các huyệt của Vương Thể và Thần Thể, hai nút lớn (phân thân, lướt chấn sóng) và điểm nhận được.
 * Huyệt nằm ở bodyTree.json (mã, giá, huyệt cần trước, chỗ vẽ trên hình người, tác dụng). Luật ở engine/systems/BodyTree.ts,
 * tác dụng nút lớn ở engine/systems/BodySystem.ts, màn hình ở components/BodyTreePanel.tsx, chữ ở `body` trong locale.ts.
 */
import { atLeastZero, count, flag, loadData, object, oneOf, optional, positive, text, variants } from '../schema/dataSchema';
import file from './bodyTree.json';
import type { StageId } from './stages';

/**
 * Luật của người chơi mà huyệt đổi được. `parryRefund` là linh lực trả lại, `decoyCooldown` là số giây phân thân hồi nhanh hơn,
 * `decoyDamage` và `decoyRadius` là phần cộng thêm cho cú nổ của phân thân, các giá trị còn lại là phần được bớt.
 */
export const BODY_PERKS = ['dashCost', 'dashCooldown', 'guardDrain', 'parryRefund', 'knockback', 'decoyCooldown', 'decoyDamage', 'decoyRadius'] as const;
export type BodyPerkId = (typeof BODY_PERKS)[number];

/** Chỉ số mà huyệt cộng thẳng vào `StatSheet`. */
export type BodyStatId = 'maxHp' | 'spirit' | 'finalReduce';

export type BodyEffect =
  | { kind: 'stat'; stat: BodyStatId; add: number }
  /** Huyệt không có tác dụng riêng, chỉ cộng chí mạng chung (`BODY_NODE_CRIT`). */
  | { kind: 'none' }
  | { kind: 'perk'; perk: BodyPerkId; value: number };

export interface BodyNode {
  /** Cấp thân thể chứa huyệt. Huyệt Thần Thể chỉ mở được khi đã đầy Vương Thể. */
  tier: 'vuong' | 'than';
  cost: number;
  /** Huyệt phải khai mở trước. Bỏ trống là huyệt đầu. */
  requires?: string;
  /** Chỉ khai mở được sau khi Trúc Cơ. */
  needsFoundation?: boolean;
  /** Chỗ vẽ trên hình người (khung 600x660). Huyệt đôi thì vẽ thêm một điểm đối xứng. */
  x: number;
  y: number;
  isPair: boolean;
  effect: BodyEffect;
}

export type BodyNodeId = keyof typeof file.nodes;

export const BODY_NODES: Readonly<Record<BodyNodeId, BodyNode>> = loadData('bodyTree.json', file, 1, 'nodes', object<BodyNode>({
  tier: oneOf('vuong', 'than'),
  cost: count,
  requires: optional(text),
  needsFoundation: optional(flag),
  x: atLeastZero,
  y: atLeastZero,
  isPair: flag,
  effect: variants<BodyEffect, 'kind'>('kind', {
    stat: object({ kind: oneOf('stat'), stat: oneOf('maxHp', 'spirit', 'finalReduce'), add: positive }),
    none: object({ kind: oneOf('none') }),
    perk: object({ kind: oneOf('perk'), perk: oneOf(...BODY_PERKS), value: positive }),
  }),
}));

export const BODY_NODE_IDS = Object.keys(BODY_NODES) as BodyNodeId[];

/** Mỗi huyệt đã mở, ngoài tác dụng riêng, còn cộng chừng này tỉ lệ chí mạng. */
export const BODY_NODE_CRIT = 0.003;

export const BODY_TIER_IDS = ['vuong', 'than', 'thanh', 'tien'] as const;
export type BodyTierId = (typeof BODY_TIER_IDS)[number];

/** `at` là tổng điểm để đầy cấp và mở nút lớn. Cấp `isLocked` mới chỉ hiện tên, mở ở chương sau. */
export const BODY_TIERS: Readonly<Record<BodyTierId, { at: number; color: string; isLocked: boolean }>> = {
  vuong: { at: 32, color: '#f0c763', isLocked: false },
  than: { at: 60, color: '#6fd3ff', isLocked: false },
  thanh: { at: 100, color: '#d99bff', isLocked: true },
  tien: { at: 150, color: '#fff3c4', isLocked: true },
};

/**
 * Nút lớn của Vương Thể: lướt để lại phân thân ở chỗ vừa đứng. Quái thường trong `lureRadius` đuổi theo nó, hết `life` giây thì nổ.
 * `damage` là bội số sát thương một nhát chém. Số nháp, chưa đo cân bằng.
 */
export const BODY_DECOY = { life: 2.2, cooldown: 8, lureRadius: 7, blastRadius: 2.8, damage: 4, knockback: 5, color: 0xf0c763 };

/**
 * Nút lớn của Thần Thể, nâng cấp cú lướt (phím Shift): lướt dội một vòng sóng bán kính `radius`, đẩy quái thường ra `push` đơn vị.
 * Tinh anh và boss chịu sát thương nhưng không bị đẩy. `damage` là bội số sát thương một nhát chém. Sóng chưa hồi thì lướt như cũ.
 * `time` là số giây vòng sóng lan. Lần lướt dội được sóng còn cho tốc độ chạy thêm `haste` (phần cộng) trong `hasteTime` giây,
 * không cộng dồn. Số nháp, chưa đo cân bằng.
 */
export const BODY_WAVE = { cooldown: 3, radius: 3.2, damage: 1, push: 2.4, time: 0.45, haste: 0.15, hasteTime: 2, color: 0x6fd3ff };

/** Điểm nhận được. Ải chỉ tính lần thắng đầu trong ván được tính; thử thách mỗi cái một điểm. Tổng hiện có 81. */
export const BODY_REWARDS: { stages: Readonly<Partial<Record<StageId, number>>>; foundation: number; challenge: number } = {
  // Lối vào hậu sơn, Hậu sơn (Cửu U Yêu Vương) và Linh Mạch Cổ Đàm (boss cuối Chương 1).
  // Chương 2: mỗi ải 2 điểm, ba ải khó hơn 3, Huyết Cừu (boss cuối) 4.
  stages: { loi_hau_son: 3, stage_1: 4, co_dam: 4, ha_son: 2, dam_suong: 2, truy_sat: 2, thon_chay: 2, no_cu: 3, dang_le: 3, quyet_minh: 3, huyet_cuu: 4 },
  foundation: 7,
  challenge: 1,
};
