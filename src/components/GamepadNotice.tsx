/**
 * @file Biển nhỏ báo tay cầm vừa cắm hoặc rút, tự tắt sau vài giây. Nghe `gamepad:change`, không nhận chuột.
 * Kiểu ở `.pad-notice` trong `global.css`.
 */
import { useEffect, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

const SHOW_MS = 3500;

export function GamepadNotice({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [notice, setNotice] = useState<EngineEvents['gamepad:change'] | null>(null);
  useEffect(() => bus.on('gamepad:change', setNotice), [bus]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;
  return (
    <div className="pad-notice" role="status">
      <b>{notice.isConnected ? strings.padNotice.connected : strings.padNotice.disconnected}</b>
      {notice.isConnected && !notice.isStandard && <span>{strings.padNotice.nonStandard}</span>}
    </div>
  );
}
