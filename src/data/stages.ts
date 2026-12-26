/**
 * @file Các màn chơi (`STAGES`): sân, các loại quái, thời lượng, cấp tối đa, boss cuối màn; nhịp của trận boss (`BOSS_FLOW`) và rào trận pháp (`BOSS_BARRIER`).
 * `DifficultySystem` suy ra độ khó từ đây, `BossSystem` và `RunFlow` dùng nhịp boss, `StageDialog` cho chọn màn.
 */
import type { ChampionId } from './champions';
import type { ArenaId } from './arenas';
import type { BossId, MinionId } from './enemies';
import type { RegionId } from './regions';

/**
 * `rung_thon`, `stage_1` (Hậu sơn) và `co_dam` (Linh Mạch Cổ Đàm) là các ải của Chương 1, theo thứ tự truyện. `trial` là Luyện tập, ngắn, nằm ngoài cốt truyện và chỉ để thử (`isPractice`).
 * Màn nào mở khi nào thì ở `STAGE_UNLOCKS` trong unlocks.ts.
 */
export type StageId = 'rung_thon' | 'stage_1' | 'co_dam' | 'trial';

export interface StageDefinition {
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
  /** Quái ra theo đợt trong chừng này phút, rồi boss giáng lâm. Độ khó và nhịp lên cấp tự co giãn theo. */
  durationMinutes: number;
  /** Cấp cao nhất trong màn. Mỗi cấp sau cấp 1 là một lần chọn thẻ. */
  maxLevel: number;
  /** Nhân với máu và sát thương của mọi quái trong màn. */
  power: number;
  /** Nhân với ngân sách của mọi đợt. */
  budget: number;
  /** Tinh anh của màn, xếp theo thứ tự ra. `at` là phần thời gian đã qua của màn, 0..1. Mỗi con rơi một rương. */
  champions: readonly { at: number; id: ChampionId }[];
  /** Boss cuối màn. Diệt được thì thắng. */
  boss: BossId;
  /** Nhân riêng với máu boss. Màn dài thì người chơi mang kỹ năng mạnh hơn hẳn, nên boss phải trâu hơn. */
  bossHp: number;
}

/** Độ khó suy ra từ bảng này bằng các đường cong trong `difficulty.ts`. */
export const STAGES: Readonly<Record<StageId, StageDefinition>> = {
  rung_thon: {
    region: 'chapter_1', difficulty: 2, arena: 'rung_thon', enemies: ['am_hon', 'yeu_lang', 'doc_chu'],
    durationMinutes: 5, maxLevel: 15, power: 0.85, budget: 0.9, boss: 'yeu_lang_vuong', bossHp: 1,
    champions: [{ at: 0.5, id: 'chu_vuong' }],
  },
  stage_1: {
    region: 'chapter_1', difficulty: 3, arena: 'hau_son', enemies: ['am_hon', 'yeu_lang', 'thach_ma'],
    durationMinutes: 8, maxLevel: 25, power: 1, budget: 1, boss: 'cuu_u_yeu_vuong', bossHp: 1.5,
    champions: [{ at: 0.25, id: 'lang_vuong' }, { at: 0.5, id: 'thach_vuong' }, { at: 0.75, id: 'hon_vuong' }],
  },
  // Độc Chu và Thạch Ma ra cùng nhau, và rồng có lúc bay lên không đánh trúng được, nên các hệ số thấp hơn Hậu sơn mà ải vẫn khó hơn.
  co_dam: {
    region: 'chapter_1', difficulty: 4, arena: 'linh_mach', enemies: ['am_hon', 'doc_chu', 'thach_ma'],
    durationMinutes: 6, maxLevel: 20, power: 0.7, budget: 0.76, boss: 'thanh_moc_giao_long', bossHp: 0.9,
    champions: [{ at: 0.35, id: 'chu_vuong' }, { at: 0.7, id: 'hon_vuong' }],
  },
  trial: {
    isPractice: true, region: 'practice', difficulty: 3, arena: 'hau_son', enemies: ['am_hon', 'yeu_lang', 'thach_ma'],
    durationMinutes: 5, maxLevel: 15, power: 1, budget: 1, boss: 'thanh_moc_giao_long', bossHp: 1.5,
    champions: [{ at: 0.5, id: 'lang_vuong' }],
  },
};

export const STAGE_IDS = Object.keys(STAGES) as StageId[];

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
