import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import { WEAPONS, type WeaponId } from '../data/weapons';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { UpgradeIcon } from './weaponIcons';

interface ProgressHUDProps {
  bus: EventBus;
  strings: Strings;
}

const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** Cấp độ, thanh XP và các ô vũ khí tự động ở giữa mép trên màn hình. */
export function ProgressHUD({ bus, strings }: ProgressHUDProps) {
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const subscriptions = [
      bus.on('progress:change', setProgress, { replay: true }),
      // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
      bus.on('telemetry', ({ xp, xpNeeded }) => {
        if (bar.current) bar.current.style.transform = `scaleX(${(xp / xpNeeded).toFixed(3)})`;
        if (text.current) text.current.textContent = `${xp} / ${xpNeeded}`;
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
        </div>
      </div>
      <ul className="weapon-slots" aria-label={strings.weaponSlots}>
        {WEAPON_IDS.map((_, slot) => {
          const id = owned[slot];
          if (!id || !progress) return <li key={slot} className="weapon-slot" />;
          return (
            <li key={slot} className="weapon-slot" data-weapon={id} title={strings.upgrades[id].name}>
              <UpgradeIcon id={id} />
              <span>{progress.weapons[id]}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
