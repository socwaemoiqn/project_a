/**
 * @file Các mốc người chơi đạt được (`MILESTONES`) và kỹ năng nào mở ở mốc nào (`SKILL_UNLOCKS`).
 * `RunFlow` ghi nhận mốc, `SaveStore` lưu mốc vào ô lưu, `SkillCollection` suy ra kho kỹ năng, `LoadoutDialog` hiện cách mở.
 */
import { CHAMPION_IDS } from './champions';
import type { SkillId, SlottedSpecialId } from './skills';
import { STAGE_IDS } from './stages';

/**
 * Mọi mốc, chia theo loại. `stage` là thắng màn đó, `champion` là hạ tinh anh đó lần đầu, kể cả khi sau đó thua ván.
 * Màn và tinh anh mới tự có mốc. Loại mới (qua chương, đột phá...) thì thêm một dòng ở đây, gọi `RunFlow.reach` lúc đạt, rồi
 * thêm câu chữ ở những chỗ TypeScript báo thiếu.
 */
export const MILESTONES = { stage: STAGE_IDS, champion: CHAMPION_IDS } as const;
export type MilestoneKind = keyof typeof MILESTONES;
/** Dạng `loại:mã`, ví dụ `champion:lang_vuong`. Được ghi vào bản lưu, nên đổi mã màn hoặc tinh anh thì phải nâng cấp bản lưu. */
export type MilestoneId = { [K in MilestoneKind]: `${K}:${(typeof MILESTONES)[K][number]}` }[MilestoneKind];

export const MILESTONE_IDS = Object.entries(MILESTONES).flatMap(([kind, ids]) => ids.map((id) => `${kind}:${id}`)) as MilestoneId[];

/** Mọi thứ nằm trong kho kỹ năng: kỹ năng thường, và chiêu cho phím E, R. */
export type CollectibleId = SkillId | SlottedSpecialId;

/**
 * Đạt mốc nào thì mở kỹ năng nào. Null là có sẵn từ đầu. Bản lưu chỉ nhớ mốc, nên gắn kỹ năng mới vào một mốc cũ thì ai đã
 * đạt mốc đó có luôn. Kỹ năng khởi đầu của nhân vật và hai chiêu trong `DEFAULT_LOADOUT` phải để null.
 */
export const SKILL_UNLOCKS: Readonly<Record<CollectibleId, MilestoneId | null>> = {
  ngu_kiem: null,
  kiem_tran: null,
  thanh_lien: null,
  thien_loi: null,
  phong_luan: null,
  tich_diet_chi: 'stage:trial',
  dia_liet: 'champion:thach_vuong',
  hoa_cau: 'champion:lang_vuong',
  pha_diet_cam: 'stage:stage_1',
  luyen_hon: 'champion:hon_vuong',
  dragon: null,
  bagua: null,
  freeze: 'stage:trial',
  rain: 'stage:stage_1',
};
