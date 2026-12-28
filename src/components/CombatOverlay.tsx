/**
 * @file Báo hiệu trong trận: chữ báo đợt mới và tinh anh, mũi tên chỉ hướng quái, tinh anh, rương và sự kiện ngoài khung hình, viền đỏ khi máu thấp.
 * Hướng quái do `OffscreenTracker` gom và gửi qua sự kiện `indicators`; số mũi tên phải bằng `INDICATOR_SECTORS` ở đó.
 */
import { useEffect, useRef, useState } from 'react';
import { LOW_HP_RATIO } from '../data/characterConfig';
import type { ChampionId } from '../data/champions';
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

/** Đặt mũi tên theo góc trên màn hình. `reach` là phần của `ORBIT`. */
function pointArrow(arrow: HTMLElement, angle: number, scale: number, reach = 1): void {
  const x = (Math.cos(angle) * ORBIT.x * reach).toFixed(2);
  const sin = Math.sin(angle);
  const y = (sin * (sin > 0 ? ORBIT.down : ORBIT.up) * reach).toFixed(2);
  arrow.style.transform = `translate(${x}vw, ${y}vh) rotate(${angle.toFixed(3)}rad) scale(${scale.toFixed(2)})`;
}

/** Mũi tên riêng của tinh anh, rương và sự kiện, nằm trong vòng mũi tên thường để không đè lên nhau. NaN là ẩn. */
function pointMark(arrow: HTMLElement | null, angle: number): void {
  if (!arrow) return;
  const isShown = !Number.isNaN(angle);
  arrow.style.opacity = isShown ? '1' : '0';
  if (isShown) pointArrow(arrow, angle, 1.25, 0.84);
}

/** Báo hiệu trong trận: chữ báo đợt mới, mũi tên chỉ quái ngoài khung hình và viền đỏ khi máu thấp. */
export function CombatOverlay({ bus, strings }: CombatOverlayProps) {
  const [wave, setWave] = useState(0);
  const [champion, setChampion] = useState<{ id: ChampionId; turn: number } | null>(null);
  const [isLowHp, setIsLowHp] = useState(false);
  const arrows = useRef<(HTMLSpanElement | null)[]>([]);
  const championArrow = useRef<HTMLSpanElement>(null);
  const chestArrow = useRef<HTMLSpanElement>(null);
  const eventArrow = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const replay = { replay: true };
    const subscriptions = [
      bus.on('horde:change', (event) => {
        setWave(event.wave);
        // Ván vừa được đặt lại.
        if (event.wave === 0) setChampion(null);
      }, replay),
      bus.on('champion:appeared', ({ id }) => setChampion((last) => ({ id, turn: (last?.turn ?? 0) + 1 }))),
      bus.on('hp:change', ({ hp, maxHp }) => setIsLowHp(hp / maxHp <= LOW_HP_RATIO), replay),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('indicators', ({ angles, counts, championAngle, chestAngle, eventAngle }) => {
        arrows.current.forEach((arrow, i) => {
          if (!arrow) return;
          const count = counts[i];
          arrow.style.opacity = count > 0 ? '1' : '0';
          if (count === 0) return;
          pointArrow(arrow, angles[i], 0.7 + 0.6 * Math.min(1, count / FULL_COUNT));
        });
        pointMark(championArrow.current, championAngle);
        pointMark(chestArrow.current, chestAngle);
        pointMark(eventArrow.current, eventAngle);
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
        <span ref={championArrow} className="enemy-arrow" data-mark="champion" />
        <span ref={chestArrow} className="enemy-arrow" data-mark="chest" />
        <span ref={eventArrow} className="enemy-arrow" data-mark="encounter" />
      </div>
      {/* `key` đổi theo đợt nên animation chạy lại từ đầu. */}
      <div role="status">
        {wave > 0 && <p key={wave} className="wave-banner">{strings.wave} {wave}</p>}
        {champion && <p key={`champion-${champion.turn}`} className="wave-banner champion-banner">{strings.champions[champion.id]} {strings.championAppears}</p>}
      </div>
    </div>
  );
}
