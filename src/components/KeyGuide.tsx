/**
 * @file Bàn phím và chuột minh hoạ bấm thử được, cùng danh sách phím. Dùng ở mục Điều khiển của Cẩm Nang và tab Phím bấm trong Cài đặt.
 * Chữ lấy từ `controlList` và `padList`, nên luôn khớp với game. Dáng ở keys.css.
 */
import { useState } from 'react';
import type { Strings } from '../data/locale';
import './keys.css';

/** Phím trên bàn phím minh hoạ. `row` là dòng trong `controlList` nói về phím đó. */
const KEY_ROWS: readonly (readonly { label: string; row?: number; wide?: number }[])[] = [
  [{ label: 'Esc', row: 16 }, { label: '1', row: 12 }, { label: '2', row: 12 }, { label: '3', row: 12 }, { label: '4' }, { label: '5' }],
  [{ label: 'Tab', row: 15, wide: 1.5 }, { label: 'Q', row: 3 }, { label: 'W', row: 0 }, { label: 'E', row: 4 }, { label: 'R', row: 5 }, { label: 'T' }, { label: 'Y' }, { label: 'U', row: 4 }, { label: 'I', row: 6 }, { label: 'O', row: 5 }],
  [{ label: 'Caps', wide: 1.75 }, { label: 'A', row: 0 }, { label: 'S', row: 0 }, { label: 'D', row: 0 }, { label: 'F', row: 7 }, { label: 'G', row: 13 }, { label: 'H', row: 11 }, { label: 'J', row: 1 }, { label: 'K', row: 2 }, { label: 'L', row: 3 }],
  [{ label: 'Shift', row: 6, wide: 2.25 }, { label: 'Z' }, { label: 'X', row: 14 }, { label: 'C', row: 9 }, { label: 'V', row: 8 }, { label: 'B', row: 10 }, { label: 'N' }, { label: 'M' }],
  [{ label: 'Space', row: 3, wide: 6 }],
];
const MOUSE = [{ side: 'left', row: 1 }, { side: 'right', row: 2 }] as const;

export function KeyBoard({ strings }: { strings: Strings }) {
  const [row, setRow] = useState(0);
  const [keys, action] = strings.controlList[row] ?? strings.controlList[0];
  const pick = (next: number) => ({ onPointerEnter: () => setRow(next), onFocus: () => setRow(next), onClick: () => setRow(next) });
  return (
    <div className="wiki-controls">
      <div className="wiki-keyboard">
        {KEY_ROWS.map((line, index) => (
          <div key={index} className="wiki-keyrow">
            {line.map(({ label, row: target, wide = 1 }) => target === undefined
              ? <span key={label} className="wiki-key" style={{ flexGrow: wide }} aria-hidden="true">{label}</span>
              : <button key={label} type="button" className="wiki-key" style={{ flexGrow: wide }} data-on={target === row || undefined} {...pick(target)}>{label}</button>)}
          </div>
        ))}
      </div>
      <div className="wiki-mouse" aria-label={strings.wiki.mouse}>
        {MOUSE.map(({ side, row: target }) => (
          <button key={side} type="button" data-side={side} data-on={target === row || undefined} aria-label={strings.controlList[target]?.[0]} {...pick(target)} />
        ))}
        <span>{strings.wiki.mouse}</span>
      </div>
      <p className="wiki-keyinfo" aria-live="polite"><kbd key={keys}>{keys}</kbd><span>{action}</span></p>
      <small>{strings.wiki.keyHint}</small>
    </div>
  );
}

export function KeyList({ rows }: { rows: Strings['controlList'] }) {
  return (
    <dl className="wiki-keylist">
      {rows.map(([name, text]) => <div key={name}><dt><kbd>{name}</kbd></dt><dd>{text}</dd></div>)}
    </dl>
  );
}
