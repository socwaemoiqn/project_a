/**
 * @file Các mốc người chơi đạt được (`MILESTONES`), kỹ năng nào (`SKILL_UNLOCKS`), màn nào (`STAGE_UNLOCKS`) và ô kỹ năng thường nào (`SKILL_SLOT_UNLOCKS`) mở ở mốc nào. Đạt một thử thách (challenges.ts) cũng là một mốc. Số kỹ năng tối thiểu để vào ải ở `MIN_ENTRY_SKILLS`.
 * `RunFlow` ghi nhận mốc, `SaveStore` lưu mốc vào ô lưu, `SkillCollection` suy ra kho kỹ năng và các màn đã mở, `LoadoutDialog` và `MenuScreens` hiện cách mở.
 */
import { CHALLENGE_IDS } from './challenges';
import { CHAMPION_IDS } from './champions';
import type { SkillId, SlottedSpecialId } from './skills';
import { STAGE_IDS, type StageId } from './stages';

/**
 * Mọi mốc, chia theo loại. `stage` là thắng màn đó, `champion` là hạ tinh anh đó lần đầu, kể cả khi sau đó thua ván, `challenge` là đạt một thử thách.
 * Màn và tinh anh mới tự có mốc. Loại mới (qua chương, đột phá...) thì thêm một dòng ở đây, gọi `RunFlow.reach` lúc đạt, rồi
 * thêm câu chữ ở những chỗ TypeScript báo thiếu.
 */
export const MILESTONES = { stage: STAGE_IDS, champion: CHAMPION_IDS, challenge: CHALLENGE_IDS } as const;
export type MilestoneKind = keyof typeof MILESTONES;
/** Dạng `loại:mã`, ví dụ `champion:lang_vuong`. Được ghi vào bản lưu, nên đổi mã màn hoặc tinh anh thì phải nâng cấp bản lưu. */
export type MilestoneId = { [K in MilestoneKind]: `${K}:${(typeof MILESTONES)[K][number]}` }[MilestoneKind];

export const MILESTONE_IDS = Object.entries(MILESTONES).flatMap(([kind, ids]) => ids.map((id) => `${kind}:${id}`)) as MilestoneId[];

/**
 * Số ô kỹ năng thường lúc mới chơi: vừa là số kỹ năng mang vào màn, vừa là số học được trong một ván. Ít hơn số kỹ năng trong
 * `SKILLS`, để mỗi ván một khác.
 */
export const BASE_SKILL_SLOTS = 4;
/** Vào ải phải mang ít nhất chừng này kỹ năng thường (không tính chiêu E, R). Đã mở ít hơn thì chỉ cần mang hết số đã mở. */
export const MIN_ENTRY_SKILLS = 4;
/** Mỗi mốc đạt được mở thêm một ô: hạ Thạch Ma Vương, rồi hạ Thanh Mộc Giao Long. */
export const SKILL_SLOT_UNLOCKS: readonly MilestoneId[] = ['champion:thach_vuong', 'stage:co_dam'];
/** Đủ mọi ô. Ải Luyện tập và Phòng thử dùng số này. */
export const MAX_SKILL_SLOTS = BASE_SKILL_SLOTS + SKILL_SLOT_UNLOCKS.length;

/** Mọi thứ nằm trong kho kỹ năng: kỹ năng thường, và chiêu cho phím E, R. */
export type CollectibleId = SkillId | SlottedSpecialId;

/** Đang cất đi: không ải thật nào dùng được và kho không hiện, chỉ còn ở ải Luyện tập và Phòng thử. */
export const HIDDEN = 'hidden';

/**
 * Đạt mốc nào thì mở kỹ năng nào. Null là có sẵn từ đầu, `HIDDEN` là đang cất đi; muốn mở lại thì chỉ cần thay bằng một mốc. Bản lưu chỉ nhớ mốc, nên gắn kỹ năng mới vào một mốc cũ thì ai đã
 * đạt mốc đó có luôn. Ít nhất một kỹ năng thường, và hai chiêu trong `DEFAULT_LOADOUT` phải để null.
 */
export const SKILL_UNLOCKS: Readonly<Record<CollectibleId, MilestoneId | typeof HIDDEN | null>> = {
  ngu_kiem: null,
  kiem_tran: null,
  thanh_lien: null,
  // Người dùng chốt ngày 2026-12-29: phần thưởng của Thanh Mộc Giao Long, bản lưu chưa hạ rồng thì chưa có.
  thien_loi: 'stage:co_dam',
  phong_luan: null,
  tich_diet_chi: 'champion:chu_vuong',
  dia_liet: 'champion:thach_vuong',
  hoa_cau: 'stage:duong_nui',
  pha_diet_cam: 'stage:ngoai_mon',
  luyen_hon: 'champion:hon_vuong',
  sword: null,
  fireSnake: null,
  iceSpikes: 'stage:rung_thon',
  vines: 'stage:khao_hach',
  mountainSeal: 'champion:thach_vuong',
  soulSeal: 'stage:stage_1',
  dragon: 'stage:co_dam',
  // Người dùng chốt ngày 2026-12-29: phần thưởng của thử thách thắng Cửu U Yêu Vương bậc Hiểm.
  bagua: 'challenge:cuu_u_perilous',
  // Người dùng chốt ngày 2026-12-29: tạm khoá Định Thân Thuật.
  freeze: HIDDEN,
  rain: 'stage:khe_linh_mach',
};

export function isHidden(id: CollectibleId): boolean {
  return SKILL_UNLOCKS[id] === HIDDEN;
}

/** Mốc cũ vẫn mở những thứ này, để ô lưu đã thắng Luyện tập trước 0.87.0 không mất chiêu. Luyện tập giờ không cho mốc nữa. */
export const LEGACY_UNLOCKS: Readonly<Partial<Record<CollectibleId, MilestoneId>>> = { dragon: 'stage:trial' };

/** Đạt mốc nào thì vào được màn nào, null là mở sẵn. Màn đã từng thắng thì luôn mở, để bản lưu từ trước khi có map mới không bị khoá lại. */
export const STAGE_UNLOCKS: Readonly<Record<StageId, MilestoneId | null>> = {
  rung_thon: null,
  duong_nui: 'stage:rung_thon',
  khao_hach: 'stage:duong_nui',
  ngoai_mon: 'stage:khao_hach',
  loi_hau_son: 'stage:ngoai_mon',
  stage_1: 'stage:loi_hau_son',
  khe_linh_mach: 'stage:stage_1',
  co_dam: 'stage:khe_linh_mach',
  ha_son: 'stage:co_dam',
  no_cu: 'stage:ha_son',
  dam_suong: 'stage:no_cu',
  dang_le: 'stage:dam_suong',
  truy_sat: 'stage:dang_le',
  quyet_minh: 'stage:truy_sat',
  thon_chay: 'stage:quyet_minh',
  huyet_cuu: 'stage:thon_chay',
  trial: null,
};
