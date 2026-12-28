/**
 * @file Chiêu Q riêng của từng skin: skin nào dùng kiểu nào, tên chiêu, và số liệu của Hồn Phiên (Hắc Bào) và Huyền Băng Kiếm (Bạch Bào),
 * gồm cả bản đủ ngũ hành. Tổng sát thương, bán kính, hồi chiêu và màu của chiêu Q vẫn ở `weapon.slam` trong characterConfig.ts.
 * `PlayerActions` chọn chiêu, `SkinSkillSystem` chạy hai chiêu mới, UI đọc tên qua `qTitle`.
 */
import type { PresetId } from './characterConfig';

/** `fist` là Bất Khuất Quyền (nện đất), `banner` là cắm phiên, `frostSword` là quạt kiếm băng. */
export type QKind = 'fist' | 'banner' | 'frostSword';

export const SKIN_Q: Readonly<Record<PresetId, QKind>> = { phamNhan: 'fist', hacBao: 'banner', bachBao: 'frostSword' };

/** Khoá trong `Strings` của tên chiêu Q: [bản thường, bản đủ ngũ hành]. */
const TITLES = {
  fist: ['slam', 'nguHanhQuyen'],
  banner: ['honPhien', 'nguHanhPhien'],
  frostSword: ['huyenBangKiem', 'nguHanhKiem'],
} as const;

export type QTitle = (typeof TITLES)[QKind][number];

export const qTitle = (preset: PresetId, isFive: boolean): QTitle => TITLES[SKIN_Q[preset]][isFive ? 1 : 0];

/** Hồn Phiên: phiên cắm tại chỗ nhắm, cứ một nhịp lại đánh mọi con quanh phiên, lôi và hoả luân phiên. Tổng sát thương chia đều cho các nhịp. */
export const SOUL_BANNER = {
  /** Cắm xa nhất chừng này so với nhân vật. */
  range: 5,
  pulses: 6,
  /** Giây giữa hai nhịp, nên phiên đứng khoảng 3 giây. */
  interval: 0.5,
  knockback: 2,
  lightning: 0x9db4ff,
  fire: 0xff8a3a,
} as const;

/** Ngũ Hành Phiên: năm phiên năm hệ vây quanh chỗ nhắm rồi nổ lần lượt. Đứng giữa vòng thì trúng cả năm. */
export const FIVE_BANNERS = {
  /** Phiên cách tâm chừng này. */
  distance: 2.2,
  radius: 2.6,
  /** Sát thương mỗi phiên, lúc đầy máu. */
  damage: 8,
  /** Giây từ lúc cắm tới phiên đầu nổ, rồi giữa hai lần nổ. */
  delay: 0.7,
  gap: 0.28,
  knockback: 5,
} as const;

/** Huyền Băng Kiếm: các đợt kiếm băng bay ra hình quạt, hệ Thủy nên làm chậm. Mỗi đợt trúng mỗi con một lần; tổng sát thương chia đều cho các đợt. */
export const FROST_SWORD = {
  waves: 3,
  /** Giây giữa hai đợt. */
  gap: 0.18,
  range: 6,
  /** Nửa góc của hình quạt, radian. */
  halfArc: 0.65,
  speed: 14,
  /** Số kiếm vẽ trong một đợt. */
  swords: 5,
  knockback: 3,
  color: 0x8fdcff,
} as const;

/** Ngũ Hành Kiếm: năm đợt kiếm, mỗi đợt một hệ. */
export const FIVE_SWORD = {
  /** Sát thương mỗi đợt, lúc đầy máu. */
  damage: 7,
  gap: 0.16,
  range: 6.5,
  halfArc: 0.85,
  swords: 7,
} as const;
