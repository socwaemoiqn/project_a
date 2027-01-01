/**
 * @file Luật luyện đan: luyện (80% thành), chọn đan mang theo, mua đan phương, bán linh dược, bốc đồ rơi và cất đồ rơi.
 * Chỉ có hàm thuần, trả về `Deal` để mọi thay đổi đi qua `SaveStore.transact`. `RunFlow` gọi; màn Chế tạo và Thương Các dùng `canBrew`. Số liệu ở src/data/alchemy.ts.
 */
import { ALCHEMY, MATERIAL_IDS, noMaterials, PILL_IDS, PILLS, type Carried, type MaterialId, type Materials, type PillId } from '../../data/alchemy';
import type { HerbGrade } from '../../data/herbs';
import type { Deal } from '../core/deal';
import type { SaveData } from '../core/SaveStore';

export const hasMaterials = (save: Readonly<SaveData>, id: PillId): boolean =>
  MATERIAL_IDS.every((material) => save.materials[material] >= (PILLS[id].materials[material] ?? 0));

export const canBrew = (save: Readonly<SaveData>, id: PillId): boolean =>
  save.recipes.includes(id) && hasMaterials(save, id) && save.stones >= PILLS[id].fee;

/** Bỏ đan vào ô trống đầu tiên; đủ ba ô thì giữ nguyên. */
const fillSlot = (carried: Carried, id: PillId): Carried => {
  const free = carried.indexOf(null);
  return carried.map((each, slot) => (slot === free ? id : each));
};

/** Bỏ một loại đan (hoặc null để tháo) vào đúng ô `slot`; loại đó đang ở ô khác thì rời ô cũ. */
export function slotDeal(slot: number, id: PillId | null): Deal {
  return {
    check: (save) => slot >= 0 && slot < save.carried.length && (id === null || PILLS[id].use !== undefined),
    apply: (draft) => {
      draft.carried = draft.carried.map((each, at) => (at === slot ? id : each === id ? null : each));
    },
  };
}

/** Luyện một viên. `roll` trong [0, 1). Thất bại chỉ mất Linh Thạch. Đan mang vào trận tự vào ô trống. */
export function brewDeal(id: PillId, roll: number): { deal: Deal; isSuccess: boolean } {
  const isSuccess = roll < ALCHEMY.successRate;
  return {
    isSuccess,
    deal: {
      cost: { stones: PILLS[id].fee },
      check: (save) => save.recipes.includes(id) && hasMaterials(save, id),
      apply: (draft) => {
        if (!isSuccess) return;
        for (const material of MATERIAL_IDS) draft.materials[material] -= PILLS[id].materials[material] ?? 0;
        draft.elixirs[id]++;
        if (PILLS[id].use && !draft.carried.includes(id)) draft.carried = fillSlot(draft.carried, id);
      },
    },
  };
}

/** Bật hoặc tắt "mang vào trận" của một loại đan; đủ ba loại thì không thêm được. */
export function carryDeal(id: PillId): Deal {
  return {
    check: (save) => PILLS[id].use !== undefined && (save.carried.includes(id) || save.carried.includes(null)),
    apply: (draft) => {
      draft.carried = draft.carried.includes(id) ? draft.carried.map((each) => (each === id ? null : each)) : fillSlot(draft.carried, id);
    },
  };
}

/** Uống một viên trong trận. */
export const useElixirDeal = (id: PillId): Deal => ({
  check: (save) => save.elixirs[id] > 0,
  apply: (draft) => { draft.elixirs[id]--; },
});

export function recipeDeal(id: PillId): Deal {
  const { price } = PILLS[id];
  if (price === null) return { check: () => false };
  return {
    cost: { stones: price },
    check: (save) => save.foundation !== null && !save.recipes.includes(id),
    apply: (draft) => { draft.recipes = [...draft.recipes, id]; },
  };
}

/** Bán `count` gốc linh dược luyện đan. */
export const sellMaterialDeal = (id: MaterialId, count: number): Deal => ({
  gain: { stones: ALCHEMY.sell.material * count },
  check: (save) => count > 0 && save.materials[id] >= count,
  apply: (draft) => { draft.materials[id] -= count; },
});

/** Bán một gốc linh dược Hậu sơn. */
export const sellHerbDeal = (grade: HerbGrade): Deal => ({ cost: { herbs: { [grade]: 1 } }, gain: { stones: ALCHEMY.sell.herb[grade] } });

/** Đồ rơi của một ván, cộng dồn rồi cất một lần lúc chốt. */
export interface AlchemyLoot {
  materials: Materials;
  recipes: PillId[];
}

export const noAlchemyLoot = (): AlchemyLoot => ({ materials: noMaterials(), recipes: [] });

/** Bốc cho một con vừa hạ, ghi thẳng vào `loot`; `owned` là đan phương đã học. `share` là phần còn lại khi bị giảm đồ rơi. */
export function rollAlchemy(loot: AlchemyLoot, kind: keyof typeof ALCHEMY.drop, material: MaterialId | undefined, owned: readonly PillId[], share: number, random: () => number): void {
  // Ải không có linh dược là ải của `earlyRecipe`: tỉ lệ riêng và chỉ vài loại đan phương.
  if (material && random() < ALCHEMY.drop[kind].material * share) loot.materials[material]++;
  const chance = material ? ALCHEMY.drop[kind].recipe : ALCHEMY.earlyRecipe.drop[kind];
  if (random() >= chance * share) return;
  const pool: readonly PillId[] = material ? PILL_IDS : ALCHEMY.earlyRecipe.recipes;
  const missing = pool.filter((id) => !owned.includes(id) && !loot.recipes.includes(id));
  if (missing.length > 0) loot.recipes.push(missing[Math.floor(random() * missing.length)]);
}

export function alchemyLootDeal({ materials, recipes }: AlchemyLoot): Deal {
  return {
    apply: (draft) => {
      for (const id of MATERIAL_IDS) draft.materials[id] += materials[id];
      draft.recipes = [...new Set([...draft.recipes, ...recipes])];
    },
  };
}
