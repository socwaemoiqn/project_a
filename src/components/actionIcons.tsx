/**
 * @file Hình SVG của đòn đánh, đỡ, lướt và các kỹ năng đặc biệt.
 * Dùng chung cho `BattleBar`, `ActionPad`, `LevelUpModal`, `LoadoutDialog`, `StageRoute` và `StatsDialog`. Hình của kỹ năng thường và tu vi nằm ở upgradeIcons.tsx.
 */
import type { PresetId } from '../data/characterConfig';
import { SKIN_Q } from '../data/skinSkills';

const PATHS = {
  attack: 'M19 3h2v2L10 16l2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2z',
  block: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z',
  dash: 'M3 5l8 7-8 7v-4l4-3-4-3zM12 5l9 7-9 7v-4l4-3-4-3z',
  // Vầng kiếm khí trăng khuyết bay theo một nét chém.
  sword: 'M13 1C20 4 23 9 22 16C21 20 18 22 14 23C17 19 18 15 17 11C16 7 15 4 13 1zM1 11.200L14 10v3.500L1 12.600zM3 6.500l9-.500v2l-9-.300zM3 17.300l9-1v2.200l-9-.200z',
  // Đầu rồng nhìn nghiêng.
  dragon: 'M3 3l6 3 1-4 3 5 5 1 4 4-1 3-5-1 3 3-3 3-6-3-2 5-2-5-4 1 2-4-3-2 4-1z',
  // Khung bát quái, một vạch liền và một vạch đứt.
  bagua: 'M8 1h8l7 7v8l-7 7H8l-7-7V8zM9 3.500L3.500 9v6L9 20.500h6l5.500-5.500V9L15 3.500zM7 8h10v2.500H7zM7 13.500h4V16H7zM13 13.500h4V16h-4z',
  // Vòng khí bao quanh một dấu ấn đứng yên.
  freeze: 'M12 1a11 11 0 1 0 0 22a11 11 0 1 0 0-22zM12 3.500a8.500 8.500 0 1 1 0 17a8.500 8.500 0 1 1 0-17zM10.700 6h2.600v3.700l3.200-1.800l1.300 2.200L14.600 12l3.200 1.900l-1.300 2.200l-3.200-1.800V18h-2.600v-3.700l-3.200 1.800l-1.300-2.200L9.400 12L6.200 10.100l1.300-2.200l3.200 1.800z',
  // Mây và ba hạt mưa xiên.
  rain: 'M7 14a5 5 0 0 1-.500-9.900A6.500 6.500 0 0 1 18.800 6A4 4 0 0 1 18.500 14zM8 16h2.400l-2.200 6H5.800zM13 16h2.400l-2.200 6h-2.400zM18 16h2.400l-2.200 6h-2.400z',
  // Rắn lửa uốn mình, ngẩng đầu nhả ngọn lửa.
  fireSnake: 'M2 21c4 2 9 1 10-2c1-3-6-3-5-7c1-4 6-4 8-3l3-3l4 1l1 3l-3 1l2 1l-3 2l-4-1c-2-1-5-1-5 1c0 2 6 2 5 7c-1 4-9 5-13 0zM17.500 7.600a.900.900 0 1 0 1.800 0a.900.900 0 1 0-1.800 0zM8 1c3 2 4 4 2 7c-1-1-1-2-1-2c-1 1-3 2-3 4c-3-3 2-5 2-9z',
  // Ba gai băng trồi lên từ mặt đất.
  iceSpikes: 'M12 1l3.500 8L14 20h-4L8.500 9zM5 8l3 5.500L8.500 20H5.500L2.500 13.500zM19 8l2.500 5.500L18.500 20h-3l.5-6.500zM1 21h22v2H1z',
  // Dây leo cuộn ngọn, hai bên có lá.
  vines: 'M10.500 23c-1-5 3-7 3-11c0-3-4-3-4-.5c0 1.500 2 1.500 2 0h1.500c0 4-5.500 3.500-5.500-.5c0-5 8-5 8 1c0 5-3.500 6.500-2.500 11zM14.500 15c1-3 4-4 7-3c-1 3-4 4.500-7 3zM10 18c-1-3-4-4-7-3c1 3 4 4.500 7 3zM15 7c0-3 2-5 5-5c0 3-2 5-5 5zM1 21h22v2H1z',
  // Ấn đá vuông có núm, giáng xuống làm sàn nứt.
  mountainSeal: 'M10 1h4v3h2l1 4h3v8H4V8h3l1-4h2zM7 10v1.500h10V10zM7 13v1.500h10V13zM1 18h22v2H1zM5 21l-3 2h4zM19 21l3 2h-4zM11 21h2l-1 2z',
  // Chín ấn thành vòng, giữa là giọt máu.
  soulSeal: 'M12 0.2l1.8 2.2l-1.8 2.2l-1.8-2.2zM18.17 2.45l1.8 2.2l-1.8 2.2l-1.8-2.2zM21.45 8.13l1.8 2.2l-1.8 2.2l-1.8-2.2zM20.31 14.6l1.8 2.2l-1.8 2.2l-1.8-2.2zM15.28 18.82l1.8 2.2l-1.8 2.2l-1.8-2.2zM8.72 18.82l1.8 2.2l-1.8 2.2l-1.8-2.2zM3.69 14.6l1.8 2.2l-1.8 2.2l-1.8-2.2zM2.55 8.13l1.8 2.2l-1.8 2.2l-1.8-2.2zM5.83 2.45l1.8 2.2l-1.8 2.2l-1.8-2.2zM12 5.5c2.500 3.500 4 5.500 4 8a4 4 0 0 1-8 0c0-2.500 1.500-4.500 4-8zM10 13.500h1.500a1.500 1.500 0 0 0 1.500 1.500v1.500a3 3 0 0 1-3-3z',
  // Nắm đấm giáng xuống, mặt đất nứt ra hai bên.
  slam: 'M8.500 0h7v4.500h-7zM5 5.500h14v4.500H5zM5 11h3v3.500a1.500 1.500 0 0 1-3 0zM8.700 11h3v4.500a1.500 1.500 0 0 1-3 0zM12.300 11h3v4.500a1.500 1.500 0 0 1-3 0zM16 11h3v3.500a1.500 1.500 0 0 1-3 0zM11 19h2v5h-2zM6.500 18l1.700 1L5 24H2.500zM17.500 18l-1.700 1L19 24h2.500z',
  // Cột phiên với lá cờ đuôi nheo và ấn tròn.
  banner: 'M5 1h2v1h13l-2 4.500l2 5l-4-1l-2 2l-2-2l-3 1V4H7v19H5zM12 4.500a2.500 2.500 0 1 0 .100 0zM3 22h6v2H3z',
  // Ba lưỡi kiếm băng xoè quạt.
  frostSword: 'M12 0l2 4v11h-4V4zM8.500 16h7v2h-2.500v3h-2v-3H8.500zM2 4l4 2l5 10l-2.500 1.200L3.500 7.500zM22 4l-4 2l-5 10l2.500 1.200l5-9.700zM10.500 22h3v2h-3z',
} as const;

/** Hình ô chiêu Q theo skin đang mặc. */
export const qIcon = (preset: PresetId): 'slam' | 'banner' | 'frostSword' => {
  const kind = SKIN_Q[preset];
  return kind === 'fist' ? 'slam' : kind;
};

/** Hình của một hành động, tô bằng màu chữ của phần tử chứa nó. */
export const ActionIcon = ({ id }: { id: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[id]} />
  </svg>
);
