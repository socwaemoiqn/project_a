import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, type Settings } from '../data/settings';
import type { EventBus } from '../engine/core/EventBus';

/** Cài đặt đang dùng. Muốn đổi thì gửi `cmd:settings`; engine kiểm tra, lưu rồi báo lại. */
export function useSettings(bus: EventBus): Readonly<Settings> {
  const [settings, setSettings] = useState<Readonly<Settings>>(DEFAULT_SETTINGS);
  useEffect(() => bus.on('settings:change', setSettings, { replay: true }), [bus]);
  return settings;
}
