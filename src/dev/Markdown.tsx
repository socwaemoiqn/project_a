/**
 * @file Vẽ Markdown cho kế hoạch, nhật ký và JSDoc trong trang dev.
 * Chỉ hiểu cú pháp mà tài liệu của dự án đang dùng. Dùng bởi `FileView`, `HomeView` và `ChangelogView`.
 */
import type { ReactNode } from 'react';
import { linkTo } from './links';

const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;
const HEADING = /^(#{1,4}) (.+)/;
const ITEM = /^(?:-|(\d+)\.) (?:\[([ xX])\] )?(.+)/;

/** Đổi link tương đối trong tài liệu thành địa chỉ của trang dev. */
function resolveLink(file: string, target: string): string {
  if (/^https?:/.test(target)) return target;
  const { pathname } = new URL(target, `http://dev/${file}`);
  return linkTo(decodeURI(pathname.slice(1)));
}

/** Vẽ chữ đậm, `code` và link trong một dòng. Dùng được cả cho JSDoc. */
export function inline(text: string, file: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, bold, code, label, target] = match;
    parts.push(text.slice(end, match.index));
    if (bold) parts.push(<strong key={match.index}>{inline(bold, file)}</strong>);
    else if (code) parts.push(<code key={match.index}>{code}</code>);
    else parts.push(<a key={match.index} href={resolveLink(file, target)}>{label}</a>);
    end = match.index + whole.length;
  }
  parts.push(text.slice(end));
  return parts;
}

const cells = (row: string): string[] => row.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());

interface MarkdownProps {
  file: string;
  text: string;
  /** Dòng cần làm nổi, đếm từ 1. */
  line: number;
}

/** Vẽ phần Markdown mà tài liệu của dự án đang dùng: tiêu đề, đoạn văn, danh sách một cấp, checklist, trích dẫn và bảng. */
export function Markdown({ file, text, line }: MarkdownProps) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  const mark = (index: number): true | undefined => index + 1 === line || undefined;
  /** Lấy các dòng liền nhau cùng loại, bắt đầu tại `from`. */
  const takeWhile = (from: number, test: (row: string) => boolean): string[] => {
    let to = from;
    while (to < lines.length && test(lines[to])) to++;
    return lines.slice(from, to);
  };

  let i = 0;
  while (i < lines.length) {
    const start = i;
    const row = lines[i];
    const heading = HEADING.exec(row);
    if (!row.trim()) {
      i++;
    } else if (heading) {
      const Tag = `h${heading[1].length}` as 'h1' | 'h2' | 'h3' | 'h4';
      blocks.push(<Tag key={start} aria-current={mark(start)}>{inline(heading[2], file)}</Tag>);
      i++;
    } else if (row.startsWith('|')) {
      const rows = takeWhile(i, (next) => next.startsWith('|'));
      i += rows.length;
      blocks.push(
        <div className="dev-table dev-card" key={start}>
          <table>
            <thead><tr>{cells(rows[0]).map((cell, x) => <th key={x}>{inline(cell, file)}</th>)}</tr></thead>
            <tbody>
              {/* Dòng thứ hai là dòng kẻ `| --- |`. */}
              {rows.slice(2).map((cellRow, y) => (
                <tr key={y} aria-current={mark(start + 2 + y)}>
                  {cells(cellRow).map((cell, x) => <td key={x}>{inline(cell, file)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (ITEM.test(row)) {
      const List = /^\d/.test(row) ? 'ol' : 'ul';
      const rows = takeWhile(i, (next) => ITEM.test(next) && /^\d/.test(next) === /^\d/.test(row));
      i += rows.length;
      blocks.push(
        <List key={start}>
          {rows.map((item, y) => {
            const [, , check, content] = ITEM.exec(item) ?? [];
            return (
              <li key={y} className={check && 'dev-check'} aria-current={mark(start + y)}>
                {check && <input type="checkbox" checked={check !== ' '} disabled aria-label={check === ' ' ? 'Chưa xong' : 'Đã xong'} />}
                <span>{inline(content, file)}</span>
              </li>
            );
          })}
        </List>,
      );
    } else if (row.startsWith('>')) {
      const rows = takeWhile(i, (next) => next.startsWith('>'));
      i += rows.length;
      blocks.push(<blockquote key={start} aria-current={mark(start)}>{inline(rows.map((next) => next.slice(1).trim()).join(' '), file)}</blockquote>);
    } else {
      blocks.push(<p key={start} aria-current={mark(start)}>{inline(row, file)}</p>);
      i++;
    }
  }
  return blocks;
}
