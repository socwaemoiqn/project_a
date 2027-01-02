/**
 * @file Cơ Duyên: thẻ đổi lối chơi trong một trận. Lúc nào được chọn, mỗi lần mấy thẻ, điểm của thẻ, quái bù bao nhiêu và
 * tác dụng của từng thẻ. `BoonSystem` đọc file này, `DifficultySystem` đọc phần bù. Tên và mô tả ở `boons` trong locale.ts.
 * Có 7 thẻ Phàm, 8 thẻ Linh, 6 thẻ Tiên, các cặp mạnh (thêm điểm) và các cặp bị cấm (không ra cùng nhau).
 */

export const CO_DUYEN = {
  /** Tới chừng này phần thời gian của màn thì có thể gặp cơ duyên, mỗi mốc xét một lần. */
  at: [0.1, 0.4, 0.65],
  /** Khả năng gặp ở mỗi mốc, độc lập với nhau. Trượt thì mốc đó qua luôn, nên có trận không gặp lần nào. */
  chance: 0.35,
  /** Số thẻ mỗi lần. */
  offer: 3,
  /** Tỉ lệ ra phẩm Linh và Tiên ở từng lần, còn lại là Phàm. Mỗi trận gặp Tiên nhiều nhất một lần, gặp rồi thì phần của Tiên dồn sang Linh. */
  tierChance: [{ rare: 0.4, immortal: 0.1 }, { rare: 0.45, immortal: 0.2 }, { rare: 0.5, immortal: 0.3 }],
  /** Số lần đổi thẻ trong một trận. */
  rerolls: 1,
} as const;

/**
 * Quái bù khoảng một nửa sức mạnh của bộ thẻ, tính theo điểm, không theo tay nghề. Có hiệu lực từ đợt kế tiếp.
 * XP mỗi con giảm đúng theo số quái tăng. Sát thương quái, tinh anh và boss không đổi.
 */
export const BOON_PRESSURE = {
  maxPoints: 10,
  /** Mỗi cặp mạnh cộng thêm chừng này điểm. */
  pairBonus: 2,
  /** Mỗi điểm thêm chừng này phần số quái. */
  count: 0.03,
  /** Mỗi điểm thêm chừng này phần máu quái thường. */
  hp: 0.015,
  /** Từ chừng này điểm thì thêm một tinh anh có rương, lúc màn đã qua `champion.at`. */
  champion: { points: 6, at: 0.88 },
} as const;

export type BoonTier = 'common' | 'rare' | 'immortal';

/** Điểm của mỗi phẩm. */
export const BOON_POINTS: Readonly<Record<BoonTier, number>> = { common: 1, rare: 2, immortal: 4 };

export type BoonEffect =
  /** Lướt ngắn tốn `cost` linh lực. */
  | { readonly kind: 'dashCost'; readonly cost: number }
  /** Lướt xong, mọi sát thương tăng `damage` trong `seconds` giây. */
  | { readonly kind: 'dashFury'; readonly damage: number; readonly seconds: number }
  /** Máu dưới `below` phần máu tối đa thì nhận ít hơn `reduction` sát thương. */
  | { readonly kind: 'lowHpGuard'; readonly below: number; readonly reduction: number }
  /** `delay` giây không mất máu thì mỗi giây hồi `perSecond` phần máu tối đa. */
  | { readonly kind: 'restRegen'; readonly delay: number; readonly perSecond: number }
  /** Mọi sát thương của người chơi lên tinh anh và boss tăng `damage`. */
  | { readonly kind: 'eliteBane'; readonly damage: number }
  /** Cứ `seconds` trừ cấp nhân vật giây (không dưới `min`) thì tụ một lớp cương khí, chặn trọn một đòn. */
  | { readonly kind: 'aegis'; readonly seconds: number; readonly min: number }
  /** Phản ứng giữa hai hệ gây thêm `damage` sát thương. */
  | { readonly kind: 'resonance'; readonly damage: number }
  /** Cứ `every` giây một đạo kim lôi giáng xuống chỗ quái đông nhất trong tầm `range`, đánh vùng `radius`. */
  | { readonly kind: 'thunderLure'; readonly every: number; readonly damage: number; readonly radius: number; readonly range: number }
  /** `count` kiếm xoay quanh người ở bán kính `radius`, cứ `interval` giây chém mọi con bên trong và xoá đạn lọt vào. */
  | { readonly kind: 'swordDomain'; readonly count: number; readonly radius: number; readonly interval: number; readonly damage: number }
  /** Lướt để lại vệt lôi điện sống `seconds` giây, cứ `interval` giây đánh mọi con chạm vào. */
  | { readonly kind: 'dashTrail'; readonly seconds: number; readonly interval: number; readonly damage: number; readonly radius: number }
  /** Cứ `every` nhát chém liên tiếp (cách nhau không quá `window` giây) thì phóng một đường kiếm khí xuyên cả hàng. */
  | { readonly kind: 'comboBlade'; readonly every: number; readonly window: number; readonly damage: number; readonly range: number; readonly speed: number; readonly radius: number }
  /** Đỡ hoàn hảo thì lướt hồi ngay, mọi chiêu hồi nhanh thêm `seconds` giây. */
  | { readonly kind: 'parryHaste'; readonly seconds: number }
  /** Quái chết có `chance` hoá hồn, bay tới đánh con gần nhất trong tầm `seek`. Nhiều nhất `max` hồn một lúc. */
  | { readonly kind: 'souls'; readonly chance: number; readonly damage: number; readonly speed: number; readonly seek: number; readonly max: number }
  /** Quái chết có `chance` phát nổ; con chết vì vụ nổ đó lại nổ tiếp, tối đa `depth` đời, mỗi khung hình không quá `perFrame` vụ. */
  | { readonly kind: 'chainBlast'; readonly chance: number; readonly radius: number; readonly damage: number; readonly knockback: number; readonly depth: number; readonly delay: number; readonly perFrame: number }
  /** Q, E, R chưa hồi vẫn tung được, mỗi lần trả `cost` phần máu tối đa. Không đủ máu thì không tung. */
  | { readonly kind: 'bloodCast'; readonly cost: number }
  /** Người to gấp `scale`, thêm `speed` tốc chạy và `hp` máu tối đa, và cứ `interval` giây húc văng quái thường trong bán kính `radius`. */
  | { readonly kind: 'giant'; readonly scale: number; readonly speed: number; readonly hp: number; readonly radius: number; readonly damage: number; readonly knockback: number; readonly interval: number }
  /** Đứng yên `seconds` giây thì mọi sát thương tăng `damage`, di chuyển thì mất. */
  | { readonly kind: 'stillPower'; readonly seconds: number; readonly damage: number }
  /** Hạ đủ `kills` quái thì hồi `heal` phần máu tối đa, cách nhau ít nhất `gap` giây. */
  | { readonly kind: 'killHeal'; readonly kills: number; readonly heal: number; readonly gap: number }
  /** Chạy liên tục `seconds` giây thì cuốn gió đẩy quái trong bán kính `radius` ra xa chừng `push` và gây `damage` sát thương. */
  | { readonly kind: 'runGust'; readonly seconds: number; readonly radius: number; readonly push: number; readonly damage: number }
  /** Phân thân đi theo, chém sau người chơi `delay` giây, quay sang con gần nó nhất; tung chiêu Q, E, R cùng lúc; mọi đòn bằng `ratio` lực của người chơi. */
  | { readonly kind: 'phantom'; readonly ratio: number; readonly delay: number }
  /** Tung chiêu Q, E hoặc R thì `count` kiếm rơi xuống quái trong tầm `range`, mỗi kiếm đánh vùng `radius`, từ kiếm thứ hai trên cùng một con chỉ còn `repeat` phần sát thương; cách nhau ít nhất `gap` giây. */
  | { readonly kind: 'swordRain'; readonly count: number; readonly damage: number; readonly repeat: number; readonly gap: number; readonly range: number; readonly radius: number };

export const BOON_IDS = [
  'khinh_than', 'thua_thang', 'co_thu', 'duong_khi', 'tu_khi', 'pha_dich', 'ho_the',
  'loi_bo', 'kiem_khi', 'hoi_phong', 'tan_hon', 'hap_tinh', 'tat_phong', 'cong_minh', 'loi_dan',
  'lien_hoan_bao', 'huyet_chu', 'phap_thien', 'than_ngoai', 'van_kiem', 'kiem_vuc',
] as const;
export type BoonId = (typeof BOON_IDS)[number];

export const BOONS: Readonly<Record<BoonId, { readonly tier: BoonTier; readonly effect: BoonEffect }>> = {
  khinh_than: { tier: 'common', effect: { kind: 'dashCost', cost: 20 } },
  thua_thang: { tier: 'common', effect: { kind: 'dashFury', damage: 0.25, seconds: 1.5 } },
  co_thu: { tier: 'common', effect: { kind: 'lowHpGuard', below: 0.4, reduction: 0.25 } },
  duong_khi: { tier: 'common', effect: { kind: 'restRegen', delay: 5, perSecond: 0.01 } },
  tu_khi: { tier: 'common', effect: { kind: 'stillPower', seconds: 1, damage: 0.25 } },
  pha_dich: { tier: 'common', effect: { kind: 'eliteBane', damage: 0.15 } },
  ho_the: { tier: 'common', effect: { kind: 'aegis', seconds: 35, min: 10 } },
  loi_bo: { tier: 'rare', effect: { kind: 'dashTrail', seconds: 3, interval: 0.5, damage: 8, radius: 0.9 } },
  kiem_khi: { tier: 'rare', effect: { kind: 'comboBlade', every: 3, window: 1, damage: 24, range: 7, speed: 16, radius: 0.8 } },
  hoi_phong: { tier: 'rare', effect: { kind: 'parryHaste', seconds: 3 } },
  tan_hon: { tier: 'rare', effect: { kind: 'souls', chance: 0.12, damage: 22, speed: 9, seek: 8, max: 12 } },
  hap_tinh: { tier: 'rare', effect: { kind: 'killHeal', kills: 30, heal: 0.08, gap: 10 } },
  tat_phong: { tier: 'rare', effect: { kind: 'runGust', seconds: 2, radius: 2.6, push: 2.5, damage: 25 } },
  cong_minh: { tier: 'rare', effect: { kind: 'resonance', damage: 0.3 } },
  loi_dan: { tier: 'rare', effect: { kind: 'thunderLure', every: 10, damage: 60, radius: 2.4, range: 9 } },
  lien_hoan_bao: { tier: 'immortal', effect: { kind: 'chainBlast', chance: 0.5, radius: 1.8, damage: 15, knockback: 3, depth: 2, delay: 0.12, perFrame: 6 } },
  huyet_chu: { tier: 'immortal', effect: { kind: 'bloodCast', cost: 0.15 } },
  phap_thien: { tier: 'immortal', effect: { kind: 'giant', scale: 1.5, speed: 0.15, hp: 0.2, radius: 1.3, damage: 15, knockback: 12, interval: 0.35 } },
  than_ngoai: { tier: 'immortal', effect: { kind: 'phantom', ratio: 0.4, delay: 0.15 } },
  van_kiem: { tier: 'immortal', effect: { kind: 'swordRain', count: 8, damage: 30, repeat: 0.5, gap: 5, range: 7, radius: 0.6 } },
  kiem_vuc: { tier: 'immortal', effect: { kind: 'swordDomain', count: 6, radius: 2.3, interval: 0.4, damage: 10 } },
};

/** Hai thẻ cùng có thì mạnh hơn hẳn, nên cộng thêm `BOON_PRESSURE.pairBonus` điểm. */
export const BOON_PAIRS: readonly (readonly [BoonId, BoonId])[] = [
  ['khinh_than', 'loi_bo'], ['huyet_chu', 'co_thu'],
];

/** Đã có một thẻ thì thẻ kia không ra nữa. */
export const BOON_BANS: readonly (readonly [BoonId, BoonId])[] = [
  ['lien_hoan_bao', 'tan_hon'], ['phap_thien', 'tat_phong'],
];

/** Điểm của một bộ thẻ, tính cả cặp mạnh, không quá trần. */
export function boonPointsOf(ids: readonly BoonId[]): number {
  const cards = ids.reduce((sum, id) => sum + BOON_POINTS[BOONS[id].tier], 0);
  const pairs = BOON_PAIRS.filter(([a, b]) => ids.includes(a) && ids.includes(b)).length;
  return Math.min(BOON_PRESSURE.maxPoints, cards + pairs * BOON_PRESSURE.pairBonus);
}
