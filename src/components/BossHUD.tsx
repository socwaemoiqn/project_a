import { useEffect, useRef, useState } from 'react';
import type { BossId } from '../data/enemies';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

interface BossHUDProps {
  bus: EventBus;
  strings: Strings;
}

/** Chữ báo boss giáng lâm, rồi thanh máu của boss ở giữa mép trên. */
export function BossHUD({ bus, strings }: BossHUDProps) {
  const [warning, setWarning] = useState<BossId | null>(null);
  const [boss, setBoss] = useState<EngineEvents['boss:change']>(null);
  const bar = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const subscriptions = [
      bus.on('boss:warning', ({ id }) => setWarning(id)),
      bus.on('boss:change', (event) => {
        setBoss(event);
        setWarning(null);
      }, { replay: true }),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [bus]);

  // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
  useEffect(() => {
    if (!boss) return;
    return bus.on('telemetry', ({ bossHp }) => {
      if (bar.current) bar.current.style.transform = `scaleX(${(bossHp / boss.maxHp).toFixed(4)})`;
      if (text.current) text.current.textContent = `${Math.ceil(bossHp)} / ${Math.ceil(boss.maxHp)}`;
    });
  }, [bus, boss]);

  return (
    <>
      <div role="alert">
        {warning && <p className="boss-warning">{strings.bosses[warning].warning}</p>}
      </div>
      {boss && (
        <section className="boss-bar" aria-label={strings.bosses[boss.id].name}>
          <h2>{strings.bosses[boss.id].name}</h2>
          <div className="boss-meter">
            <div ref={bar} className="boss-fill" />
            <span ref={text} className="xp-text" />
          </div>
        </section>
      )}
    </>
  );
}
