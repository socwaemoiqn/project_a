/**
 * @file Bản đồ lớn trong bảng Chọn Ải: núi, đường đi qua năm chương, các chương và khu Luyện tập. Chương chưa có ải thì hiện ổ khoá.
 * Chuyển động chỉ dùng `transform` và `opacity`: đốm sáng trôi dọc đường đi, núi lệch nhẹ theo chuột, vòng sáng ở chương đang xem.
 * Chỗ đặt các chương ở regions.ts, hình dáng ở .world-map trong global.css. `StageDialog` dùng nó.
 */
import { useEffect, useRef, type PointerEvent } from 'react';
import type { Strings } from '../data/locale';
import { CHAPTER_IDS, REGION_IDS, REGIONS, stagesIn, type RegionId } from '../data/regions';
import { LockIcon } from './TitleAssets';

interface WorldMapProps {
  strings: Strings;
  region: RegionId;
  onSelect: (region: RegionId) => void;
}

/** Dãy núi gần lệch tối đa chừng này pixel theo chuột, dãy xa lệch một nửa. */
const PARALLAX = 4;
const MOTE_COUNT = 3;
/** Một đốm sáng đi từ chương đầu tới chương cuối trong chừng này giây. */
const MOTE_SECONDS = 12;
/** Số điểm lấy trên mỗi đoạn đường giữa hai chương. */
const STEPS = 12;

const STOPS = CHAPTER_IDS.map((id) => REGIONS[id]);

/** Đường đi qua các chương, theo hệ toạ độ 0..100 của bản đồ. */
const ROUTE = STOPS.map(({ x, y }, index) => {
  if (index === 0) return `M${x} ${y}`;
  const from = STOPS[index - 1];
  const middle = (from.x + x) / 2;
  return `C${middle} ${from.y} ${middle} ${y} ${x} ${y}`;
}).join('');

/** Đường đi của đốm sáng, trùng với `ROUTE`. Đốm sáng nằm trong một lớp to bằng bản đồ, nên phần trăm ở đây là phần trăm của bản đồ. */
const MOTE_FRAMES: Keyframe[] = STOPS.slice(1).flatMap((to, index) => {
  const from = STOPS[index];
  const middle = (from.x + to.x) / 2;
  return Array.from({ length: index === STOPS.length - 2 ? STEPS + 1 : STEPS }, (_, step) => {
    const t = step / STEPS;
    const u = 1 - t;
    const x = u ** 3 * from.x + 3 * u * t * middle + t ** 3 * to.x;
    const y = (u ** 3 + 3 * u * u * t) * from.y + (3 * u * t * t + t ** 3) * to.y;
    return { transform: `translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)` };
  });
});

const isMotionReduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function WorldMap({ strings, region, onSelect }: WorldMapProps) {
  const far = useRef<SVGSVGElement>(null);
  const near = useRef<SVGSVGElement>(null);
  const motes = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isMotionReduced()) return;
    const timing = { duration: MOTE_SECONDS * 1000, iterations: Infinity };
    const animations = [...(motes.current?.children ?? [])].flatMap((mote, index) => {
      const delay = -(index / MOTE_COUNT) * timing.duration;
      return [
        mote.animate(MOTE_FRAMES, { ...timing, delay }),
        mote.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], { ...timing, delay }),
      ];
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, []);

  /** Ghi thẳng vào DOM, không render lại theo chuột. */
  const shift = (x: number, y: number): void => {
    for (const [layer, amount] of [[far, PARALLAX / 2], [near, PARALLAX]] as const) {
      if (layer.current) layer.current.style.transform = `translate3d(${(x * amount).toFixed(1)}px, ${(y * amount).toFixed(1)}px, 0)`;
    }
  };
  const follow = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.pointerType !== 'mouse' || isMotionReduced()) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    shift(1 - ((event.clientX - left) / width) * 2, 1 - ((event.clientY - top) / height) * 2);
  };

  return (
    <div className="world-map" role="group" aria-label={strings.worldMap} onPointerMove={follow} onPointerLeave={() => shift(0, 0)}>
      <svg ref={far} className="world-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="world-far" d="M0 52 9 34 15 44 25 18 34 42 43 26 52 45 62 20 73 44 82 28 90 42 100 24V100H0Z" />
      </svg>
      <svg ref={near} className="world-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="world-near" d="M0 82 8 66 17 79 27 58 38 80 48 68 59 84 70 60 81 81 90 68 100 80V100H0Z" />
        <path className="world-mist" d="M0 78C16 70 30 86 50 78S84 70 100 78V88C84 82 68 94 50 88S16 82 0 88Z" />
      </svg>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="world-route" d={ROUTE} vectorEffect="non-scaling-stroke" />
      </svg>
      <div ref={motes} className="world-motes" aria-hidden="true">{Array.from({ length: MOTE_COUNT }, (_, index) => <i key={index} />)}</div>
      {REGION_IDS.map((id) => {
        const isEmpty = stagesIn(id).length === 0;
        const chapter = CHAPTER_IDS.indexOf(id) + 1;
        return (
          <button
            key={id}
            type="button"
            className="world-region"
            data-region={id}
            data-empty={isEmpty || undefined}
            aria-pressed={region === id}
            style={{ left: `${REGIONS[id].x}%`, top: `${REGIONS[id].y}%` }}
            onClick={() => onSelect(id)}
          >
            <i aria-hidden="true">{chapter > 0 ? chapter : '✦'}</i>
            <span>{strings.regions[id].name}</span>
            {isEmpty && <><LockIcon label={strings.comingSoon} /><span className="hint" aria-hidden="true">{strings.comingSoon}</span></>}
          </button>
        );
      })}
    </div>
  );
}
