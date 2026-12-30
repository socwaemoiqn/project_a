/**
 * @file Số liệu của sân Tâm Hải (trận Tâm ma): cỡ đài tròn lúc đầu và lúc cuối, màu nước, trời và trận đồ, độ soi bóng, mảnh đá và mảnh ký ức trôi quanh đài, sét xa.
 * `mindSeaModel.ts` dựng hình, `MindSeaSystem` đổi trời và thu viền đài khi Tâm ma sang giai đoạn cuối. Sân ghi ở `tam_hai` trong arenas.ts.
 */
export const MIND_SEA = {
  /** Bán kính đài đi lại được lúc đầu, và lúc Tâm ma còn nửa máu (viền ngoài vỡ chìm xuống). */
  radius: 12,
  rageRadius: 10.5,
  /** Trời chuyển đỏ và viền đài thu vào trong chừng này giây. */
  rageTime: 1.8,
  /** Màu nước ở gần đài, ở xa, và hai màu đó lúc nổi giận. */
  water: { near: 0x2a1c52, far: 0x0a0718, rageNear: 0x5a1226, rageFar: 0x16040a },
  /** Màu trận đồ, vành đài và sao trong nước. */
  glow: { calm: 0x9a6bff, rage: 0xff3d4f },
  /** Độ đậm của bóng soi trên mặt đài và trên mặt nước, 0..1. */
  reflection: { floor: 0.4, water: 0.6 },
  /** Mảnh đá và mảnh ký ức trôi: số đá, khoảng cách tới tâm, và biên độ nhấp nhô. */
  drift: { rocks: 26, near: 13.5, far: 21, bob: 0.25 },
  /** Sét xa lúc nổi giận: khoảng nghỉ giữa hai tia và một tia sáng bao lâu, tính bằng giây. */
  lightning: { min: 1.2, max: 3.2, flash: 0.22 },
} as const;
