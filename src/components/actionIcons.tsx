/**
 * @file Hình SVG của đòn đánh, đỡ, lướt và ba chiêu.
 * Dùng chung cho `BattleBar`, `ActionPad` và `LevelUpModal`. Hình của kỹ năng thường và tu vi nằm ở upgradeIcons.tsx.
 */

const PATHS = {
  attack: 'M19 3h2v2L10 16l2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2z',
  block: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z',
  dash: 'M3 5l8 7-8 7v-4l4-3-4-3zM12 5l9 7-9 7v-4l4-3-4-3z',
  // Đầu rồng nhìn nghiêng.
  dragon: 'M3 3l6 3 1-4 3 5 5 1 4 4-1 3-5-1 3 3-3 3-6-3-2 5-2-5-4 1 2-4-3-2 4-1z',
  // Khung bát quái, một vạch liền và một vạch đứt.
  bagua: 'M8 1h8l7 7v8l-7 7H8l-7-7V8zM9 3.500L3.500 9v6L9 20.500h6l5.500-5.500V9L15 3.500zM7 8h10v2.500H7zM7 13.500h4V16H7zM13 13.500h4V16h-4z',
  slam: 'M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z',
} as const;

/** Hình của đòn đánh, đỡ, lướt và ba chiêu, dùng chung cho `BattleBar` và `ActionPad`. */
export const ActionIcon = ({ id }: { id: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[id]} />
  </svg>
);
