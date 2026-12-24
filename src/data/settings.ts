/**
 * @file Cài đặt của người chơi: kiểu, giá trị mặc định, khoảng của các thanh trượt, và số ô lưu.
 * `SaveStore` lưu và kiểm tra, `SettingsDialog` cho chỉnh, `useSettings` đọc.
 */
import { DEFAULT_LANG, type Lang } from './locale';

/** Cài đặt của người chơi. Lưu riêng với tiến độ và dùng chung cho mọi ô lưu. */
export interface Settings {
  lang: Lang;
  isMuted: boolean;
  /** Âm lượng tổng, 0..1. */
  volume: number;
  /** Âm lượng nhạc và hiệu ứng, 0..1. Nhân với âm lượng tổng. */
  music: number;
  sfx: number;
  /** Hệ số rung màn hình khi va chạm, 0..1. 0 là tắt. */
  shake: number;
}

export type SettingSlider = 'volume' | 'music' | 'sfx' | 'shake';

export interface SettingRange {
  min: number;
  max: number;
  step: number;
  default: number;
}

/** Giá trị mặc định và khoảng cho phép của các thanh trượt trong màn hình cài đặt. */
export const SETTING_RANGES: Readonly<Record<SettingSlider, SettingRange>> = {
  volume: { min: 0, max: 1, step: 0.05, default: 1 },
  music: { min: 0, max: 1, step: 0.05, default: 1 },
  sfx: { min: 0, max: 1, step: 0.05, default: 1 },
  shake: { min: 0, max: 1, step: 0.05, default: 1 },
};

/** Dùng khi chưa lưu gì, hoặc khi giá trị đã lưu bị hỏng. */
export const DEFAULT_SETTINGS: Readonly<Settings> = {
  lang: DEFAULT_LANG,
  isMuted: false,
  volume: SETTING_RANGES.volume.default,
  music: SETTING_RANGES.music.default,
  sfx: SETTING_RANGES.sfx.default,
  shake: SETTING_RANGES.shake.default,
};

/** Số ô lưu. Giảm đi thì các ô thừa bị ẩn chứ không bị xoá. */
export const SAVE_SLOTS = 3;
