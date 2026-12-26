/**
 * @file Luật của kho kỹ năng và thứ tự mở màn: từ các mốc đã đạt suy ra kỹ năng và màn đã mở, và chỉnh bộ mang vào ván cho hợp lệ.
 * Chỉ có hàm thuần. `RunFlow` gọi mỗi khi đổi ô lưu, đổi nhân vật, đổi bộ hoặc vào ván; dữ liệu ở unlocks.ts và skills.ts.
 */
import { DEFAULT_LOADOUT, SKILL_BAG_SIZE, SKILL_IDS, type SkillId, type SpecialLoadout } from '../../data/skills';
import { STAGE_IDS, type StageId } from '../../data/stages';
import { SKILL_UNLOCKS, STAGE_UNLOCKS, type CollectibleId, type MilestoneId } from '../../data/unlocks';

export const listUnlocked = (milestones: readonly MilestoneId[]): CollectibleId[] =>
  (Object.keys(SKILL_UNLOCKS) as CollectibleId[]).filter((id) => {
    const milestone = SKILL_UNLOCKS[id];
    return milestone === null || milestones.includes(milestone);
  });

/** Các màn vào được, theo thứ tự trong `STAGES`. */
export const listOpenStages = (milestones: readonly MilestoneId[]): StageId[] =>
  STAGE_IDS.filter((id) => {
    const milestone = STAGE_UNLOCKS[id];
    return milestone === null || milestones.includes(milestone) || milestones.includes(`stage:${id}`);
  });

/**
 * Bộ kỹ năng thường mang vào ván, tức là những kỹ năng mà thẻ lên cấp có thể ra. Phần còn khoá, trùng hoặc thừa thì bỏ.
 * Bộ không bao giờ rỗng: bỏ hết thì còn kỹ năng đầu tiên đã mở.
 * @param chosen null là người chơi chưa tự chọn: lấy lần lượt các kỹ năng đã mở cho tới khi đầy
 */
export function fitSkills(chosen: readonly SkillId[] | null, unlocked: readonly CollectibleId[]): SkillId[] {
  const open = SKILL_IDS.filter((id) => unlocked.includes(id));
  const wanted = [...new Set(chosen ?? open)].filter((id) => open.includes(id));
  return (wanted.length > 0 ? wanted : open.slice(0, 1)).slice(0, SKILL_BAG_SIZE);
}

/** Ô nào có chiêu còn khoá hoặc trùng thì về chiêu mặc định của ô đó, ô kia giữ nguyên. Bộ hợp lệ thì trả về đúng object đã đưa vào. */
export function fitLoadout(loadout: SpecialLoadout, unlocked: readonly CollectibleId[]): SpecialLoadout {
  const [first, second] = loadout;
  const isFirstKept = unlocked.includes(first);
  const isSecondKept = unlocked.includes(second) && second !== first;
  if (isFirstKept && isSecondKept) return loadout;
  const [e, r] = DEFAULT_LOADOUT;
  // Chiêu mặc định của ô này đang nằm ở ô kia thì lấy chiêu mặc định còn lại.
  if (isFirstKept) return [first, first === r ? e : r];
  if (isSecondKept) return [second === e ? r : e, second];
  return DEFAULT_LOADOUT;
}
