/**
 * @file Số liệu Truy nã: ở các ải Chương 2 sau khi Đằng Lệ chết, hạ quái đủ nhiều thì Đằng gia cho thủ lĩnh và gia tướng tới săn; hạ hết thủ lĩnh thì có thưởng (một phần cho cả toán). Boss ra thì toán săn rút lui, mất thưởng; tinh anh cuối của ải ngắn thì không ảnh hưởng.
 * `WantedSystem` chạy luật, `RunFlow` trả thưởng, `WantedBar` hiện thanh. Chỉ có dữ liệu. Số chưa đo bằng máy chơi thử.
 */
import type { ChampionId } from './champions';
import type { EnemyId } from './enemies';
import type { StageId } from './stages';

export const WANTED = {
  /** Ải 5, 6, 7. Ải 8 đã có Đằng Hoá Nguyên nên không dùng. */
  stages: ['truy_sat', 'quyet_minh', 'thon_chay'] as readonly StageId[],
  /**
   * Độ đầy = phần thời gian của ải đã qua x (`base` + `perShare` x phần quái đã hạ trên số quái đã ra).
   * Hạ chừng 9/10 số quái thì bị săn ở khoảng 55% ải; hạ dưới một nửa thì thoát.
   */
  base: 0.7,
  perShare: 1.2,
  /** Không gọi trước mốc `earliest` của ải; tới mốc `latest` mà chưa đầy thì thôi, để khỏi chồng lên trận cuối. */
  earliest: 0.35,
  latest: 0.8,
  /** Số giây báo trước khi toán truy sát ra. */
  warning: 5,
  leader: 'truy_binh' as ChampionId,
  leaders: 2,
  /** Cả toán không bị sét "Tử" và cú nổ lúc bật Cực Cảnh đụng tới (`Enemy.isHunter`). */
  followers: { id: 'gia_tuong' as EnemyId, count: 6, spread: 2 },
  /** Thưởng hạ thủ lĩnh, ngoài rương của tinh anh. Linh Thạch còn nhân các hệ số của ván; Huyền Tinh cùng bậc với đồ của ải. */
  reward: { stones: 900, crystal: { level: 3, count: 2 }, materials: 2, recipeChance: 0.25 },
} as const;

export type WantedState = 'charging' | 'warned' | 'hunting' | 'caught' | 'fled';
