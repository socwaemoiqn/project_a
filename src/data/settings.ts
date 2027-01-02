/**
 * @file Cài đặt của người chơi: kiểu, giá trị mặc định, các mức cảnh báo chiêu của boss, khoảng của các thanh trượt, bề ngang của HUD, và số ô lưu.
 * `SaveStore` lưu và kiểm tra, `SettingsDialog` cho chỉnh, `useSettings` đọc.
 */
import type { GearFilterId, GearSort } from './gear';
import type { GraphicsId } from './graphics';
import { DEFAULT_LANG, type Lang } from './locale';
import type { VillageTime } from './story';

/**
 * Vùng đỏ trên sàn trước đòn của boss: đủ viền và phần tô, chỉ viền mảnh sáng lên trước lúc nổ, hoặc không hiện.
 * Thứ tự là số mà shader của `Telegraph` đọc, nên không đổi.
 */
export const BOSS_WARNING_IDS = ['full', 'minimal', 'off'] as const;
export type BossWarningId = (typeof BOSS_WARNING_IDS)[number];

/** Cài đặt của người chơi. Lưu riêng với tiến độ và dùng chung cho mọi ô lưu. */
export interface Settings {
  lang: Lang;
  /** Lọc và sắp danh sách trang bị; chỉnh ngay trên danh sách, không nằm ở màn hình Cài đặt. */
  gearFilter: GearFilterId;
  gearSort: GearSort;
  isMuted: boolean;
  /** Âm lượng tổng, 0..1. */
  volume: number;
  /** Âm lượng nhạc, hiệu ứng và giọng nói, 0..1. Nhân với âm lượng tổng. */
  music: number;
  sfx: number;
  voice: number;
  /** Hệ số rung màn hình khi va chạm, 0..1. 0 là tắt. */
  shake: number;
  /** Thỉnh thoảng hiện mẹo chơi trong trận. */
  isTipsEnabled: boolean;
  /** Hiện khung mô tả khi rê chuột vào ô kỹ năng, và thẻ giới thiệu khi một chiêu vừa mở. */
  isInfoEnabled: boolean;
  /** Hào quang của cây Thể Tu (Vương Thể, Thần Thể). */
  hasBodyAura: boolean;
  /** Cỡ của HUD trong trận trên máy có chuột, 1 là cỡ gốc. Màn hình hẹp thì bị giới hạn bởi `HUD_WIDTH`. */
  hudScale: number;
  /** Mức đồ hoạ. Chưa chọn thì máy cảm ứng dùng mức nhẹ, xem `SaveStore`. */
  graphics: GraphicsId;
  /** Thôn là ngày, là đêm, hay theo cốt truyện. */
  villageTime: VillageTime;
  /** Cảnh báo đòn của boss. Quái thường, tinh anh, Thiên Phạt và vòng vàng báo nhịp đỡ không đổi theo. */
  bossWarning: BossWarningId;
}

export type SettingSlider = 'volume' | 'music' | 'sfx' | 'voice' | 'shake' | 'hudScale';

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
  voice: { min: 0, max: 1, step: 0.05, default: 1 },
  shake: { min: 0, max: 1, step: 0.05, default: 1 },
  hudScale: { min: 0.7, max: 1.3, step: 0.05, default: 1 },
};

/** Dùng khi chưa lưu gì, hoặc khi giá trị đã lưu bị hỏng. */
export const DEFAULT_SETTINGS: Readonly<Settings> = {
  lang: DEFAULT_LANG,
  isMuted: false,
  volume: SETTING_RANGES.volume.default,
  music: SETTING_RANGES.music.default,
  sfx: SETTING_RANGES.sfx.default,
  voice: SETTING_RANGES.voice.default,
  shake: SETTING_RANGES.shake.default,
  isTipsEnabled: true,
  isInfoEnabled: false,
  hasBodyAura: true,
  hudScale: SETTING_RANGES.hudScale.default,
  graphics: 'high',
  villageTime: 'night',
  bossWarning: 'full',
  gearFilter: 'all',
  gearSort: 'grade',
};

/** Bề ngang của `BattleBar` ở cỡ gốc, cộng chút lề (px). HUD không phóng to quá mức làm thanh này tràn màn hình. */
export const HUD_WIDTH = 940;

/** Số ô lưu. Giảm đi thì các ô thừa bị ẩn chứ không bị xoá. */
export const SAVE_SLOTS = 3;

/**
 * Tạm khoá bảng ô lưu và bắt đăng nhập mới chơi được (người dùng yêu cầu ngày 2027-01-02). Đặt false là mở lại.
 * Chỉ có tác dụng ở bản build có tài khoản; chạy không có khoá Supabase thì vẫn chơi khách với đủ bảng ô lưu.
 */
export const IS_ACCOUNT_REQUIRED = true;
