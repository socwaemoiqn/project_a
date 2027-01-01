/**
 * @file Khung xem trước món ở đầu khung chi tiết: viền vàng, nền toả màu của món và một nhãn nhỏ ở đáy. Túi đồ và trang Ghép tinh dùng.
 * Dáng ở `.xianxia-preview-box` trong global.css. Số cấp vẽ trên hình Huyền Tinh được ẩn trong khung này, vì nhãn đã ghi.
 */
import type { CSSProperties, ReactNode } from 'react';

export function PreviewBox({ tint, badge, children }: { tint?: string; badge?: string; children: ReactNode }) {
  return (
    <div className="xianxia-preview-box" style={tint ? { '--tint': tint } as CSSProperties : undefined}>
      {children}
      {badge && <em>{badge}</em>}
    </div>
  );
}
