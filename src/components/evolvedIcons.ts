/**
 * @file Chiêu nào đang ở bản tiến hóa, để mọi ô icon đổi sang ảnh `<mã>_evolved`.
 * Nghe `evolved:change` của engine. `App` gắn một lần bằng `useEvolvedBridge`, `ActionIcon` đọc bằng `useIsEvolved`.
 */
import { useEffect, useSyncExternalStore } from 'react';
import type { EventBus } from '../engine/core/EventBus';

let evolved: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useEvolvedBridge(bus: EventBus): void {
  useEffect(() => bus.on('evolved:change', ({ spells }) => {
    evolved = new Set(spells);
    for (const listener of listeners) listener();
  }, { replay: true }), [bus]);
}

export const useIsEvolved = (id: string): boolean => useSyncExternalStore(subscribe, () => evolved.has(id));
