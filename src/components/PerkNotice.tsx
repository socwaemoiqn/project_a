/**
 * @file Bảng báo giữa màn hình khi tu luyện mở mốc đổi cách chơi (tầng 3, 6, 9). Phải bấm nút mới đóng.
 * Hiện ở menu và ở thôn cho mọi mốc đã đạt mà ô lưu chưa đánh dấu đã xem (`perksSeen`), nên bản lưu cũ cũng được báo một lần.
 * Đóng thì gửi `cmd:perks-seen`. `App` đặt bảng này; số liệu mốc ở src/data/cultivation.ts.
 */
import { useEffect, useState } from 'react';
import { CULTIVATION } from '../data/cultivation';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { perkStep } from '../engine/systems/Cultivation';
import { Dialog } from './Dialog';
import { PerkList } from './PerkList';

/** Vừa nâng bậc thì chờ chừng này mili giây cho hiệu ứng đột phá diễn xong rồi mới hiện. */
const RAISE_DELAY = 1400;

type Perk = (typeof CULTIVATION.perks)[number];

export function PerkNotice({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [pending, setPending] = useState<readonly Perk[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [shown, setShown] = useState<readonly Perk[]>([]);
  useEffect(() => bus.on('load:change', (load) => setIsLoading(load !== null), { replay: true }), [bus]);
  useEffect(() => bus.on('save:change', ({ slot, slots }) => {
    const save = slots[slot];
    setPending(save ? CULTIVATION.perks.filter(({ id }) => save.cultivation >= perkStep(id) && !save.perksSeen.includes(id)) : []);
  }, { replay: true }), [bus]);

  const key = pending.map(({ id }) => id).join();
  useEffect(() => {
    if (!key) {
      setShown([]);
      return;
    }
    // Đang xem bảng Nhân vật nghĩa là vừa bấm Tu luyện.
    const delay = document.querySelector('dialog.dialog[open]') ? RAISE_DELAY : 0;
    const timer = window.setTimeout(() => setShown(pending), delay);
    return () => window.clearTimeout(timer);
  }, [key]);

  if (isLoading || shown.length === 0) return null;
  const close = (): void => {
    setShown([]);
    bus.emit('cmd:perks-seen', { ids: shown.map(({ id }) => id) });
  };
  const text = strings.perks;
  return (
    <Dialog
      title={text.noticeTitle} closeLabel={strings.close} onClose={close} isLocked
      action={<button type="button" className="primary" onClick={close}>{text.confirm}</button>}
    >
      <div className="perk-notice">
        <p>{text.noticeText}</p>
        <PerkList strings={strings} perks={shown} isDetailed />
      </div>
    </Dialog>
  );
}
