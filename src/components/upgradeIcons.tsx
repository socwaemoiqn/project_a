/**
 * @file Icon của kỹ năng thường, tu vi và Thẻ Nghịch Thiên (ảnh vẽ), và hình SVG nhỏ của các chỉ số.
 * Dùng chung cho `BattleBar`, `ProgressHUD` và `LevelUpModal`. Thêm kỹ năng hoặc tu vi mới thì thêm ảnh ở public/assets/icons/; chỉ số mới thì thêm hình SVG ở đây.
 */
import type { PactId, PassiveId } from '../data/upgrades';
import { ArtIcon } from './ArtIcon';
import type { SkillId } from '../data/skills';
import type { StatId } from '../data/stats';

const PATHS: Readonly<Record<StatId, string>> = {
  bossReduce: 'M12 1l9 3v8c0 5-4 9-9 11-5-2-9-6-9-11V4zM6 6l3 4h6l3-4-1 8-3 2v3h-4v-3l-3-2z',
  healing: 'M12 21C5 16 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 8-10 13zM11 7v3H8v2h3v3h2v-3h3v-2h-3V7z',
  bodyShield: 'M12 1l9 3v8c0 5-4 9-9 11-5-2-9-6-9-11V4zM12 4L6 6v6c0 3 2 6 6 8zM12 8v8c2-1 3.500-2.500 3.500-5V9z',
  penetration: 'M21 3v7l-2.5-2.5-9 9L7 14l9-9L13.500 3zM3 10l4-7 2 1-3 6 4 2-2 2zM12 19l2-2 2 4 5-3 1 2-7 4z',
  damage: 'M13 1L4 14h6l-1 9 10-14h-7z',
  moveSpeed: 'M3 5l8 7-8 7v-4l4-3-4-3zM12 5l9 7-9 7v-4l4-3-4-3z',
  maxHp: 'M12 21C5 16 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 8-10 13z',
  magnet: 'M4 3h5v9a3 3 0 006 0V3h5v9a8 8 0 01-16 0zM4 5h5v2H4zM15 5h5v2h-5z',
  cooldown: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 110 14 7 7 0 010-14zm-1 2h2v5l4 2-1 2-5-3z',
  critChance: 'M12 1l3 7 8 1-6 5 2 9-7-5-7 5 2-9-6-5 8-1z',
  critDamage: 'M12 1l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3z',
  finalAmp: 'M12 1l8 9h-5v5h-6v-5H4zM9 17h6v2H9zM9 21h6v2H9z',
  dodge: 'M14 2a3 3 0 110 6 3 3 0 010-6zM8 9l6 1 3 4 4 1-1 2-5-1-2-3-2 4 3 3v5h-3v-4l-5-4 2-5-3 1-2 4-2-1 2-5zM1 4h6v2H1zM1 8h4v2H1z',
  accuracy: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  finalReduce: 'M12 1l9 3v8c0 5-4 9-9 11-5-2-9-6-9-11V4zM7 10l5 6 5-6h-3V6h-4v4z',
  spirit: 'M12 2c5 6 8 10 8 13a8 8 0 01-16 0c0-3 3-7 8-13zm-1 8l-3 6h3v4l5-7h-3l1-3z',
  maxSpirit: 'M12 2c5 6 8 10 8 13a8 8 0 01-16 0c0-3 3-7 8-13zm0 8l-5 5h3v4h4v-4h3z',
  regen: 'M10 2h4v7h7v4h-7v7h-4v-7H3V9h7zM17 15h2v3h3v2h-3v3h-2v-3h-3v-2h3z',
};

/** Icon của kỹ năng thường, tu vi và Thẻ Nghịch Thiên, dùng chung cho HUD và bảng chọn công pháp. */
export const UpgradeIcon = ({ id, isUltimate = false }: { id: SkillId | PassiveId | PactId; isUltimate?: boolean }) => (
  <ArtIcon name={isUltimate ? `${id}_ultimate` : id} />
);

/** Hình một màu của chỉ số. Chỉ số hiện rất nhỏ nên không dùng ảnh vẽ. */
export const StatIcon = ({ id }: { id: StatId }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[id]} fillRule="evenodd" />
  </svg>
);
