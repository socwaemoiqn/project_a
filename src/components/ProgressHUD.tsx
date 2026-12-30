/**
 * @file Cấp độ, thanh XP, đồng hồ và các ô kỹ năng thường và mức bù Cơ Duyên cho màn hình cảm ứng.
 * Máy có chuột thì ẩn, vì đã có `StageBar` và `BattleBar`. Số liệu lấy từ `progress:change` và `telemetry`, số ô kỹ năng từ `loadout:change`.
 */
import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../data/locale';
import { SKILL_IDS, SKILLS } from '../data/skills';
import { BASE_SKILL_SLOTS } from '../data/unlocks';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { formatTime } from './formatTime';
import { AnomalyBadge } from './AnomalyBadge';
import { BoonBadge } from './BoonBadge';
import { TribulationBadge } from './TribulationBadge';
import { UpgradeIcon } from './upgradeIcons';

interface ProgressHUDProps {
  bus: EventBus;
  strings: Strings;
}


/** Cấp độ, thanh XP, đồng hồ và ô kỹ năng cho màn hình cảm ứng. Máy tính ẩn cụm này, vì đã có `StageBar` và `BattleBar`. */
export function ProgressHUD({ bus, strings }: ProgressHUDProps) {
  const [progress, setProgress] = useState<EngineEvents['progress:change'] | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const [slots, setSlots] = useState(BASE_SKILL_SLOTS);

  useEffect(() => {
    const subscriptions = [
      bus.on('progress:change', setProgress, { replay: true }),
      bus.on('loadout:change', (kit) => setSlots(kit.slots), { replay: true }),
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

  // Kỹ năng có trước đứng trước, ô chưa có để trống.
  const owned = progress ? SKILL_IDS.filter((id) => progress.skills[id] > 0) : [];
  return (
    <section className="progress-hud">
      <div className="xp-row">
        <span className="level-badge">{strings.level} {progress?.level ?? 1}</span>
        <AnomalyBadge bus={bus} strings={strings} />
        <TribulationBadge rank={progress?.pacts.length ?? 0} strings={strings} />
        <BoonBadge points={progress?.boonPoints ?? 0} strings={strings} />
        <div className="xp-meter">
          <div ref={bar} className="xp-fill" />
          <span ref={text} className="xp-text" />
          {progress?.isMaxLevel && <span className="xp-text">{strings.maxLevel}</span>}
        </div>
      </div>
      <span className="stage-timer" role="timer" aria-label={strings.time}><span ref={clock}>0:00</span></span>
      <ul className="skill-slots" aria-label={strings.skillSlots}>
        {Array.from({ length: slots }, (_, slot) => {
          const id = owned[slot];
          if (!id || !progress) return <li key={slot} className="skill-slot" />;
          const isUltimate = progress.skills[id] > SKILLS[id].levels.length;
          const { name } = isUltimate ? strings.ultimates[id] : strings.upgrades[id];
          return (
            <li key={slot} className="skill-slot" data-skill={id} data-ultimate={isUltimate || undefined} title={name}>
              <UpgradeIcon id={id} isUltimate={isUltimate} />
              <span>{isUltimate ? '★' : progress.skills[id]}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
