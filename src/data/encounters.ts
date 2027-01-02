/**
 * @file Số liệu của sự kiện giữa trận và nhiệm vụ nhỏ (Phase 6C đợt 1 và 2): lúc ra, thời hạn, phần thưởng, giá phải trả.
 * `EncounterSystem` xếp lịch và chạy sự kiện. Tên và luật hiện cho người chơi nằm trong locale.ts.
 * Sự kiện mới: thêm mã vào `EncounterId`, một mục trong `ENCOUNTERS`, chữ trong locale.ts; kiểu mới thì viết thêm một nhánh trong `EncounterSystem`.
 */

export type EncounterId = 'treasureBeast' | 'sealedChest' | 'altar' | 'slayer' | 'unscathed';

/** Linh thú ôm bảo vật: bỏ chạy khỏi người chơi, hạ kịp thì rơi một rương. */
export interface FleeEncounter {
  kind: 'flee';
  /** Quá chừng này giây thì nó trốn mất. */
  seconds: number;
  /** Không ra trước phần này của thời gian màn, 0..1. Bỏ trống thì theo `ENCOUNTER_PLAN.from`. */
  from?: number;
  /** Máu gốc, nhân với hệ số máu của hạng `elite` trong màn. */
  hp: number;
  speed: number;
  radius: number;
  /** Người chơi ở xa hơn chừng này thì nó đi chậm lại, để không chạy mất khỏi màn hình. */
  lingerDistance: number;
}

/** Rương phong ấn: đứng trong vòng đủ `hold` giây thì mở và nhận Linh Thạch. */
export interface HoldEncounter {
  kind: 'hold';
  /** Quá chừng này giây mà chưa mở thì rương biến mất. */
  seconds: number;
  /** Như `FleeEncounter.from`. */
  from?: number;
  /** Tổng số giây phải đứng trong vòng. Ra ngoài thì ngừng đếm, không mất phần đã đếm. */
  hold: number;
  radius: number;
  /** Thưởng = số này nhân số phút của màn, bằng khoảng 10 đến 20% Linh Thạch của một ván. */
  stonesPerMinute: number;
}

/** Tế đàn: đứng trong vòng đủ `hold` giây thì đổi máu tối đa lấy sát thương tới hết trận. Rời hẳn quá `grace` giây thì đếm lại, để không ai bị đổi oan. */
export interface OfferEncounter {
  kind: 'offer';
  seconds: number;
  from?: number;
  hold: number;
  /** Bị quái hất ra ngoài chừng này giây vẫn chưa mất phần đã đứng. */
  grace: number;
  radius: number;
  /** Phần máu tối đa mất đi, 0..1. */
  hpCost: number;
  /** Phần sát thương cộng thêm, 0..1. */
  damageGain: number;
}

/** Nhiệm vụ hạ quái: đủ số con trong thời hạn thì nhận Linh Thạch. Ra từ nửa trận thì đòi `lateKills`, vì lúc đó quái đông và người chơi mạnh hơn. */
export interface SlayMission {
  kind: 'slay';
  seconds: number;
  from?: number;
  kills: number;
  lateKills: number;
  stonesPerMinute: number;
}

/** Nhiệm vụ giữ mình: hết thời hạn mà chưa mất máu vì đòn nào thì nhận Linh Thạch. Đỡ được đòn và độc ngấm không tính. */
export interface UnscathedMission {
  kind: 'unscathed';
  seconds: number;
  from?: number;
  stonesPerMinute: number;
}

export type Encounter = FleeEncounter | HoldEncounter | OfferEncounter | SlayMission | UnscathedMission;

export const ENCOUNTERS: Readonly<Record<EncounterId, Encounter>> = {
  treasureBeast: { kind: 'flee', seconds: 40, hp: 260, speed: 3.1, radius: 0.55, lingerDistance: 8 },
  sealedChest: { kind: 'hold', seconds: 90, from: 0.5, hold: 15, radius: 4.8, stonesPerMinute: 50 },
  altar: { kind: 'offer', seconds: 30, hold: 3, grace: 1, radius: 1.8, hpCost: 0.25, damageGain: 0.2 },
  slayer: { kind: 'slay', seconds: 40, kills: 20, lateKills: 35, stonesPerMinute: 30 },
  unscathed: { kind: 'unscathed', seconds: 20, stonesPerMinute: 30 },
};

export const ENCOUNTER_IDS = Object.keys(ENCOUNTERS) as EncounterId[];

/**
 * Lịch trong một ván: bốc `events` sự kiện và `missions` nhiệm vụ (`MISSION_IDS`), mỗi cái chỉ có `chance` khả năng xảy ra, mỗi lúc chỉ một cái.
 * Cái có `from` muộn hơn thì ra sau, và ra đủ sớm để hết thời hạn trước khi boss tới. Mốc tính theo phần thời gian đã qua của màn, 0..1.
 */
export const ENCOUNTER_PLAN = {
  events: 2,
  missions: 1,
  /** Khả năng mỗi suất xảy ra, xét riêng từng suất, nên có trận không gặp gì. */
  chance: 0.35,
  from: 0.15,
  to: 0.85,
  /** Hai mốc cách nhau ít nhất chừng này. */
  apart: 0.14,
  /** Tránh lúc ra tinh anh và lúc có thể gặp Cơ Duyên chừng này. */
  clearance: 0.05,
  /** Chỗ xuất hiện cách người chơi chừng này. */
  distance: 6,
} as const;

/** Các mã là nhiệm vụ nhỏ. Những mã còn lại là sự kiện. */
export const MISSION_IDS: readonly EncounterId[] = ['slayer', 'unscathed'];
