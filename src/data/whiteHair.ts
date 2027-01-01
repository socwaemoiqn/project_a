/**
 * @file Bạch phát: thắng ải 7 (thôn cháy) thì tóc Vương Lâm bạc trắng. Chỉ đổi hình và đòn đánh thường (niệm ấn, điểm chỉ, chưởng thay cho kiếm) của skin Phàm Nhân, không đổi chỉ số; người chơi đổi lại tóc đen được trong bảng Nhân vật.
 * Engine (`ModularCharacterRig`) và các bảng vẽ nhân vật cùng đọc. Hình vẽ nằm ở thư mục FOLDER (bảng hình từ `npm run sprites:actions`, hình đứng lớn) và chân dung thoại ở assets/npcs/.
 */
import { CHARACTER_PRESETS, type CharacterPreset, type PresetId } from './characterConfig';
import type { MilestoneId } from './unlocks';

const FOLDER = 'assets/characters/vuong_lam_bach_phat';

export const WHITE_HAIR = {
  unlock: 'stage:thon_chay' as MilestoneId,
  preset: 'phamNhan' as PresetId,
  spriteSheet: { ...CHARACTER_PRESETS.phamNhan.spriteSheet!, image: `/${FOLDER}/spritesheet.png`, data: `/${FOLDER}/spritesheet.json` },
  figure: `${FOLDER}/figure.webp`,
  /** Chân dung trong khung thoại, thay chân dung tóc đen. */
  portrait: 'assets/npcs/vuong_lam_bach_phat-portrait.webp',
  /** Màu bạc lam của số sát thương và sóng đại ấn. */
  strikeColor: 0xd8e6ff,
} as const;

/** Ô lưu này đã mở tóc bạc và không đổi lại tóc đen. */
export const hasWhiteHair = (save: { milestones: readonly MilestoneId[]; blackHair: boolean }): boolean =>
  !save.blackHair && save.milestones.includes(WHITE_HAIR.unlock);

/** Hình của một skin khi tóc bạc hoặc không; skin khác Phàm Nhân giữ nguyên. */
export const lookOf = (preset: PresetId, isWhite: boolean): CharacterPreset =>
  isWhite && preset === WHITE_HAIR.preset
    ? { ...CHARACTER_PRESETS[preset], spriteSheet: WHITE_HAIR.spriteSheet, figure: WHITE_HAIR.figure }
    : CHARACTER_PRESETS[preset];
