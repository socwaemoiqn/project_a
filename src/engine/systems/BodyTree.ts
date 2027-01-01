/**
 * @file Luật của cây Thể Tu: tính điểm từ ô lưu, huyệt nào khai mở được, cấp nào đã đầy, tác dụng gộp lại, và các giao dịch ghi ô lưu.
 * Chỉ có hàm thuần. Số liệu ở src/data/bodyTree.ts; `RunFlow` ghi qua `SaveStore.transact` và đưa tác dụng vào `StatSheet` cùng `CharacterController`.
 */
import { BODY_NODE_CRIT, BODY_NODE_IDS, BODY_NODES, BODY_REWARDS, BODY_TIERS, type BodyNodeId, type BodyPerkId } from '../../data/bodyTree';
import type { StageId } from '../../data/stages';
import type { ActiveModifier } from '../../data/stats';
import type { Deal } from '../core/deal';
import type { SaveData } from '../core/SaveStore';

/** Luật riêng của người chơi do thân thể. `isDecoy` là nút lớn của Vương Thể, `isWave` là nút lớn của Thần Thể. */
export interface BodyPerks extends Record<BodyPerkId, number> {
  isDecoy: boolean;
  isWave: boolean;
}

export const NO_BODY_PERKS: Readonly<BodyPerks> = { dashCost: 0, dashCooldown: 0, guardDrain: 0, parryRefund: 0, knockback: 0, decoyCooldown: 0, decoyDamage: 0, decoyRadius: 0, isDecoy: false, isWave: false };

type BodySave = Pick<SaveData, 'bodyNodes' | 'bodyStages' | 'foundation' | 'milestones'>;

/** Tổng điểm đã nhận. Không lưu riêng: luôn suy từ các phần thưởng đã có. */
export function bodyPoints(save: BodySave): number {
  const stages = save.bodyStages.reduce((sum, stage) => sum + (BODY_REWARDS.stages[stage] ?? 0), 0);
  const challenges = save.milestones.filter((id) => id.startsWith('challenge:')).length;
  return stages + challenges * BODY_REWARDS.challenge + (save.foundation ? BODY_REWARDS.foundation : 0);
}

export const bodySpent = (nodes: readonly BodyNodeId[]): number => nodes.reduce((sum, id) => sum + BODY_NODES[id].cost, 0);

/** Chỉ giữ những huyệt đứng đúng thứ tự khai mở, để bản lưu hỏng không mở được huyệt giữa chừng. */
export function fitBodyNodes(nodes: readonly BodyNodeId[]): BodyNodeId[] {
  const open = new Set<string>();
  for (const id of BODY_NODE_IDS) {
    const { requires } = BODY_NODES[id];
    if (nodes.includes(id) && (!requires || open.has(requires)) && hasBodyTier([...open] as BodyNodeId[], id)) open.add(id);
  }
  return BODY_NODE_IDS.filter((id) => open.has(id));
}

/** Huyệt còn hợp lệ với số điểm và cảnh giới hiện có; không thì trả về rỗng. */
export const affordBodyNodes = (save: BodySave): BodyNodeId[] => (bodySpent(save.bodyNodes) > bodyPoints(save)
  || (!save.foundation && save.bodyNodes.some((id) => BODY_NODES[id].needsFoundation)) ? [] : save.bodyNodes);

export const isBodyNodeReady = (save: BodySave, id: BodyNodeId): boolean => {
  const { requires, cost, needsFoundation } = BODY_NODES[id];
  return !save.bodyNodes.includes(id) && hasBodyTier(save.bodyNodes, id) && (!needsFoundation || save.foundation !== null) && (!requires || save.bodyNodes.includes(requires as BodyNodeId))
    && bodyPoints(save) - bodySpent(save.bodyNodes) >= cost;
};

export const isVuongBody = (nodes: readonly BodyNodeId[]): boolean => bodySpent(nodes) >= BODY_TIERS.vuong.at;
export const isThanBody = (nodes: readonly BodyNodeId[]): boolean => bodySpent(nodes) >= BODY_TIERS.than.at;

/** Cấp của huyệt này đã mở chưa: Thần Thể cần đầy Vương Thể. */
export const hasBodyTier = (nodes: readonly BodyNodeId[], id: BodyNodeId): boolean => BODY_NODES[id].tier === 'vuong' || isVuongBody(nodes);

export function bodyModifiers(nodes: readonly BodyNodeId[]): ActiveModifier[] {
  const modifiers: ActiveModifier[] = nodes.flatMap((id) => {
    const { effect } = BODY_NODES[id];
    return effect.kind === 'stat' ? [{ stat: effect.stat, add: effect.add, from: 'body' as const }] : [];
  });
  if (nodes.length > 0) modifiers.push({ stat: 'critChance', add: nodes.length * BODY_NODE_CRIT, from: 'body' });
  return modifiers;
}

export function bodyPerks(nodes: readonly BodyNodeId[]): BodyPerks {
  const perks = { ...NO_BODY_PERKS, isDecoy: isVuongBody(nodes), isWave: isThanBody(nodes) };
  for (const id of nodes) {
    const { effect } = BODY_NODES[id];
    if (effect.kind === 'perk') perks[effect.perk] += effect.value;
  }
  return perks;
}

export const openBodyDeal = (id: BodyNodeId): Deal => ({
  check: (save) => isBodyNodeReady(save, id),
  apply: (draft) => {
    draft.bodyNodes = [...draft.bodyNodes, id];
  },
});

/** Tẩy điểm: miễn phí, gỡ hết. */
export const resetBodyDeal = (): Deal => ({
  check: (save) => save.bodyNodes.length > 0,
  apply: (draft) => {
    draft.bodyNodes = [];
  },
});

/** Điểm của lần thắng đầu một ải. Đã nhận rồi hoặc ải không cho điểm thì giao dịch không thành. */
export const claimBodyStageDeal = (stage: StageId): Deal => ({
  check: (save) => BODY_REWARDS.stages[stage] !== undefined && !save.bodyStages.includes(stage),
  apply: (draft) => {
    draft.bodyStages = [...draft.bodyStages, stage];
  },
});
