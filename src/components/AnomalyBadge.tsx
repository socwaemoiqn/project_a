/**
 * @file Huy hiệu dị tượng trên HUD (biểu tượng và tên), trỏ vào hoặc focus thì xem lại luật. Không có dị tượng thì không hiện.
 * `StageBar` dùng cho máy có chuột, `ProgressHUD` dùng cho cảm ứng. Nghe `anomaly:change`. `AnomalyBanner` dùng lại `AnomalyIcon`.
 */
import { useEffect, useState } from 'react';
import type { AnomalyId } from '../data/anomalies';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';

export function AnomalyIcon({ id }: { id: AnomalyId }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="anomaly-icon">
      {id === 'bloodMoon' && (
        <>
          <circle cx="12" cy="12" r="9" fill="#d8262a" stroke="#ff9a7a" strokeWidth="1.2" />
          <circle cx="9" cy="9.5" r="2.2" fill="#8e1018" />
          <circle cx="14.5" cy="14.5" r="3" fill="#8e1018" />
          <circle cx="15.5" cy="8" r="1.2" fill="#8e1018" />
        </>
      )}
      {id === 'mist' && <path d="M3 7h11M7 11.5h14M3 16h12M9 20.5h9" fill="none" stroke="#d6eef2" strokeWidth="2.4" strokeLinecap="round" />}
      {id === 'thunder' && <path d="M13.5 1.5 5 13.5h5.5l-2 9L19 9.5h-6z" fill="#9fe8ff" stroke="#2a6f9c" strokeWidth="1.2" strokeLinejoin="round" />}
      {id === 'tide' && <path d="M12 2c4 5 6.5 8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 8 7 12 2zm-9 18c3-2 6 2 9 0s6-2 9 0" fill="#7dffd4" stroke="#1f8f72" strokeWidth="1.2" strokeLinecap="round" />}
    </svg>
  );
}

export function AnomalyBadge({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [id, setId] = useState<AnomalyId | null>(null);
  useEffect(() => bus.on('anomaly:change', (event) => setId(event.id), { replay: true }), [bus]);
  if (!id) return null;
  const { name, rule } = strings.anomalies[id];
  return (
    <span className="anomaly-badge" data-anomaly={id} tabIndex={0} aria-label={`${name}. ${rule}`}>
      <AnomalyIcon id={id} />
      <b>{name}</b>
      <span className="hint">{rule}</span>
    </span>
  );
}
