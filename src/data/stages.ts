/**
 * @file Các màn chơi (`STAGES`): sân, các loại quái, thời lượng, cấp tối đa, boss cuối màn; nhịp của trận boss (`BOSS_FLOW`) và rào trận pháp (`BOSS_BARRIER`).
 * `DifficultySystem` suy ra độ khó từ đây, `BossSystem` và `RunFlow` dùng nhịp boss, `StageDialog` cho chọn màn.
 * Ải Chương 1 cho thêm 10% Linh Thạch (`CHAPTER_ONE_STONES`).
 * Ải Chương 2 (`chapterTwo`) thêm kháng và điểm yếu theo hệ, né tránh, Linh Thạch nhiều hơn và trang bị bậc Trúc Cơ.
 * Ải kết bằng boss (`boss`) hoặc bằng một tinh anh cuối (`finale`, gọi là trận ngắn). Lời thoại của từng ải ở `STAGE_STORY` trong story.ts.
 * Thắng lần đầu được thưởng `firstClear` Linh Thạch; số sao mỗi ải theo `MAX_STARS` và `STAR_HP`, ải có `starHp` thì tính theo máu còn lại.
 */
import type { ChampionId } from './champions';
import type { ArenaId } from './arenas';
import type { DamageElement } from './elements';
import type { BossId, MinionId } from './enemies';
import type { RegionId } from './regions';
import type { HigherTier } from './tiers';

/**
 * Các ải của Chương 1 theo thứ tự truyện: `rung_thon`, `duong_nui`, `khao_hach` (Khảo hạch sơn môn), `ngoai_mon` (Ngoại môn dậy sóng), `loi_hau_son`, `stage_1` (Hậu sơn), `khe_linh_mach`, `co_dam` (Linh Mạch Cổ Đàm). `trial` là Luyện tập, ngắn, nằm ngoài cốt truyện và chỉ để thử (`isPractice`).
 * Màn nào mở khi nào thì ở `STAGE_UNLOCKS` trong unlocks.ts.
 */
export type StageId = 'rung_thon' | 'duong_nui' | 'khao_hach' | 'ngoai_mon' | 'loi_hau_son' | 'stage_1' | 'khe_linh_mach' | 'co_dam'
  | 'ha_son' | 'no_cu' | 'dam_suong' | 'dang_le' | 'truy_sat' | 'quyet_minh' | 'thon_chay' | 'huyet_cuu' | 'trial';

/** Thời lượng và trần cấp riêng của bậc Khó, Hiểm. Ải không khai thì giữ `durationMinutes` và cộng `TIERS[…].levels` vào `maxLevel`. */
export type TierPlan = Readonly<Partial<Record<HigherTier, { durationMinutes: number; maxLevel: number }>>>;

/** Năm ải 5 phút: bậc cao đánh lâu hơn và lên được cấp cao hơn (người dùng chốt ngày 2026-12-30). */
const SHORT_TIERS: TierPlan = { hard: { durationMinutes: 6, maxLevel: 18 }, perilous: { durationMinutes: 7, maxLevel: 21 } };

interface StageBase {
  tierPlan?: TierPlan;
  /** Vùng trên bản đồ lớn, xem `REGIONS`. */
  region: RegionId;
  /** Độ khó hiện ở bảng Chọn Ải, chỉ để người chơi biết trước, không đổi trận đấu. Chấm theo kết quả của máy chơi thử, vì `power` hay `bossHp` không so được giữa các loại quái và boss. */
  difficulty: 1 | 2 | 3 | 4 | 5;
  /**
   * Ải chỉ để thử: không cho Linh Thạch, kỷ lục hay mốc mở khoá. Bù lại dùng được mọi kỹ năng kể cả chưa mở, và hai chiêu
   * mang theo dùng được từ cấp 1. Bộ kỹ năng mang vào đây tách riêng với bộ của các ải khác.
   */
  isPractice?: true;
  /** Sân đấu, xem `ARENAS`. */
  arena: ArenaId;
  /** Các loại quái ra theo đợt. Lúc nào ra và chiếm bao nhiêu là ở `spawn` của từng con; phải có ít nhất một con ra từ đầu màn. */
  enemies: readonly MinionId[];
  /** Quái ra theo đợt trong chừng này phút, rồi boss hoặc tinh anh cuối ra. Độ khó và nhịp lên cấp tự co giãn theo. */
  durationMinutes: number;
  /** Lực chiến đề xuất ở bậc Thường, chỉ để hiện ở Chọn Ải. Ải Luyện tập không có. */
  advisedPower?: number;
  /** Cấp cao nhất trong màn. Mỗi cấp sau cấp 1 là một lần chọn thẻ. */
  maxLevel: number;
  /** Quái con đổi sang đòn trong `upgrade` của enemies.json. Hai ải đầu không bật, để người mới làm quen. */
  hasUpgradedMoves?: true;
  /** Nhân với máu và sát thương của mọi quái trong màn. */
  power: number;
  /** Nhân riêng với sát thương của mọi quái, tinh anh và boss trong màn. */
  damage?: number;
  /** Nhân riêng với sát thương của tinh anh và tinh anh cuối. */
  championDamage?: number;
  /** Nhân với ngân sách của mọi đợt. */
  budget: number;
  /** Linh Thạch thưởng thêm lần đầu thắng ải, khoảng bằng một ván thường của ải đó (ước lượng, chưa đo). Ải Luyện tập không có. */
  firstClear?: number;
  /**
   * Phần máu phải còn (trên mức này) lúc thắng để được 2 và 3 sao. Ở bậc Thường, ải này không đòi bỏ châu để được 2 sao (dùng châu thì tối đa 2), dành cho ải đầu
   * vì lúc mới chơi chưa có châu. Ải không khai thì: 2 sao là không dùng châu, 3 sao thêm còn trên `STAR_HP`.
   */
  starHp?: readonly [two: number, three: number];
  /** Tinh anh của màn, xếp theo thứ tự ra. `at` là phần thời gian đã qua của màn, 0..1. Mỗi con rơi một rương. */
  champions: readonly { at: number; id: ChampionId }[];
  /** Kháng theo hệ: đòn hệ đó bớt chừng này phần sát thương. Luật ở `CombatSystem.hurt`. */
  resist?: Readonly<Partial<Record<DamageElement, number>>>;
  /** Hệ mà quái của ải sợ: đòn hệ đó nhân `WEAK_DAMAGE`. */
  weak?: readonly DamageElement[];
  /** Phần Tăng hồi máu bị ải trừ đi, 0..1; trừ quá thì hồi ít hơn cả mức gốc. Chưa ải nào dùng, để cho các ải sau này. */
  healCut?: number;
  /** Tỉ lệ quái né một đòn, trừ đi chỉ số Chính xác của người chơi. */
  dodge?: number;
  /** Nhân với Linh Thạch nhặt được trong ải. */
  stones?: number;
  /** Bậc cảnh giới của trang bị rơi ra, bỏ trống là 1 (Ngưng Khí). */
  gearRealm?: 2;
}

/** Đòn đúng hệ quái sợ thì nhân chừng này. */
export const WEAK_DAMAGE = 1.25;

/** Linh Thạch nhặt được ở ải Chương 1 nhân thêm chừng này. */
const CHAPTER_ONE_STONES = 1.1;

/** Phần chung của một ải Chương 2. Ải sau mạnh hơn ải trước 15%. Chỉ số chưa đo bằng máy chơi thử. */
const chapterTwo = (order: number) => ({
  region: 'chapter_2', gearRealm: 2, stones: 2, hasUpgradedMoves: true, budget: 1.1,
  power: Math.round(2.33 * 1.15 ** order * 100) / 100,
  advisedPower: Math.round((2400 * 1.15 ** order) / 100) * 100,
} as const);
const SHORT_PLAN = { tierPlan: SHORT_TIERS, durationMinutes: 5, maxLevel: 15 } as const;
const LONG_PLAN = { durationMinutes: 8, maxLevel: 25 } as const;

/** Ải kết bằng boss. */
interface BossEnding {
  /** Boss cuối màn. Diệt được thì thắng. */
  boss: BossId;
  /** Nhân riêng với máu boss. Màn dài thì người chơi mang kỹ năng mạnh hơn hẳn, nên boss phải trâu hơn. */
  bossHp: number;
  /** Có số này thì boss không hạ được: trụ đủ chừng này giây sau khi boss đáp xuống là thắng. Luật ở `SURVIVAL`. */
  surviveSeconds?: number;
  finale?: undefined;
}

/** Trận "trụ đủ giờ": boss chỉ mất `damageShare` sát thương, máu không xuống dưới `hpFloor`, và tới mỗi mốc `phaseAt` (phần thời gian đã trụ) thì sang giai đoạn kế. Còn `endingSeconds` giây thì báo sắp hết giờ, để cốt truyện nói câu cuối. */
export const SURVIVAL = { damageShare: 0.02, hpFloor: 0.6, phaseAt: [1 / 3, 2 / 3], endingSeconds: 12 } as const;

/** Trận ngắn: không có boss, hết giờ thì tinh anh cuối ra và hạ nó là thắng. Nó không thả rương, không vào rào trận pháp và không rơi linh dược. */
interface FinaleEnding {
  finale: ChampionId;
  boss?: undefined;
  bossHp?: undefined;
  surviveSeconds?: undefined;
}

export type StageDefinition = StageBase & (BossEnding | FinaleEnding);

/** Độ khó suy ra từ bảng này bằng các đường cong trong `difficulty.ts`. */
export const STAGES: Readonly<Record<StageId, StageDefinition>> = {
  rung_thon: {
    tierPlan: SHORT_TIERS, region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 2, arena: 'rung_thon', enemies: ['am_hon', 'yeu_lang', 'doc_chu'],
    durationMinutes: 5, advisedPower: 1000, maxLevel: 15, power: 0.85, budget: 1.08, boss: 'yeu_lang_vuong', bossHp: 1, firstClear: 770, starHp: [0.5, 0.8],
    champions: [{ at: 0.5, id: 'chu_vuong' }],
  },
  // Các trận ngắn: không có boss, hạ tinh anh cuối là thắng. Chỉ số chưa đo bằng máy chơi thử.
  duong_nui: {
    tierPlan: SHORT_TIERS, region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 2, arena: 'rung_thon_dem', enemies: ['am_hon', 'doc_chu', 'quy_hoa'],
    durationMinutes: 5, advisedPower: 1000, maxLevel: 15, power: 1, budget: 1.08, champions: [], finale: 'chu_vuong', firstClear: 1320,
  },
  khao_hach: {
    tierPlan: SHORT_TIERS, region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 2, arena: 'son_mon', enemies: ['de_tu', 'khoi_loi', 'no_khoi'],
    hasUpgradedMoves: true, durationMinutes: 5, advisedPower: 1200, maxLevel: 15, power: 1.21, budget: 1.08, champions: [], finale: 'chap_phap', firstClear: 1430,
  },
  ngoai_mon: {
    tierPlan: SHORT_TIERS, region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 3, arena: 'son_mon_chieu', enemies: ['de_tu', 'khoi_loi', 'no_khoi', 'phu_de_tu'],
    hasUpgradedMoves: true, durationMinutes: 5, advisedPower: 1300, maxLevel: 15, power: 1.32, budget: 1.08, champions: [], boss: 'trieu_khoi', bossHp: 0.75, firstClear: 1870,
  },
  loi_hau_son: {
    tierPlan: SHORT_TIERS, region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 3, arena: 'hau_son_dem', enemies: ['am_hon', 'yeu_lang', 'thach_ma', 'doc_chu', 'quy_hoa'],
    hasUpgradedMoves: true, durationMinutes: 5, advisedPower: 1500, maxLevel: 15, power: 1.5, damage: 0.9, budget: 1.2, champions: [], finale: 'thach_vuong', firstClear: 1650,
  },
  stage_1: {
    region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 3, arena: 'hau_son', enemies: ['am_hon', 'yeu_lang', 'thach_ma'],
    hasUpgradedMoves: true, durationMinutes: 8, advisedPower: 1600, maxLevel: 25, power: 1.5, budget: 1, boss: 'cuu_u_yeu_vuong', bossHp: 1.3, firstClear: 3850,
    champions: [{ at: 0.25, id: 'lang_vuong' }, { at: 0.5, id: 'thach_vuong' }, { at: 0.75, id: 'hon_vuong' }],
  },
  khe_linh_mach: {
    region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 4, arena: 'linh_mach_lang', enemies: ['am_hon', 'doc_chu', 'thuy_linh', 'thach_ma'],
    hasUpgradedMoves: true, durationMinutes: 8, advisedPower: 1800, maxLevel: 25, power: 1.74, championDamage: 0.75, budget: 1, champions: [], finale: 'hon_vuong', firstClear: 2750,
  },
  // Ải cuối chương: `power` cao nhất. Máu rồng nhân thấp (`bossHp`) để trận boss không kéo quá dài. Chưa đo bằng máy chơi thử.
  co_dam: {
    region: 'chapter_1', stones: CHAPTER_ONE_STONES, difficulty: 5, arena: 'linh_mach', enemies: ['am_hon', 'doc_chu', 'thach_ma'],
    hasUpgradedMoves: true, durationMinutes: 8, advisedPower: 1900, maxLevel: 25, power: 1.86, budget: 0.85, boss: 'thanh_moc_giao_long', bossHp: 0.36, firstClear: 3850,
    champions: [{ at: 0.35, id: 'chu_vuong' }, { at: 0.7, id: 'hon_vuong' }],
  },
  // Chương 2. Đang mượn sân của Chương 1, quái con riêng; Đằng Hoá Nguyên có bộ đòn riêng.
  ha_son: {
    ...chapterTwo(0), ...SHORT_PLAN, difficulty: 3, arena: 'rung_thon', enemies: ['tan_tu_cuop', 'huyet_lang', 'no_thu'],
    champions: [], finale: 'chap_phap', firstClear: 3000, dodge: 0.05, resist: { metal: 0.2 }, weak: ['fire'],
  },
  no_cu: {
    ...chapterTwo(1), ...SHORT_PLAN, difficulty: 3, arena: 'rung_thon_dem', enemies: ['tan_tu_cuop', 'phu_su', 'thiet_khoi'],
    champions: [], boss: 'trieu_khoi', bossHp: 0.75, firstClear: 3500, dodge: 0.07, resist: { metal: 0.2, fire: 0.2 }, weak: ['water'],
  },
  dam_suong: {
    ...chapterTwo(2), ...SHORT_PLAN, difficulty: 4, arena: 'linh_mach_lang', enemies: ['hon_no', 'chuong_thiem', 'vu_xa'],
    champions: [], finale: 'chu_vuong', firstClear: 4000, dodge: 0.09, resist: { water: 0.3, wood: 0.3 }, weak: ['lightning'],
  },
  dang_le: {
    ...chapterTwo(3), ...LONG_PLAN, difficulty: 4, arena: 'dang_gia', enemies: ['hon_no', 'gia_tuong', 'thiet_khoi', 'phu_su'],
    champions: [{ at: 0.5, id: 'chap_phap' }], boss: 'dang_le', bossHp: 0.9, firstClear: 5000, dodge: 0.11, resist: { dark: 0.3, earth: 0.3 }, weak: ['metal'],
  },
  truy_sat: {
    ...chapterTwo(4), ...SHORT_PLAN, difficulty: 4, arena: 'dang_gia_dem', enemies: ['gia_tuong', 'phu_su', 'huyet_lang'],
    champions: [], finale: 'chap_phap', firstClear: 5000, dodge: 0.13, resist: { metal: 0.4, fire: 0.4 }, weak: ['wood'],
  },
  quyet_minh: {
    ...chapterTwo(5), ...LONG_PLAN, difficulty: 5, arena: 'quyet_minh_coc', enemies: ['hon_no', 'cot_ma', 'chuong_thiem', 'oan_hoa'],
    champions: [{ at: 0.35, id: 'thach_vuong' }, { at: 0.7, id: 'hon_vuong' }], boss: 'thon_hon_thu', bossHp: 0.9, firstClear: 6500,
    dodge: 0.15, resist: { earth: 0.4, dark: 0.4 }, weak: ['water'],
  },
  thon_chay: {
    ...chapterTwo(6), ...SHORT_PLAN, difficulty: 5, arena: 'thon_chay', enemies: ['hon_no', 'oan_hoa', 'no_thu'],
    champions: [], finale: 'hon_no_chua', firstClear: 6500, dodge: 0.17, resist: { fire: 0.4, dark: 0.4 }, weak: ['water'],
  },
  huyet_cuu: {
    ...chapterTwo(7), ...LONG_PLAN, difficulty: 5, arena: 'thon_tro', enemies: ['hon_no', 'gia_tuong', 'oan_hoa', 'cot_ma'],
    champions: [{ at: 0.35, id: 'hon_vuong' }, { at: 0.7, id: 'chap_phap' }], boss: 'dang_hoa_nguyen', bossHp: 1.1, surviveSeconds: 120, firstClear: 8000,
    dodge: 0.2, resist: { dark: 0.5, lightning: 0.5 }, weak: ['metal'],
  },
  trial: {
    isPractice: true, region: 'practice', difficulty: 3, arena: 'hau_son', enemies: ['am_hon', 'yeu_lang', 'thach_ma'],
    hasUpgradedMoves: true, durationMinutes: 5, maxLevel: 15, power: 1, budget: 1.2, boss: 'thanh_moc_giao_long', bossHp: 1.5,
    champions: [{ at: 0.5, id: 'lang_vuong' }],
  },
};

export const STAGE_IDS = Object.keys(STAGES) as StageId[];

/** Số sao nhiều nhất của một ải: thắng; thắng không dùng Thiên Nghịch Châu; và thêm còn trên `STAR_HP` phần máu lúc thắng. */
export const MAX_STARS = 3;
export const STAR_HP = 0.5;

/** Màn được chọn sẵn ở màn hình bắt đầu. */
export const DEFAULT_STAGE: StageId = 'rung_thon';

/** Rào trận pháp nhốt người chơi trong trận boss. Hình vuông, tâm ở giữa sân. `BossBarrierSystem` dựng. */
export const BOSS_BARRIER = {
  /** Nửa cạnh. Trận boss được cân bằng theo cỡ này. */
  halfSize: 11,
  /** Boss chạm đất thì rào quét từ tường sân vào chỗ trong chừng này giây, đẩy mọi thứ vào theo. */
  closeTime: 0.6,
  /** Boss chết hoặc hết ván thì rào tan trong chừng này giây. */
  fadeTime: 0.8,
  height: 2.4,
  color: 0xf0963a,
} as const;

/** Nhịp của trận boss và lúc kết thúc ván. Thời gian tính bằng giây. */
export const BOSS_FLOW = {
  /** Từ lúc hiện chữ cảnh báo đến lúc boss bắt đầu rơi xuống. */
  warning: 3,
  /** Cảnh boss xuất hiện: camera ở chỗ boss chừng này giây, rồi có thêm `introReturn` giây để về với người chơi. */
  intro: 2,
  introReturn: 0.35,
  /** Trong lúc đó camera tiến gần thêm phần này của khoảng cách. */
  introZoom: 0.3,
  /** Và nhìn lệch xuống dưới chừng này đơn vị world, để dải tên không che chân boss và trận triệu hồi. */
  introDrop: 1.3,
  /** Boss chạm đất cách người chơi chừng này, nếu sân còn chỗ. */
  arriveDistance: 6,
  /** Bán kính vòng sóng khi chạm đất. Chỉ là hình ảnh, không gây sát thương. */
  arriveRadius: 4,
  /** Sau khi thắng hoặc thua, game chạy chậm lại chừng này giây thực rồi mới hiện bảng tổng kết. */
  ending: 1.8,
  /** Hệ số thời gian trong lúc đó. */
  endingTimeScale: 0.35,
} as const;
