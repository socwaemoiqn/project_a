/**
 * @file Luật Mảnh công pháp: trao mảnh sau ván và tiến hóa chiêu. Chỉ có hàm thuần; `RunFlow` đưa vào `SaveStore.transact`, số liệu ở src/data/manuals.ts.
 */
import { MANUAL_ELEMENTS, MANUAL_SPELLS, MANUALS, type ManualElement, type ManualFragments, type ManualSpellId } from '../../data/manuals';
import type { Deal } from '../core/deal';
import type { SaveData } from '../core/SaveStore';

export const elementOfManual = (spell: ManualSpellId): ManualElement => MANUAL_ELEMENTS.find((element) => MANUAL_SPELLS[element] === spell)!;

/** Cất số mảnh nhặt được. */
export const manualLootDeal = (loot: ManualFragments): Deal => ({
  apply: (draft) => {
    for (const element of MANUAL_ELEMENTS) draft.manuals[element] += loot[element];
  },
});

/** Vì sao chưa tiến hóa được. Null là được. */
export type EvolveBlock = 'soon' | 'done' | 'foundation' | 'fragments';

export function evolveBlock(save: Readonly<SaveData>, spell: ManualSpellId): EvolveBlock | null {
  if (!MANUALS.ready.includes(spell)) return 'soon';
  const tier = save.evolved[spell];
  if (tier >= MANUALS.costs.length) return 'done';
  if (!save.foundation) return 'foundation';
  return save.manuals[elementOfManual(spell)] < MANUALS.costs[tier] ? 'fragments' : null;
}

/** Trả mảnh, chiêu lên một bậc và giữ vĩnh viễn. `tier` là bậc lúc tạo giao dịch. */
export const evolveDeal = (spell: ManualSpellId, tier: number): Deal => ({
  check: (save) => save.evolved[spell] === tier && evolveBlock(save, spell) === null,
  apply: (draft) => {
    draft.manuals[elementOfManual(spell)] -= MANUALS.costs[tier];
    draft.evolved[spell] = tier + 1;
  },
});
