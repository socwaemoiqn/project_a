/**
 * @file Hình trang trí nhỏ của menu và hộp thoại: loa, cúp kỷ lục, ổ khoá, bản đồ, rương, sao tinh anh, mặt nạ boss, viên Linh Thạch, góc mây và hạt linh khí.
 * Chỉ vẽ bằng SVG và CSS, không có trạng thái. Dùng bởi `Dialog`, `GameHUD`, `MenuBackdrop`, `MenuScreens`, `StageBar`, `StageDialog`, `WorldMap` và `LoadingScreen`.
 */
import type { CSSProperties } from 'react';

/** Loa của nút bật và tắt tiếng. */
export function TitleSpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M11 5L6 9H3V15H6L11 19V5Z" strokeLinejoin="round" />
      {muted
        ? <path d="M16 9.5L21 14.5M21 9.5L16 14.5" stroke="#ff8274" />
        : <path d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5M18.2 6.5C20.5 9.2 20.5 14.8 18.2 17.5" />}
    </svg>
  );
}

/** Cúp cạnh kỷ lục, có màu vàng khi màn này đã có kỷ lục. */
export function RecordTrophyIcon({ hasRecord }: { hasRecord: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke={hasRecord ? 'var(--accent)' : 'currentColor'} strokeWidth="1.7" aria-hidden="true">
      <path d="M8 21H16M12 16V21M7 4H17V9.5C17 12.3 14.8 14.5 12 14.5C9.2 14.5 7 12.3 7 9.5V4Z" strokeLinejoin="round" />
      <path d="M7 6H4.5V8.5C4.5 9.9 5.6 11 7 11M17 6H19.5V8.5C19.5 9.9 18.4 11 17 11" strokeLinecap="round" />
    </svg>
  );
}

/** Ổ khoá ở góc thẻ chưa mở. */
export const LockIcon = ({ label }: { label: string }) => (
  <svg className="skill-badge" viewBox="0 0 24 24" role="img" aria-label={label}>
    <path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z" />
  </svg>
);

/** Cuộn bản đồ trên nút chọn ải và thẻ phần thưởng. */
export const MapIcon = () => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20zM9 4v13.500M15 6.500V20" />
  </svg>
);

/** Rương thưởng trên thẻ phần thưởng, cùng nét với `MapIcon`. */
export const ChestIcon = () => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 11V8.500A4.500 4.500 0 0 1 7.500 4h9A4.500 4.500 0 0 1 21 8.500V11zM3 11v9h18v-9M10 9.500h4v5h-4z" />
  </svg>
);

/** Ngôi sao của tinh anh. */
export const ChampionIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 1.500l3.200 6.800 7.300 1-5.300 5.200 1.300 7.500L12 18.400 5.500 22l1.300-7.500L1.500 9.300l7.300-1z" />
  </svg>
);

/** Mặt nạ quỷ hai sừng của boss. */
export const BossIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d="M3 2c0 4 2 6 4 7-1 2-1 4 0 6l2 2v4h6v-4l2-2c1-2 1-4 0-6 2-1 4-3 4-7-2 3-5 4-9 4S5 5 3 2zM8 11l3 2v2H9zM16 11l-3 2v2h2zM11 17h2v2h-2z" />
  </svg>
);

/** Viên Linh Thạch, đứng trước mọi số tiền. */
export const StoneIcon = () => (
  <svg className="icon stone-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2l7 6-3 13H8L5 8z" fill="#5fd6c4" />
    <path d="M12 2l3.500 7L12 21 8.500 9z" fill="#c9fff4" />
  </svg>
);

/** Góc mây xoắn của hộp thoại. Nét ngoài nằm trùng với viền trong của khung, nên hai đường không chồng lệch nhau. */
function CloudCorner({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg className="cloud-corner" data-position={position} viewBox="0 0 28 28" fill="none" stroke="var(--gilt)" aria-hidden="true">
      <path d="M2 22V2H22" strokeWidth="2.4" />
      <path
        d="M6 14C6 9 9 6 14 6C16.5 6 18 7.5 18 9.5C18 11.2 16.6 12.2 15.2 12.2C14 12.2 13.2 11.2 13.5 10"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Bốn góc mây của khung ngọc viền vàng. Đặt trong phần tử có class `jade-panel` và có `position`. */
export function JadeCorners() {
  return (['tl', 'tr', 'bl', 'br'] as const).map((position) => <CloudCorner key={position} position={position} />);
}

interface Mote {
  /** Chỗ bắt đầu bay lên, tính bằng phần trăm màn hình. */
  left: number;
  top: number;
  /** Đường kính, tính bằng pixel. */
  size: number;
  /** Số giây của một lượt bay, và số giây đã bay sẵn khi menu mở. */
  seconds: number;
  head: number;
  color: 'accent' | 'jade';
}

const MOTES: readonly Mote[] = [
  { left: 12, top: 75, size: 6, seconds: 11, head: 3, color: 'accent' },
  { left: 28, top: 85, size: 5, seconds: 13, head: 8, color: 'jade' },
  { left: 36, top: 55, size: 5, seconds: 11, head: 0, color: 'accent' },
  { left: 46, top: 70, size: 7, seconds: 10, head: 5, color: 'accent' },
  { left: 62, top: 82, size: 5, seconds: 14, head: 2, color: 'jade' },
  { left: 78, top: 65, size: 6, seconds: 12, head: 7, color: 'accent' },
  { left: 88, top: 78, size: 5, seconds: 15, head: 11, color: 'jade' },
];

/** Hạt linh khí trôi chậm trên hình nền của menu. Chỉ dùng CSS. */
export function TitleSpiritMotes() {
  return (
    <div className="spirit-motes" aria-hidden="true">
      {MOTES.map(({ left, top, size, seconds, head, color }) => (
        <span
          key={left}
          style={{
            left: `${left}%`,
            top: `${top}%`,
            animationDuration: `${seconds}s`,
            animationDelay: `${-head}s`,
            '--size': `${size}px`,
            '--mote': `var(--${color})`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}
