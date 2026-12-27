/**
 * @file Theo dõi tu luyện cho bảng Nhân vật: cảnh giới hiện tại, và lần nâng vừa xong (`Raise`) để các phần của trang Tu luyện phát hiệu ứng đúng một lần.
 * `CharacterDialog` dùng rồi truyền xuống `RealmRoute`, `CultivationPanel` và `BreakthroughBanner`. Nhịp ở `BREAKTHROUGH` trong src/data/breakthrough.ts.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BREAKTHROUGH, type RaiseLevel } from '../data/breakthrough';
import { CULTIVATION_PHASES } from '../data/cultivation';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';

/** Một lần nâng vừa thành công. `step` tăng dần nên cũng là `key` của mọi hiệu ứng. */
export interface Raise {
  step: number;
  level: RaiseLevel;
}

type Cultivation = EngineEvents['cultivation:change'];

const levelOf = ({ next, phase }: Cultivation): RaiseLevel => (!next ? 3 : phase === CULTIVATION_PHASES[0] ? 2 : 1);

/** Người dùng tắt chuyển động. CSS tự lo phần của nó, còn chuyển động viết bằng JS thì phải hỏi ở đây. */
export const isMotionReduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True cho tới khi hết chừng này giây. Hẹn giờ thay vì đợi `animationend`, vì tắt chuyển động thì sự kiện đó không tới. */
export function useLifetime(seconds: number): boolean {
  const [isAlive, setIsAlive] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setIsAlive(false), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);
  return isAlive;
}

export function useBreakthrough(bus: EventBus): { cultivation: Cultivation | null; raise: Raise | null; clearRaise: () => void } {
  const [cultivation, setCultivation] = useState<Cultivation | null>(null);
  const [raise, setRaise] = useState<Raise | null>(null);
  /** Bậc đã thấy lần trước. Lần đầu nhận chỉ là giá trị có sẵn, không phải vừa nâng. */
  const seen = useRef<number | null>(null);

  useEffect(() => bus.on('cultivation:change', (state) => {
    setCultivation(state);
    if (seen.current !== null && state.step !== seen.current) {
      // Trainer cũng đổi được bậc, nhưng chỉ nút Tu luyện mới có hiệu ứng.
      setRaise(state.isRaise ? { step: state.step, level: levelOf(state) } : null);
    }
    seen.current = state.step;
  }, { replay: true }), [bus]);

  useEffect(() => {
    if (!raise) return;
    const timer = window.setTimeout(() => setRaise(null), BREAKTHROUGH.praise[raise.level] * 1000);
    return () => window.clearTimeout(timer);
  }, [raise]);

  const clearRaise = useCallback(() => setRaise(null), []);
  return { cultivation, raise, clearRaise };
}
