/**
 * @file Cây Thể Tu (Phase 9C đợt 1): bốn cấp thân thể, các huyệt của cấp Vương Thể, nút lớn phân thân và điểm nhận được.
 * Huyệt nằm ở bodyTree.json (mã, giá, huyệt cần trước, chỗ vẽ trên hình người, tác dụng). Luật ở engine/systems/BodyTree.ts,
 * tác dụng nút lớn ở engine/systems/BodySystem.ts, màn hình ở components/BodyTreePanel.tsx, chữ ở `body` trong locale.ts.
 */
import { atLeastZero, count, flag, loadData, object, oneOf, optional, positive, text, variants } from '../schema/dataSchema';
import file from './bodyTree.json';
import type { StageId } from './stages';

/** Luật của người chơi mà huyệt đổi được. Trừ `parryRefund` (linh lực trả lại), các giá trị là phần được bớt. */
export const BODY_PERKS = ['dashCost', 'dashCooldown', 'guardDrain', 'parryRefund', 'knockback'] as const;
export type BodyPerkId = (typeof BODY_PERKS)[number];

export type BodyEffect =
  | { kind: 'stat'; stat: 'maxHp' | 'spirit'; add: number }
  /** Huyệt không có tác dụng riêng, chỉ cộng chí mạng chung (`BODY_NODE_CRIT`). */
  | { kind: 'none' }
  | { kind: 'perk'; perk: BodyPerkId; value: number };

export interface BodyNode {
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
  cost: count,
  requires: optional(text),
  needsFoundation: optional(flag),
  x: atLeastZero,
  y: atLeastZero,
  isPair: flag,
  effect: variants<BodyEffect, 'kind'>('kind', {
    stat: object({ kind: oneOf('stat'), stat: oneOf('maxHp', 'spirit'), add: positive }),
    none: object({ kind: oneOf('none') }),
    perk: object({ kind: oneOf('perk'), perk: oneOf(...BODY_PERKS), value: positive }),
  }),
}));

export const BODY_NODE_IDS = Object.keys(BODY_NODES) as BodyNodeId[];

/** Mỗi huyệt đã mở, ngoài tác dụng riêng, còn cộng chừng này tỉ lệ chí mạng. */
export const BODY_NODE_CRIT = 0.002;

export const BODY_TIER_IDS = ['vuong', 'than', 'thanh', 'tien'] as const;
export type BodyTierId = (typeof BODY_TIER_IDS)[number];

/** `at` là tổng điểm để đầy cấp và mở nút lớn. Cấp `isLocked` mới chỉ hiện tên, mở ở chương sau. */
export const BODY_TIERS: Readonly<Record<BodyTierId, { at: number; color: string; isLocked: boolean }>> = {
  vuong: { at: 32, color: '#f0c763', isLocked: false },
  than: { at: 60, color: '#6fd3ff', isLocked: true },
  thanh: { at: 100, color: '#d99bff', isLocked: true },
  tien: { at: 150, color: '#fff3c4', isLocked: true },
};

/**
 * Nút lớn của Vương Thể: lướt để lại phân thân ở chỗ vừa đứng. Quái thường trong `lureRadius` đuổi theo nó, hết `life` giây thì nổ.
 * `damage` là bội số sát thương một nhát chém. Số nháp, chưa đo cân bằng.
 */
export const BODY_DECOY = { life: 2.2, cooldown: 8, lureRadius: 7, blastRadius: 2.8, damage: 4, knockback: 5, color: 0xf0c763 };

/** Điểm nhận được. Ải chỉ tính lần thắng đầu trong ván được tính; thử thách mỗi cái một điểm. Tổng hiện có 47. */
export const BODY_REWARDS: { stages: Readonly<Partial<Record<StageId, number>>>; foundation: number; challenge: number } = {
  // Lối vào hậu sơn, Hậu sơn (Cửu U Yêu Vương) và Linh Mạch Cổ Đàm (boss cuối Chương 1).
  stages: { loi_hau_son: 3, stage_1: 4, co_dam: 4 },
  foundation: 7,
  challenge: 1,
};
