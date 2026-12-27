/**
 * @file Hạt ngọc bay từ ô "Đang có … Linh Thạch" lên viên châu của Tư Đồ Nam mỗi lần nâng bậc.
 * `CultivationPanel` đặt thẳng trong `.stage-panel`, vì `.stage-info` và `.stage-hero` cắt phần tràn. Số hạt và tốc độ ở `BREAKTHROUGH.motes`, đường bay là `stone-fly` trong global.css.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { BREAKTHROUGH } from '../data/breakthrough';
import { isMotionReduced, type Raise } from './useBreakthrough';

interface Burst {
  step: number;
  /** Chỗ bay ra và quãng đường, tính bằng pixel trong khung. */
  x: number;
  y: number;
  dx: number;
  dy: number;
}

interface StoneFlightProps {
  raise: Raise | null;
  from: RefObject<HTMLElement | null>;
  to: RefObject<HTMLElement | null>;
}

const { count, max, seconds, gap } = BREAKTHROUGH.motes;
/** Bấm dồn thì đợt cũ nhất nhường chỗ. */
const MAX_BURSTS = Math.floor(max / count);
const LIFETIME = (seconds + gap * count) * 1000;
const MOTES = Array.from({ length: count }, (_, index) => index);

const centerOf = (element: HTMLElement): { x: number; y: number } => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

export function StoneFlight({ raise, from, to }: StoneFlightProps) {
  const layer = useRef<HTMLDivElement>(null);
  const timers = useRef(new Set<number>());
  const [bursts, setBursts] = useState<readonly Burst[]>([]);

  useLayoutEffect(() => {
    if (!raise || !layer.current || !from.current || !to.current || isMotionReduced()) return;
    const { step } = raise;
    const { left, top } = layer.current.getBoundingClientRect();
    const start = centerOf(from.current);
    const end = centerOf(to.current);
    const burst: Burst = { step, x: start.x - left, y: start.y - top, dx: end.x - start.x, dy: end.y - start.y };
    setBursts((current) => [...current.filter((other) => other.step !== step), burst].slice(-MAX_BURSTS));
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setBursts((current) => current.filter((other) => other.step !== step));
    }, LIFETIME);
    timers.current.add(timer);
  }, [raise, from, to]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => window.clearTimeout(timer));
      pending.clear();
    };
  }, []);

  return (
    <div ref={layer} className="stone-flight" aria-hidden="true">
      {bursts.map(({ step, x, y, dx, dy }) => MOTES.map((index) => (
        <i
          key={`${step}-${index}`}
          style={{
            left: x, top: y, '--dx': `${dx}px`, '--dy': `${dy}px`,
            // Hai bên trái phải xen kẽ, để bốn hạt toả ra rồi chụm lại.
            '--sway': `${(index % 2 ? 1 : -1) * (18 + index * 12)}px`,
            animationDuration: `${seconds}s`, animationDelay: `${index * gap}s`,
          } as CSSProperties}
        />
      )))}
    </div>
  );
}
