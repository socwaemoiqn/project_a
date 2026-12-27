/**
 * @file Hình SVG của đòn đánh, đỡ, lướt và các kỹ năng đặc biệt.
 * Dùng chung cho `BattleBar`, `ActionPad`, `LevelUpModal`, `LoadoutDialog`, `StageRoute` và `StatsDialog`. Hình của kỹ năng thường và tu vi nằm ở upgradeIcons.tsx.
 */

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
  // Nắm đấm giáng xuống, mặt đất nứt ra hai bên.
  slam: 'M8.500 0h7v4.500h-7zM5 5.500h14v4.500H5zM5 11h3v3.500a1.500 1.500 0 0 1-3 0zM8.700 11h3v4.500a1.500 1.500 0 0 1-3 0zM12.300 11h3v4.500a1.500 1.500 0 0 1-3 0zM16 11h3v3.500a1.500 1.500 0 0 1-3 0zM11 19h2v5h-2zM6.500 18l1.700 1L5 24H2.500zM17.500 18l-1.700 1L19 24h2.500z',
} as const;

/** Hình của một hành động, tô bằng màu chữ của phần tử chứa nó. */
export const ActionIcon = ({ id }: { id: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[id]} />
  </svg>
);
