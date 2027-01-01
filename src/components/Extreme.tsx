/**
 * @file Giao diện Cực Cảnh: ấn sát ý (ảnh vẽ: huyết nhãn mở dần, bốc lửa khi đầy, vòng đếm giờ khi đang bật) và lớp phủ viền màn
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

/** Ảnh vẽ của ấn và chữ "Tử", tạo bằng scripts/build-extreme-art.py. */
const art = (name: string): string => `${import.meta.env.BASE_URL}assets/extreme/${name}.webp`;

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
          <clipPath id="extreme-clip"><circle r="39" /></clipPath>
          {/* Mắt mở lộ dần từ dưới lên theo sát ý. */}
          <clipPath id="extreme-level"><path className="extreme-blood" d="M-42 -40q10 -6 21 0t21 0t21 0t21 0V44H-42Z" /></clipPath>
        </defs>
        <image className="extreme-flames" href={art('flames')} x="-82" y="-83" width="164" height="164" />
        <g clipPath="url(#extreme-clip)">
          <image href={art('eye_dim')} x="-40" y="-40" width="80" height="80" />
          <image href={art('eye_open')} x="-40" y="-40" width="80" height="80" clipPath="url(#extreme-level)" />
          <path className="extreme-blood extreme-wave" d="M-42 -40q10 -6 21 0t21 0t21 0t21 0" />
        </g>
        <image href={art('ring')} x="-58" y="-58" width="116" height="116" />
        <circle r="37" className="extreme-ring" pathLength="1" transform="rotate(-90)" />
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

/** Chữ "Tử" kiểu thư pháp đập xuống giữa màn, mỗi lần bật một lần: ảnh vẽ mực đỏ có vết sét, sau lưng là chữ 死 mờ. */
function DeathWord({ bus }: Pick<ExtremeProps, 'bus'>) {
  // Lớp phủ gỡ ra khi hết Cực Cảnh, nên lần bật sau chữ lại hiện từ đầu.
  const [isShown, setShown] = useState(false);
  useEffect(() => bus.on('extreme:death', () => setShown(true)), [bus]);
  if (!isShown) return null;
  return (
    <svg className="death-word" viewBox="-150 -110 300 220">
      <text className="death-word-seal" y="8">死</text>
      <image href={art('death')} x="-135" y="-100" width="270" height="200" />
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
