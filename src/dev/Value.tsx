/**
 * @file Hiện một giá trị đọc từ code, tô màu theo loại và kèm ô màu nếu là mã màu.
 * Dùng bởi `HomeView` và `FileView`; phần tô màu do highlight.tsx lo.
 */
import { highlight } from './highlight';

const COLOR = /^(?:0x|['"]?#)([0-9a-f]{6})['"]?$/i;

/** Giá trị đọc từ code, tô màu theo loại và kèm ô màu nếu là mã màu. Object và mảng dài chỉ ghi là có nhiều giá trị. */
export function Value({ text }: { text: string }) {
  if (text === '{ … }' || text === '[ … ]') return <small>nhiều giá trị</small>;
  const color = COLOR.exec(text)?.[1];
  return (
    <code className="dev-value">
      {color && <span className="dev-swatch" style={{ background: `#${color}` }} />}
      {highlight(text)[0]}
    </code>
  );
}
