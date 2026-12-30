/**
 * @file Báo dị tượng lúc vào trận: dải gọn một hàng (tên và luật) ngay dưới thanh ải, tự tắt sau `ANOMALY_BANNER_SECONDS`, không nhận chuột. Kèm quầng màu quanh mép màn hình suốt trận (đỏ lúc trăng máu).
 * Nghe `anomaly:change`; `turn` đổi là báo lại. `App` đặt trong HUD của trận. Huy hiệu xem lại luật là `AnomalyBadge`.
 */
import { useEffect, useState } from 'react';
import { ANOMALY_BANNER_SECONDS } from '../data/anomalies';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { AnomalyIcon } from './AnomalyBadge';

export function AnomalyBanner({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [shown, setShown] = useState<EngineEvents['anomaly:change'] | null>(null);
  const [isAnnounced, setIsAnnounced] = useState(false);

  useEffect(() => bus.on('anomaly:change', (event) => {
    setShown(event);
    setIsAnnounced(event.id !== null);
  }, { replay: true }), [bus]);

  useEffect(() => {
    if (!isAnnounced) return;
    const timer = window.setTimeout(() => setIsAnnounced(false), ANOMALY_BANNER_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [isAnnounced, shown]);

  if (!shown?.id) return null;
  const { name, rule } = strings.anomalies[shown.id];
  return (
    <>
      <div className="anomaly-tint" data-anomaly={shown.id} aria-hidden="true" />
      {isAnnounced && (
        <div key={shown.turn} className="anomaly-banner" data-anomaly={shown.id} role="status">
          <AnomalyIcon id={shown.id} />
          <strong>{name}</strong>
          <span>{rule}</span>
        </div>
      )}
    </>
  );
}
