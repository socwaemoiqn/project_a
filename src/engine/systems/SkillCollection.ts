/**
 * @file Luật của kho kỹ năng: từ các mốc đã đạt suy ra kỹ năng đã mở, và chỉnh bộ mang vào ván cho hợp lệ.
 * Chỉ có hàm thuần. `RunFlow` gọi mỗi khi đổi ô lưu, đổi nhân vật, đổi bộ hoặc vào ván; dữ liệu ở unlocks.ts và skills.ts.
 */
import type { PresetId } from '../../data/characterConfig';
import { DEFAULT_LOADOUT, SKILL_BAG_SIZE, SKILL_IDS, STARTING_SKILL, type SkillId, type SpecialLoadout } from '../../data/skills';
import { SKILL_UNLOCKS, type CollectibleId, type MilestoneId } from '../../data/unlocks';

export const listUnlocked = (milestones: readonly MilestoneId[]): CollectibleId[] =>
  (Object.keys(SKILL_UNLOCKS) as CollectibleId[]).filter((id) => {
    const milestone = SKILL_UNLOCKS[id];
    return milestone === null || milestones.includes(milestone);
  });

/**
 * Bộ kỹ năng thường mang vào ván. Kỹ năng khởi đầu của nhân vật luôn đứng đầu, phần còn khoá, trùng hoặc thừa thì bỏ.
 * @param chosen null là người chơi chưa tự chọn: lấy lần lượt các kỹ năng đã mở cho tới khi đầy
 */
export function fitSkills(chosen: readonly SkillId[] | null, preset: PresetId, unlocked: readonly CollectibleId[]): SkillId[] {
  const wanted = (chosen ?? SKILL_IDS).filter((id) => unlocked.includes(id));
  return [...new Set([STARTING_SKILL[preset], ...wanted])].slice(0, SKILL_BAG_SIZE);
}

/** Có chiêu còn khoá hoặc trùng nhau thì về bộ mặc định. */
export const fitLoadout = (loadout: SpecialLoadout, unlocked: readonly CollectibleId[]): SpecialLoadout =>
  loadout[0] !== loadout[1] && loadout.every((id) => unlocked.includes(id)) ? loadout : DEFAULT_LOADOUT;
