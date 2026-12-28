/**
 * @file Hình SVG của kỹ năng thường, tu vi, chỉ số và Thẻ Nghịch Thiên, mỗi mã một hình.
 * Dùng chung cho `BattleBar`, `ProgressHUD` và `LevelUpModal`. Thêm kỹ năng hoặc tu vi mới thì thêm hình ở đây.
 */
import type { PactId, PassiveId } from '../data/upgrades';
import type { SkillId } from '../data/skills';
import type { StatId } from '../data/stats';

type IconId = SkillId | PassiveId | PactId | StatId;

const PATHS: Readonly<Record<IconId, string>> = {
  resist: 'M12 1l9 3v8c0 5-4 9-9 11-5-2-9-6-9-11V4zM12 4L6 6v6c0 3 2 6 6 8zM12 8v8c2-1 3.500-2.500 3.500-5V9z',
  recovery: 'M12 3a9 9 0 11-9 9h3a6 6 0 106-6v3L6 4.500 12 0zM11 8h2v4l3 2-1 2-4-3z',
  ngu_kiem: 'M21 3l-1 5-9 9-4-4 9-9zM6 14l4 4-2 1-1 3-5-5 3-1z',
  kiem_tran: 'M12 1l2 4-2 5-2-5zM12 23l-2-4 2-5 2 5zM1 12l4-2 5 2-5 2zM23 12l-4 2-5-2 5-2z',
  thanh_lien: 'M12 3c3 4 3 9 0 14-3-5-3-10 0-14zM3 8c5 1 7 5 8 10-5-1-8-4-8-10zM21 8c0 6-3 9-8 10 1-5 3-9 8-10zM5 19h14v2H5z',
  thien_loi: 'M5 2h14v3h-4l-2 5h5L8 23l2-9H5l4-9H5z',
  phong_luan: 'M12 4a8 8 0 100 16 8 8 0 000-16zm0 4a4 4 0 110 8 4 4 0 010-8zM12 0l4 4h-5zM24 12l-4 4v-5zM12 24l-4-4h5zM0 12l4-4v5z',
  tich_diet_chi: 'M9 23l-4-7 3-2V4a2.5 2.5 0 015 0v7l6 2-1 10zM10 3.5h1.5V6H10zM15 2h7v2h-7zM16 6h5v2h-5z',
  dia_liet: 'M1 22l4-9 3 5 4-16 4 14 3-6 4 12zM11 12l-1 7h4z',
  hoa_cau: 'M15 8a7 7 0 11-7 8c0-2 .6-3.6 1.8-5zM15 12a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM2 1l8 6-2 3zM9 1l5 5-3 1z',
  pha_diet_cam: 'M12 1a11 11 0 100 22 11 11 0 000-22zm0 2a9 9 0 110 18 9 9 0 010-18zM12 5l6 7-6 7-6-7zm0 3.5L9 12l3 3.5L15 12z',
  luyen_hon: 'M12 2a8 8 0 018 8v12l-3-3-2.5 3L12 19l-2.5 3L7 19l-3 3V10a8 8 0 018-8zM8 9v4h3V9zM13 9v4h3V9z',
  damage: 'M13 1L4 14h6l-1 9 10-14h-7z',
  moveSpeed: 'M3 5l8 7-8 7v-4l4-3-4-3zM12 5l9 7-9 7v-4l4-3-4-3z',
  maxHp: 'M12 21C5 16 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 8-10 13z',
  magnet: 'M4 3h5v9a3 3 0 006 0V3h5v9a8 8 0 01-16 0zM4 5h5v2H4zM15 5h5v2h-5z',
  cooldown: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 110 14 7 7 0 010-14zm-1 2h2v5l4 2-1 2-5-3z',
  critChance: 'M12 1l3 7 8 1-6 5 2 9-7-5-7 5 2-9-6-5 8-1z',
  critDamage: 'M12 1l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3z',
  finalAmp: 'M12 1l8 9h-5v5h-6v-5H4zM9 17h6v2H9zM9 21h6v2H9z',
  dodge: 'M14 2a3 3 0 110 6 3 3 0 010-6zM8 9l6 1 3 4 4 1-1 2-5-1-2-3-2 4 3 3v5h-3v-4l-5-4 2-5-3 1-2 4-2-1 2-5zM1 4h6v2H1zM1 8h4v2H1z',
  finalReduce: 'M12 1l9 3v8c0 5-4 9-9 11-5-2-9-6-9-11V4zM7 10l5 6 5-6h-3V6h-4v4z',
  spirit: 'M12 2c5 6 8 10 8 13a8 8 0 01-16 0c0-3 3-7 8-13zm-1 8l-3 6h3v4l5-7h-3l1-3z',
  regen: 'M10 2h4v7h7v4h-7v7h-4v-7H3V9h7zM17 15h2v3h3v2h-3v3h-2v-3h-3v-2h3z',
  huyet_te: 'M12 2c4 6 7 9 7 13a7 7 0 01-14 0c0-4 3-7 7-13zM8 14a4 4 0 004 5v-2a2 2 0 01-2-3z',
  cuong_tam: 'M13 1c1 5 6 7 6 13a7 7 0 01-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 2-6 2-9z',
  ma_khu: 'M3 2c1 3 3 4 5 5h8c2-1 4-2 5-5 2 5 0 8-2 9v4l-3 3v4H8v-4l-3-3v-4C3 10 1 7 3 2zM8 11l1 3h2zM16 11l-1 3h-2z',
  pha_khong: 'M2 6h12l-3-4h4l6 6-6 6h-4l3-4H2zM2 16h8v3H2zM12 16h5v3h-5z',
  nghich_menh: 'M2 4h20L12 22zM7 7l5 9 5-9z',
};

/** Hình của kỹ năng và tu vi, dùng chung cho HUD và bảng chọn công pháp. */
export const UpgradeIcon = ({ id }: { id: IconId }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[id]} fillRule="evenodd" />
  </svg>
);
