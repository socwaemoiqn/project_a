/**
 * @file Số liệu của sự kiện giữa trận (Phase 6C đợt 1) và của né hoàn hảo: lúc ra, thời hạn, phần thưởng.
 * `EncounterSystem` xếp lịch và chạy sự kiện, `DodgeSystem` lo né hoàn hảo. Tên và luật hiện cho người chơi nằm trong locale.ts.
 * Sự kiện mới: thêm mã vào `EncounterId`, một mục trong `ENCOUNTERS`, chữ trong locale.ts; kiểu mới thì viết thêm một nhánh trong `EncounterSystem`.
 */

export type EncounterId = 'treasureBeast' | 'sealedChest';

/** Linh thú ôm bảo vật: bỏ chạy khỏi người chơi, hạ kịp thì rơi một rương. */
export interface FleeEncounter {
  kind: 'flee';
  /** Quá chừng này giây thì nó trốn mất. */
  seconds: number;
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
  /** Tổng số giây phải đứng trong vòng. Ra ngoài thì ngừng đếm, không mất phần đã đếm. */
  hold: number;
  radius: number;
  /** Thưởng = số này nhân số phút của màn, bằng khoảng 10 đến 20% Linh Thạch của một ván. */
  stonesPerMinute: number;
}

export type Encounter = FleeEncounter | HoldEncounter;

export const ENCOUNTERS: Readonly<Record<EncounterId, Encounter>> = {
  treasureBeast: { kind: 'flee', seconds: 25, hp: 260, speed: 3.1, radius: 0.55, lingerDistance: 8 },
  sealedChest: { kind: 'hold', seconds: 60, hold: 15, radius: 2.4, stonesPerMinute: 50 },
};

export const ENCOUNTER_IDS = Object.keys(ENCOUNTERS) as EncounterId[];

/** Lịch trong một ván: mỗi sự kiện ra một lần, thứ tự ngẫu nhiên. Mốc tính theo phần thời gian đã qua của màn, 0..1. */
export const ENCOUNTER_PLAN = {
  from: 0.15,
  to: 0.85,
  /** Hai sự kiện cách nhau ít nhất chừng này. */
  apart: 0.22,
  /** Tránh lúc ra tinh anh và lúc có thể gặp Cơ Duyên chừng này. */
  clearance: 0.05,
  /** Chỗ xuất hiện cách người chơi chừng này. */
  distance: 6,
} as const;

export const PERFECT_DODGE = {
  /** Quái thường và Thạch Ma đi còn chừng này phần tốc độ. Tinh anh và boss không bị chậm. */
  pace: 0.35,
  seconds: 1.2,
  /** Giữa hai lần được tính, để lướt liên tục không thành cách chơi duy nhất. */
  cooldown: 4,
  color: 0x9fe8ff,
} as const;
