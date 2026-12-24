/**
 * @file Tô màu comment, chuỗi, từ khoá và số trong mã nguồn hiện ở trang dev, bằng regex.
 * Dùng bởi `FileView` và `Value`. Màu nằm trong dev.css.
 */
import type { ReactNode } from 'react';

const KEYWORDS =
  'abstract|as|async|await|break|case|catch|class|const|continue|default|else|export|extends|false|finally|for|from|function|get|if|implements|import|in|interface|let|new|null|of|private|protected|public|readonly|return|set|static|super|switch|this|throw|true|try|type|typeof|undefined|void|while|yield';

/** Thứ tự nhóm: comment, chuỗi, từ khoá, số. Trùng với thứ tự trong `CLASSES`. */
const TOKEN = new RegExp(
  [
    String.raw`(\/\*[\s\S]*?\*\/|\/\/[^\n]*)`,
    String.raw`('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\`(?:\\.|[^\`\\])*\`)`,
    String.raw`(?<![\w$.-])(${KEYWORDS})(?![\w$-]|: )`,
    String.raw`(?<![\w$#])(0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?)`,
  ].join('|'),
  'g',
);
const CLASSES = ['dev-comment', 'dev-string', 'dev-keyword', 'dev-number'];

/**
 * Tách mã nguồn thành từng dòng đã tô màu. Chỉ dựa vào regex nên biểu thức chính quy có dấu nháy
 * có thể bị tô sai, nhưng nội dung chữ luôn giữ nguyên.
 */
export function highlight(source: string): ReactNode[][] {
  const lines: ReactNode[][] = [[]];
  const push = (text: string, className?: string): void => {
    text.split('\n').forEach((part, index) => {
      if (index > 0) lines.push([]);
      const line = lines[lines.length - 1];
      if (part) line.push(className ? <span key={line.length} className={className}>{part}</span> : part);
    });
  };

  let end = 0;
  for (const match of source.matchAll(TOKEN)) {
    push(source.slice(end, match.index));
    push(match[0], CLASSES[match.slice(1).findIndex((group) => group !== undefined)]);
    end = match.index + match[0].length;
  }
  push(source.slice(end));
  return lines;
}
