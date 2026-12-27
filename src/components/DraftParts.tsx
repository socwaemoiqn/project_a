/**
 * @file Phần dùng chung của các bảng chọn thẻ (`BoonModal`, `LevelUpModal`): tô nổi con số và tên phím trong một câu,
 * và huy hiệu hình thoi có trận đồ xoay phía sau. Hình dáng ở các class `.draft-*` trong global.css.
 */
import type { ReactNode } from 'react';

/** Con số (kèm dấu và %), và tên phím. Nhóm bắt được thành phần lẻ sau khi `split`. */
const HIGHLIGHT = /([+-]?\d+(?:[.,]\d+)?%?|(?<!\p{L})(?:Shift|[QER])(?!\p{L}))/gu;

export function highlight(text: string): ReactNode[] {
  return text.split(HIGHLIGHT).map((part, index) => (index % 2 === 0 ? part : <mark key={index} data-kind={/\d/.test(part) ? 'number' : 'key'}>{part}</mark>));
}

/** Huy hiệu của một thẻ: trận đồ mờ (hai vòng, hai tam giác, tám quẻ), rồi hình thoi chứa biểu tượng. */
export function DraftCrest({ children }: { children: ReactNode }) {
  return (
    <span className="draft-crest">
      <svg className="draft-array" viewBox="-60 -60 120 120" aria-hidden="true" stroke="currentColor">
        <circle r="57" strokeWidth="1.5" />
        <circle r="52" strokeWidth="0.75" strokeDasharray="2 4" />
        <circle r="38" strokeWidth="1" />
        <path strokeWidth="0.75" d="M0-38L26.9 26.9H-26.9zM0 38L-26.9-26.9H26.9z" />
        {Array.from({ length: 8 }, (_, index) => (
          <path key={index} transform={`rotate(${index * 45})`} strokeWidth="2" d={index % 2 === 0 ? 'M-7-49h14M-7-45h14M-7-41h14' : 'M-7-49h14M-7-45h5m4 0h5M-7-41h14'} />
        ))}
      </svg>
      <span className="draft-medal">{children}</span>
    </span>
  );
}

export const REROLL_PATH = 'M20 11a8 8 0 00-14-4L4 9m0-5v5h5M4 13a8 8 0 0014 4l2-2m0 5v-5h-5';
export const SKIP_PATH = 'M5 5l8 7-8 7zM14 5l8 7-8 7z';

/** Hình nhỏ đứng trước chữ của nút đổi thẻ, bỏ qua. */
export function ActionGlyph({ d }: { d: string }) {
  return (
    <svg className="draft-glyph" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor">
      <path d={d} />
    </svg>
  );
}
