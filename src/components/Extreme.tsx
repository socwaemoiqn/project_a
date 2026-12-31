/**
 * @file Giao diện Cực Cảnh: ấn sát ý (huyết nhãn đầy dần, bốc lửa khi đầy, vòng đếm giờ khi đang bật) và lớp phủ viền màn
 * hình nổi sét đỏ. Ấn nằm trong `BattleBar`, lớp phủ trong `App`. Nghe `extreme:change` và `telemetry`; kiểu ở global.css.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { keepGameFocus } from './GameHUD';

interface ExtremeProps {
  bus: EventBus;
  strings: Strings;
}

function useExtreme(bus: EventBus): EngineEvents['extreme:change'] {
  const [extreme, setExtreme] = useState<EngineEvents['extreme:change']>({ state: 'locked', uses: 0 });
  useEffect(() => bus.on('extreme:change', setExtreme, { replay: true }), [bus]);
  return extreme;
}

/** Lưỡi lửa quanh ấn: góc (độ) và cỡ. */
const FLAMES = [[-78, 1], [-48, 0.8], [-20, 1.15], [8, 0.75], [34, 1.1], [62, 0.85], [88, 0.95], [-106, 0.8], [112, 0.7], [-134, 0.6], [138, 0.65]] as const;

/** Ấn sát ý tròn trên cụm kỹ năng. Bấm vào cũng bật được như phím V. */
export function ExtremeSeal({ bus, strings }: ExtremeProps) {
  const { state, uses } = useExtreme(bus);
  const root = useRef<HTMLButtonElement>(null);
  const percent = useRef<HTMLSpanElement>(null);

  // Giá trị liên tục ghi thẳng vào DOM.
  useEffect(() => bus.on('telemetry', ({ extreme }) => {
    root.current?.style.setProperty('--charge', extreme.toFixed(3));
    if (percent.current) percent.current.textContent = `${Math.floor(extreme * 100)}%`;
  }), [bus, state]);

  if (state === 'locked') return null;
  return (
    <button ref={root} type="button" className="extreme-seal" data-state={state} title={strings.extremeHint} aria-label={`${strings.extreme} ×${uses}. ${strings.extremeHint}`}
      onClick={() => bus.emit('cmd:extreme', {})} onMouseDown={keepGameFocus}>
      <svg viewBox="-70 -70 140 140" aria-hidden="true">
        <defs>
          <radialGradient id="extreme-disc"><stop offset="0" stopColor="#2a0710" /><stop offset="1" stopColor="#070103" /></radialGradient>
          <linearGradient id="extreme-blood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5560" /><stop offset=".35" stopColor="#c10d24" /><stop offset="1" stopColor="#4a0010" /></linearGradient>
          <clipPath id="extreme-clip"><circle r="36" /></clipPath>
        </defs>
        <g className="extreme-flames">
          {FLAMES.map(([angle, size]) => (
            <path key={angle} transform={`rotate(${angle}) translate(0 -42) scale(${size})`} d="M-9 2C-10 -9 -1 -11 0 -26C5 -15 12 -10 9 2Z" />
          ))}
        </g>
        <circle r="46" className="extreme-rim" />
        <circle r="36" fill="url(#extreme-disc)" />
        <g clipPath="url(#extreme-clip)">
          <g className="extreme-blood">
            <path d="M-40 -36q10 -6 20 0t20 0t20 0t20 0V46H-40Z" fill="url(#extreme-blood)" />
          </g>
        </g>
        <path className="extreme-eye" d="M-29 0Q-12 -19 0 -19T29 0Q12 19 0 19T-29 0Z" />
        <path className="extreme-pupil" d="M0 -15Q8 0 0 15Q-8 0 0 -15Z" />
        <circle r="41" className="extreme-ring-track" />
        <circle r="41" className="extreme-ring" pathLength="1" transform="rotate(-90)" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => <path key={angle} className="extreme-stud" transform={`rotate(${angle}) translate(0 -46)`} d="M0 -6L4 0L0 4L-4 0Z" />)}
      </svg>
      <span className="extreme-label">
        <b>{state === 'charging' ? strings.extremeMeter : strings.extreme}</b>
        {state === 'charging' && <span ref={percent}>0%</span>}
        {state === 'ready' && <kbd>V</kbd>}
        <i className="extreme-uses">×{uses}</i>
      </span>
    </button>
  );
}

/** Tia sét ở bốn mép màn hình, theo phần trăm khung. */
const EDGE_BOLTS = [
  'M0 8L3 17L1 22L4 34L2 39L3 52', 'M0 58L4 66L1 71L3 83L0 92', 'M100 6L96 15L99 21L95 30L98 44', 'M100 52L97 61L99 68L95 79L98 95',
  'M12 0L18 5L22 2L31 6L36 1', 'M62 0L69 6L73 2L84 5L90 0', 'M8 100L15 95L19 98L28 94', 'M70 100L77 94L82 97L93 95',
];

/** Chữ "Tử" kiểu thư pháp đập xuống giữa màn mỗi đợt sét: nét mực đỏ viền đen, sau lưng là chữ 死 mờ. */
function DeathWord({ bus }: Pick<ExtremeProps, 'bus'>) {
  const [cast, setCast] = useState<{ turn: number; isFirst: boolean } | null>(null);
  useEffect(() => {
    let turn = 0;
    return bus.on('extreme:death', ({ isFirst }) => setCast({ turn: ++turn, isFirst }));
  }, [bus]);
  if (!cast) return null;
  // `key` đổi theo lượt nên animation chạy lại từ đầu.
  return (
    <svg key={cast.turn} className={cast.isFirst ? 'death-word' : 'death-word death-word-small'} viewBox="-150 -110 300 220">
      <defs>
        <filter id="death-brush" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045 0.09" numOctaves="3" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="11" />
        </filter>
      </defs>
      <text className="death-word-seal" y="8">死</text>
      <g filter="url(#death-brush)">
        <path className="death-word-slash" d="M-138 58Q-20 8 140 -62Q30 14 -132 70Z" />
        <text className="death-word-ink" y="4">Tử</text>
      </g>
    </svg>
  );
}

/** Lớp phủ lúc đang Cực Cảnh: chớp một cái rồi viền màn hình đỏ sẫm, sét chạy quanh mép. */
export function ExtremeScreen({ bus }: Pick<ExtremeProps, 'bus'>) {
  const { state } = useExtreme(bus);
  if (state !== 'active') return null;
  return (
    <div className="combat-overlay extreme-screen" aria-hidden="true">
      <DeathWord bus={bus} />
      <span className="extreme-vignette" />
      <span className="extreme-flash" />
      <svg className="extreme-bolts" viewBox="0 0 100 100" preserveAspectRatio="none">
        {EDGE_BOLTS.map((path, index) => <path key={path} d={path} style={{ animationDelay: `${(index * 0.13) % 0.5}s` }} />)}
      </svg>
    </div>
  );
}
