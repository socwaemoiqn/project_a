/**
 * @file Bảng nhỏ nổi trên một thẻ trong trận khi rê chuột hoặc focus vào nó: từng chỉ số, giá trị hiện tại và sau khi nhận.
 * `LevelUpModal`, `ChestModal` và `BoonModal` gắn `useCardForecast`; số liệu từ `forecastRows.ts`, kiểu ở `.card-forecast` trong global.css.
 */
import { useId, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import type { ForecastRow } from './forecastRows';

interface Shown {
  card: HTMLElement;
  rows: readonly ForecastRow[];
}

interface Headings {
  title: string;
  stat: string;
  from: string;
  to: string;
}

/** Khoảng cách tới thẻ và tới mép màn hình, tính bằng px. */
const GAP = 10;

/**
 * @returns `bind(rows)` để trải lên từng thẻ, và `popup` đặt ở đâu cũng được trong component.
 * Thẻ không đổi chỉ số nào thì truyền mảng rỗng, không hiện bảng.
 */
export function useCardForecast(headings: Headings) {
  const [shown, setShown] = useState<Shown | null>(null);
  const id = useId();
  const bind = (rows: readonly ForecastRow[]) => {
    const show = (event: PointerEvent<HTMLElement> | FocusEvent<HTMLElement>): void => {
      const card = event.currentTarget;
      setShown((last) => (rows.length === 0 ? null : last?.card === card ? last : { card, rows }));
    };
    const hide = (): void => setShown(null);
    // Thẻ hiện ra ngay dưới con trỏ đang đứng yên thì không có sự kiện đi vào, nên nhích chuột cũng tính.
    return { onPointerEnter: show, onPointerMove: show, onFocus: show, onPointerLeave: hide, onBlur: hide, 'aria-describedby': rows.length > 0 ? id : undefined };
  };
  // Thẻ bị gỡ (đổi thẻ, đóng bảng) thì không còn sự kiện rời chuột, nên tự ẩn.
  const popup = shown?.card.isConnected ? <Popup id={id} shown={shown} headings={headings} /> : null;
  return { bind, popup };
}

function Popup({ id, shown, headings }: { id: string; shown: Shown; headings: Headings }) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    // Bảng cũ đã rời cây thì thẻ cũng vậy, nên giấu đi thay vì đặt ở góc màn hình.
    element.hidden = !shown.card.isConnected;
    const card = shown.card.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = element;
    // Nổi phía trên thẻ; không đủ chỗ thì dính mép trên, đè lên phần hình của thẻ.
    element.style.left = `${Math.max(GAP, Math.min(window.innerWidth - width - GAP, card.left + (card.width - width) / 2))}px`;
    element.style.top = `${Math.max(GAP, card.top - height - GAP)}px`;
  });

  return createPortal(
    <div ref={box} id={id} className="card-forecast" role="tooltip">
      <p>{headings.title}</p>
      <table>
        <thead>
          <tr><th scope="col">{headings.stat}</th><th scope="col">{headings.from}</th><th scope="col">{headings.to}</th></tr>
        </thead>
        <tbody>
          {shown.rows.map(({ label, from, to, delta, tone, note }) => (
            <tr key={label} data-tone={tone}>
              <th scope="row">{label}{note && <small>{note}</small>}</th>
              <td>{from}</td>
              <td><b>{to}</b>{delta && <small>{delta}</small>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
    document.body,
  );
}
