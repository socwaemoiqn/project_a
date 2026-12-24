/**
 * @file Hình SVG của kỹ năng thường và tu vi, mỗi mã một hình.
 * Dùng chung cho `BattleBar`, `ProgressHUD` và `LevelUpModal`. Thêm kỹ năng hoặc tu vi mới thì thêm hình ở đây.
 */
import type { PassiveId } from '../data/upgrades';
import type { SkillId } from '../data/skills';

const PATHS: Readonly<Record<SkillId | PassiveId, string>> = {
  ngu_kiem: 'M21 3l-1 5-9 9-4-4 9-9zM6 14l4 4-2 1-1 3-5-5 3-1z',
  kiem_tran: 'M12 1l2 4-2 5-2-5zM12 23l-2-4 2-5 2 5zM1 12l4-2 5 2-5 2zM23 12l-4 2-5-2 5-2z',
  thanh_lien: 'M12 3c3 4 3 9 0 14-3-5-3-10 0-14zM3 8c5 1 7 5 8 10-5-1-8-4-8-10zM21 8c0 6-3 9-8 10 1-5 3-9 8-10zM5 19h14v2H5z',
  thien_loi: 'M5 2h14v3h-4l-2 5h5L8 23l2-9H5l4-9H5z',
  phong_luan: 'M12 4a8 8 0 100 16 8 8 0 000-16zm0 4a4 4 0 110 8 4 4 0 010-8zM12 0l4 4h-5zM24 12l-4 4v-5zM12 24l-4-4h5zM0 12l4-4v5z',
  damage: 'M13 1L4 14h6l-1 9 10-14h-7z',
  moveSpeed: 'M3 5l8 7-8 7v-4l4-3-4-3zM12 5l9 7-9 7v-4l4-3-4-3z',
  maxHp: 'M12 21C5 16 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 8-10 13z',
  magnet: 'M4 3h5v9a3 3 0 006 0V3h5v9a8 8 0 01-16 0zM4 5h5v2H4zM15 5h5v2h-5z',
  cooldown: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 110 14 7 7 0 010-14zm-1 2h2v5l4 2-1 2-5-3z',
};

/** Hình của kỹ năng và tu vi, dùng chung cho HUD và bảng chọn công pháp. */
export const UpgradeIcon = ({ id }: { id: SkillId | PassiveId }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[id]} fillRule="evenodd" />
  </svg>
);
