/**
 * @file Hình trang trí của trang Thể Tu: đế trận pháp dưới chân thân người, dấu sao cạnh bảng tổng hiệu quả và dấu tích của huyệt đã khai mở.
 * Người dùng vẽ (CultivationAssets.jsx). Chỉ có SVG, cỡ và nhịp thở đặt ở `.meridian-*` trong global.css. Dùng ở `BodyTreePanel`.
 */
import type { SVGProps } from 'react';

/** Đặt được cả trong một SVG khác bằng `x`, `y`, `width`, `height`. */
export const MeridianFloorAura = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 260 80" fill="none" aria-hidden="true" {...props}>
    <defs>
      <radialGradient id="meridian-floor" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fde68a" stopOpacity="0.28" />
        <stop offset="60%" stopColor="#2bb88a" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="130" cy="40" rx="120" ry="34" fill="url(#meridian-floor)" />
    <ellipse cx="130" cy="40" rx="112" ry="30" stroke="#e2b453" strokeOpacity="0.55" strokeWidth="1.4" />
    <ellipse cx="130" cy="40" rx="92" ry="24" stroke="#fde68a" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="8 6" />
    <ellipse cx="130" cy="40" rx="64" ry="16" stroke="#34d399" strokeOpacity="0.35" strokeWidth="1" />
  </svg>
);

export const MeridianStatIcon = () => (
  <svg className="meridian-icon" viewBox="0 0 24 24" fill="none" stroke="#e2b453" strokeWidth="1.7" aria-hidden="true">
    <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="2.2" fill="#fde68a" />
  </svg>
);

export const NodeUnlockedCheckIcon = () => (
  <svg className="meridian-icon" viewBox="0 0 20 20" fill="none" stroke="#34d399" strokeWidth="2.2" aria-hidden="true">
    <path d="M4.5 10.5L8.2 14.2L15.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
