/**
 * @file Vòng sáng dưới chân: bảng các kiểu vòng (`FOOT_RING_STYLES`) và nhân vật, boss, người trong thôn nào dùng vòng nào.
 * Hình của từng kiểu vẽ ở src/engine/entities/FootRing.ts. Ai hiện vòng: `ModularCharacterRig` (người chơi), `EnemyRenderer` (boss),
 * `VillageScene` (người trong thôn). Thêm mã nhân vật, boss hay NPC mới mà quên khai báo vòng thì TypeScript báo lỗi ở đây.
 */
import type { PresetId } from './characterConfig';
import type { BossId } from './enemies';
import type { GearSetId } from './gear';
import type { MarketPersonId } from './market';
import type { MarketNpcId, NpcId } from './story';

/** Mã của kiểu vòng. Kiểu mới: thêm mã, một mục trong `FOOT_RING_STYLES` và cách vẽ trong `PAINTERS` của FootRing.ts. */
export type FootRingStyleId = 'plain' | 'spark' | 'frost' | 'fiveElements' | 'auraFaint' | 'auraBright';

export interface FootRingStyle {
  /** Độ đậm trung bình, và phần sáng lên tối đi quanh mức đó. */
  opacity: number;
  pulse: number;
  /** Nhịp sáng tối, radian mỗi giây. */
  pulseSpeed: number;
  /** Tốc độ xoay, radian mỗi giây. 0 là đứng yên. */
  spin: number;
}

export const FOOT_RING_STYLES: Readonly<Record<FootRingStyleId, FootRingStyle>> = {
  plain: { opacity: 0.6, pulse: 0.15, pulseSpeed: 3, spin: 0 },
  spark: { opacity: 0.8, pulse: 0.2, pulseSpeed: 7, spin: 0.8 },
  frost: { opacity: 0.75, pulse: 0.12, pulseSpeed: 2, spin: 0.35 },
  fiveElements: { opacity: 0.85, pulse: 0.15, pulseSpeed: 4, spin: 1.2 },
  auraFaint: { opacity: 0.35, pulse: 0.08, pulseSpeed: 2, spin: 0 },
  auraBright: { opacity: 0.75, pulse: 0.18, pulseSpeed: 3.5, spin: 0.6 },
};

export interface FootRingSpec {
  style: FootRingStyleId;
  /** Từ tâm tới nét vòng, theo đơn vị world. Vừa ôm hai bàn chân, không to bằng vùng cảnh báo của đòn đánh. */
  radius: number;
  /** Không dùng đỏ hoặc cam đỏ, vì đó là màu vùng cảnh báo. */
  color: number;
}

/** Vòng năm màu thêm quanh người chơi lúc đủ ngũ hành. Màu nằm trong hình vẽ, nên nhân với trắng. */
export const FIVE_ELEMENTS_RING: FootRingSpec = { style: 'fiveElements', radius: 1.25, color: 0xffffff };

/** Hào quang kích hoạt bộ trang bị: mốc 2 vòng mờ, mốc 4 vòng rực. Bộ Liệt Hỏa dùng vàng hổ phách để không lẫn màu cảnh báo. */
export const GEAR_AURA_RINGS: Readonly<Record<GearSetId, { faint: FootRingSpec; bright: FootRingSpec }>> = {
  fire: { faint: { style: 'auraFaint', radius: 0.82, color: 0xffb03a }, bright: { style: 'auraBright', radius: 0.86, color: 0xffb03a } },
  water: { faint: { style: 'auraFaint', radius: 0.96, color: 0x4fb4ff }, bright: { style: 'auraBright', radius: 1, color: 0x4fb4ff } },
  phoenix: { faint: { style: 'auraFaint', radius: 0.82, color: 0xff6a9c }, bright: { style: 'auraBright', radius: 0.86, color: 0xff6a9c } },
  ocean: { faint: { style: 'auraFaint', radius: 0.96, color: 0x2fe0c0 }, bright: { style: 'auraBright', radius: 1, color: 0x2fe0c0 } },
};

/** Vòng của người chơi, mỗi skin một kiểu. */
export const PRESET_FOOT_RINGS: Readonly<Record<PresetId, FootRingSpec>> = {
  phamNhan: { style: 'plain', radius: 0.59, color: 0xffc766 },
  hacBao: { style: 'spark', radius: 0.62, color: 0xb98cff },
  bachBao: { style: 'frost', radius: 0.62, color: 0x8fd8ff },
};

/** Boss bay như Thanh Mộc Giao Long thì vòng nằm trên sàn, ngay dưới đầu. */
export const BOSS_FOOT_RINGS: Readonly<Record<BossId, FootRingSpec>> = {
  yeu_lang_vuong: { style: 'plain', radius: 1.5, color: 0x8fc7ff },
  trieu_khoi: { style: 'plain', radius: 1.2, color: 0x6f8cff },
  dang_le: { style: 'plain', radius: 1.2, color: 0x9b6bff },
  thon_hon_thu: { style: 'plain', radius: 1.7, color: 0x6fe0c0 },
  dang_hoa_nguyen: { style: 'plain', radius: 1.7, color: 0xb05cff },
  cuu_u_yeu_vuong: { style: 'plain', radius: 1.4, color: 0xb06bff },
  thanh_moc_giao_long: { style: 'plain', radius: 1.25, color: 0x3fe0a0 },
  tam_ma: { style: 'plain', radius: 0.7, color: 0x9a6bff },
};

export const NPC_FOOT_RINGS: Readonly<Record<NpcId | MarketNpcId | MarketPersonId, FootRingSpec>> = {
  chuong_quay: { style: 'plain', radius: 0.55, color: 0xffd27a },
  giao_viec: { style: 'plain', radius: 0.55, color: 0x9fb4ff },
  thuyet_thu: { style: 'plain', radius: 0.55, color: 0x8fe8d8 },
  father: { style: 'plain', radius: 0.62, color: 0xffe2a8 },
  // Người qua lại ở Phường thị: vòng nhỏ và trầm, để người bấm nói chuyện được vẫn nổi hơn.
  tu_si_nam: { style: 'plain', radius: 0.48, color: 0x8fb8e0 },
  tu_si_nu: { style: 'plain', radius: 0.48, color: 0xc4a8e8 },
  phu_khuan: { style: 'plain', radius: 0.48, color: 0xc8a878 },
  tre_con: { style: 'plain', radius: 0.38, color: 0xc8a878 },
  ba_ban_tra: { style: 'plain', radius: 0.48, color: 0xc8a878 },
  ong_ban_banh: { style: 'plain', radius: 0.48, color: 0xc8a878 },
  situ_nan: { style: 'plain', radius: 0.5, color: 0x8fe8d8 },
};
