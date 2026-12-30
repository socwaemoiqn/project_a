/**
 * @file Tác dụng của vật phẩm khi nhặt, mỗi kiểu một bộ xử lý: hồi máu, hút Linh Khí.
 * `ItemSystem` gọi. Kiểu tác dụng khai báo ở `ItemEffect` trong src/data/items.ts.
 */
import { ITEMS, type ItemEffect, type ItemId } from '../../data/items';
import type { CharacterController } from '../character/CharacterController';
import type { DamageNumbers } from '../sandbox/DamageNumbers';
import type { VFXManager } from '../sandbox/VFXManager';
import type { PickupSystem } from './PickupSystem';

/** Những gì các bộ xử lý được dùng. */
export interface ItemEffectContext {
  player: CharacterController;
  pickups: PickupSystem;
  vfx: VFXManager;
  numbers: DamageNumbers;
}

type EffectKind = ItemEffect['kind'];
type Handler<K extends EffectKind> = (effect: Extract<ItemEffect, { kind: K }>, context: ItemEffectContext) => boolean;

const HEAL_COLOR = 0x7dff8a;
const ATTRACT_COLOR = 0xffd75a;

/** Mỗi kiểu tác dụng một bộ xử lý. Trả về false nếu lúc này chưa cần, và vật phẩm nằm lại trên sân. */
const HANDLERS: { readonly [K in EffectKind]: Handler<K> } = {
  heal: ({ ratio }, { player, vfx, numbers }) => {
    const gained = player.heal(ratio, true);
    if (gained === 0) return false;
    const { x, z } = player.position;
    numbers.spawn(x, 1.9, z + 0.3, gained, HEAL_COLOR, 1.2);
    vfx.sparkBurst(x, 0.9, z + 0.2, 0, 18, HEAL_COLOR);
    return true;
  },
  attract: (_, { player, pickups, vfx }) => {
    pickups.attractAll();
    vfx.shockwave(player.position.x, player.position.z, 4, ATTRACT_COLOR);
    return true;
  },
};

/** @returns false nếu chưa cần dùng */
export function applyItem(id: ItemId, context: ItemEffectContext): boolean {
  const { effect } = ITEMS[id];
  return (HANDLERS[effect.kind] as Handler<EffectKind>)(effect, context);
}
