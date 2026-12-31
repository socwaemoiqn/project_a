/**
 * @file Các dòng chỉ số mà một thẻ Cơ Duyên cộng vào `StatSheet`.
 * `BoonSystem` dùng khi áp dụng thẻ, bảng xem trước của thẻ (`forecastRows.ts`) dùng để tính trước khi chọn.
 */
import { BOONS, type BoonId } from '../../data/boons';
import type { ActiveModifier } from '../../data/stats';

export interface BoonModifiers {
  modifiers: readonly ActiveModifier[];
  /** Chỉ có tác dụng khi đủ điều kiện, như vừa lướt hoặc đang đứng yên. */
  isConditional: boolean;
}

export function boonModifiers(id: BoonId): BoonModifiers {
  const { effect } = BOONS[id];
  switch (effect.kind) {
    case 'dashFury':
    case 'stillPower':
      return { modifiers: [{ stat: 'damage', multiply: 1 + effect.damage, from: id }], isConditional: true };
    case 'giant':
      return {
        modifiers: [{ stat: 'moveSpeed', multiply: 1 + effect.speed, from: id }, { stat: 'maxHp', multiply: 1 + effect.hp, from: id }],
        isConditional: false,
      };
    default:
      return { modifiers: [], isConditional: false };
  }
}
