/**
 * @file Luật của kho kỹ năng và thứ tự mở màn: từ các mốc đã đạt suy ra kỹ năng, màn đã mở và số ô kỹ năng thường, số kỹ năng tối thiểu để vào ải, và chỉnh bộ mang vào ván cho hợp lệ.
 * Chỉ có hàm thuần. `RunFlow` gọi mỗi khi đổi ô lưu, đổi nhân vật, đổi bộ hoặc vào ván; dữ liệu ở unlocks.ts và skills.ts.
 */
import { DEFAULT_LOADOUT, SKILL_IDS, type SkillId, type SpecialLoadout } from '../../data/skills';
import { STAGES, STAGE_IDS, type StageId } from '../../data/stages';
import { BASE_SKILL_SLOTS, HIDDEN, isHidden, LEGACY_UNLOCKS, MIN_ENTRY_SKILLS, SKILL_SLOT_UNLOCKS, SKILL_UNLOCKS, STAGE_UNLOCKS, type CollectibleId, type MilestoneId } from '../../data/unlocks';

/** Mọi thứ trong kho, dùng ở ải Luyện tập. */
export const ALL_COLLECTIBLES = Object.keys(SKILL_UNLOCKS) as readonly CollectibleId[];

/** @param granted kỹ năng đã mở từ bản lưu cũ, giữ nguyên dù mốc mở đã đổi. Kỹ năng đang cất đi thì vẫn không mở. */
export const listUnlocked = (milestones: readonly MilestoneId[], granted: readonly CollectibleId[] = []): CollectibleId[] =>
  ALL_COLLECTIBLES.filter((id) => {
    const milestone = SKILL_UNLOCKS[id];
    const legacy = LEGACY_UNLOCKS[id];
    if (milestone === HIDDEN) return false;
    return milestone === null || granted.includes(id) || milestones.includes(milestone) || (legacy !== undefined && milestones.includes(legacy));
  });

/** Số ô kỹ năng thường đã mở: số mang vào màn và cũng là số học được trong ván. */
export const countSkillSlots = (milestones: readonly MilestoneId[]): number =>
  BASE_SKILL_SLOTS + SKILL_SLOT_UNLOCKS.filter((milestone) => milestones.includes(milestone)).length;

/** Số kỹ năng thường phải mang mới vào được ải: `MIN_ENTRY_SKILLS`, hoặc mọi kỹ năng đã mở nếu ít hơn. */
export const countNeededSkills = (unlocked: readonly CollectibleId[]): number =>
  Math.min(MIN_ENTRY_SKILLS, SKILL_IDS.filter((id) => unlocked.includes(id)).length);

/**
 * Các màn vào được, theo thứ tự trong `STAGES`.
 * @param granted màn đã mở từ bản lưu cũ, giữ nguyên dù thứ tự mở đã đổi
 * @param isFoundation đã Trúc Cơ chưa; chưa thì mọi ải Chương 2 đều khoá, kể cả ải đã từng thắng
 */
export const listOpenStages = (milestones: readonly MilestoneId[], granted: readonly StageId[], isFoundation: boolean): StageId[] =>
  STAGE_IDS.filter((id) => {
    if (STAGES[id].region === 'chapter_2' && !isFoundation) return false;
    const milestone = STAGE_UNLOCKS[id];
    return milestone === null || milestones.includes(milestone) || milestones.includes(`stage:${id}`) || granted.includes(id);
  });

/**
 * Bộ kỹ năng thường mang vào ván, tức là những kỹ năng mà thẻ lên cấp có thể ra. Phần còn khoá, trùng hoặc thừa thì bỏ.
 * Bộ không bao giờ rỗng: bỏ hết thì còn kỹ năng đầu tiên đã mở.
 * @param chosen null là người chơi chưa tự chọn: lấy lần lượt các kỹ năng đã mở cho tới khi đầy
 * @param size bộ có tối đa mấy kỹ năng
 */
export function fitSkills(chosen: readonly SkillId[] | null, unlocked: readonly CollectibleId[], size: number): SkillId[] {
  const open = SKILL_IDS.filter((id) => unlocked.includes(id));
  const wanted = [...new Set(chosen ?? open)].filter((id) => open.includes(id));
  return (wanted.length > 0 ? wanted : open.slice(0, 1)).slice(0, size);
}

/**
 * Ô nào có chiêu còn khoá hoặc trùng thì về chiêu mặc định của ô đó, ô kia giữ nguyên. Ô mang chiêu đang bị cất đi (`HIDDEN`) thì ở
 * phím nào cũng lấy chiêu mặc định của phím R trước. Bộ hợp lệ thì trả về đúng object đã đưa vào.
 */
export function fitLoadout(loadout: SpecialLoadout, unlocked: readonly CollectibleId[]): SpecialLoadout {
  const [first, second] = loadout;
  const isFirstKept = unlocked.includes(first);
  const isSecondKept = unlocked.includes(second) && second !== first;
  if (isFirstKept && isSecondKept) return loadout;
  const [e, r] = DEFAULT_LOADOUT;
  // Chiêu mặc định của ô này đang nằm ở ô kia thì lấy chiêu mặc định còn lại.
  if (isFirstKept) return [first, first === r ? e : r];
  if (isSecondKept) {
    const [wanted, spare] = isHidden(first) ? [r, e] : [e, r];
    return [second === wanted ? spare : wanted, second];
  }
  return DEFAULT_LOADOUT;
}
