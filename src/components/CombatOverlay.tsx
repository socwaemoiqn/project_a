/**
 * @file Báo hiệu trong trận: chữ báo đợt mới, mũi tên chỉ hướng quái ngoài khung hình và viền đỏ khi máu thấp.
 * Hướng quái do `OffscreenTracker` gom và gửi qua sự kiện `indicators`; số mũi tên phải bằng `INDICATOR_SECTORS` ở đó.
 */
import { useEffect, useRef, useState } from 'react';
import { LOW_HP_RATIO } from '../data/characterConfig';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';

interface CombatOverlayProps {
  bus: EventBus;
  strings: Strings;
}

/** Bằng `INDICATOR_SECTORS` của engine. */
const ARROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
/** Mũi tên nằm trên một elip quanh giữa màn hình, đủ hẹp để không bị các panel che. Nửa dưới thấp hơn vì có `BattleBar`. */
const ORBIT = { x: 33, up: 38, down: 24 } as const;
/** Đông chừng này con thì mũi tên to hết cỡ. */
const FULL_COUNT = 20;

/** Báo hiệu trong trận: chữ báo đợt mới, mũi tên chỉ quái ngoài khung hình và viền đỏ khi máu thấp. */
export function CombatOverlay({ bus, strings }: CombatOverlayProps) {
  const [wave, setWave] = useState(0);
  const [isLowHp, setIsLowHp] = useState(false);
  const arrows = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const replay = { replay: true };
    const subscriptions = [
      bus.on('horde:change', (event) => setWave(event.wave), replay),
      bus.on('hp:change', ({ hp, maxHp }) => setIsLowHp(hp / maxHp <= LOW_HP_RATIO), replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('indicators', ({ angles, counts }) => {
        arrows.current.forEach((arrow, i) => {
          if (!arrow) return;
          const count = counts[i];
          arrow.style.opacity = count > 0 ? '1' : '0';
          if (count === 0) return;
          const x = (Math.cos(angles[i]) * ORBIT.x).toFixed(2);
          const sin = Math.sin(angles[i]);
          const y = (sin * (sin > 0 ? ORBIT.down : ORBIT.up)).toFixed(2);
          const scale = (0.7 + 0.6 * Math.min(1, count / FULL_COUNT)).toFixed(2);
          arrow.style.transform = `translate(${x}vw, ${y}vh) rotate(${angles[i].toFixed(3)}rad) scale(${scale})`;
        });
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  return (
    <div className="combat-overlay">
      <div className="low-hp" data-active={isLowHp} />
      <div aria-hidden="true">
        {ARROWS.map((i) => (
          <span key={i} ref={(element) => { arrows.current[i] = element; }} className="enemy-arrow" />
        ))}
      </div>
      {/* `key` đổi theo đợt nên animation chạy lại từ đầu. */}
      <div role="status">
        {wave > 0 && <p key={wave} className="wave-banner">{strings.wave} {wave}</p>}
      </div>
    </div>
  );
}
