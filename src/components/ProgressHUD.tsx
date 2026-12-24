import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import { WEAPON_SLOTS, WEAPONS, type WeaponId } from '../data/weapons';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { formatTime } from './formatTime';
import { UpgradeIcon } from './weaponIcons';

interface ProgressHUDProps {
  bus: EventBus;
  strings: Strings;
}

const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** Cấp độ, thanh XP, đồng hồ và ô vũ khí cho màn hình cảm ứng. Máy tính ẩn cụm này, vì đã có `StageBar` và `BattleBar`. */
export function ProgressHUD({ bus, strings }: ProgressHUDProps) {
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const subscriptions = [
      bus.on('progress:change', setProgress, { replay: true }),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', ({ xp, xpNeeded, stageTime }) => {
        if (clock.current) clock.current.textContent = formatTime(stageTime);
        // `xpNeeded` bằng 0 là đã đạt cấp tối đa: thanh đầy, chữ do nhãn riêng hiện.
        if (bar.current) bar.current.style.transform = `scaleX(${xpNeeded > 0 ? (xp / xpNeeded).toFixed(3) : 1})`;
        if (text.current) text.current.textContent = xpNeeded > 0 ? `${xp} / ${xpNeeded}` : '';
      }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  // Vũ khí có trước đứng trước, ô chưa có để trống.
  const owned = progress ? WEAPON_IDS.filter((id) => progress.weapons[id] > 0) : [];
  return (
    <section className="progress-hud">
      <div className="xp-row">
        <span className="level-badge">{strings.level} {progress?.level ?? 1}</span>
        <div className="xp-meter">
          <div ref={bar} className="xp-fill" />
          <span ref={text} className="xp-text" />
          {progress?.isMaxLevel && <span className="xp-text">{strings.maxLevel}</span>}
        </div>
      </div>
      <span className="stage-timer" role="timer" aria-label={strings.time}><span ref={clock}>0:00</span></span>
      <ul className="weapon-slots" aria-label={strings.weaponSlots}>
        {Array.from({ length: WEAPON_SLOTS }, (_, slot) => {
          const id = owned[slot];
          if (!id || !progress) return <li key={slot} className="weapon-slot" />;
          const isEvolved = progress.weapons[id] > WEAPONS[id].levels.length;
          const { name } = isEvolved ? strings.evolutions[id] : strings.upgrades[id];
          return (
            <li key={slot} className="weapon-slot" data-weapon={id} data-evolved={isEvolved || undefined} title={name}>
              <UpgradeIcon id={id} />
              <span>{isEvolved ? '★' : progress.weapons[id]}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
