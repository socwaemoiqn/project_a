/**
 * @file Bảng "Đã nhận" giữa màn hình khi vào thôn: những thử thách được trao lúc mở ô lưu (ô lưu cũ đã đủ điều kiện), kèm phần thưởng.
 * Trước đó, nếu huyệt Thể Tu vừa bị gỡ do đổi giá (`bodyRefunded`) thì báo một lần.
 * Danh sách là `unseenChallenges` của ô lưu, nên tải lại trang vẫn còn. Đóng thì gửi `cmd:challenges-seen`. `App` đặt bảng này khi ở thôn.
 */
import { useEffect, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import { ChallengeNotice } from './ChallengeNotice';
import { Dialog } from './Dialog';

export function ChallengeClaimed({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [save, setSave] = useState<EngineEvents['save:change'] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [isRiteOn, setIsRiteOn] = useState(false);
  useEffect(() => bus.on('save:change', setSave, { replay: true }), [bus]);
  useEffect(() => bus.on('load:change', (load) => setIsLoading(load !== null), { replay: true }), [bus]);
  useEffect(() => bus.on('dialogue:change', (dialogue) => setIsTalking(dialogue !== null), { replay: true }), [bus]);
  useEffect(() => bus.on('tribulation:change', (rite) => setIsRiteOn(rite !== null), { replay: true }), [bus]);

  const unseen = save?.slots[save.slot]?.unseenChallenges ?? [];
  if (isLoading || isTalking || isRiteOn) return null;
  if (save?.slots[save.slot]?.bodyRefunded) {
    const seen = (): void => bus.emit('cmd:body-refund-seen', {});
    return (
      <Dialog
        title={strings.body.refundTitle} closeLabel={strings.close} onClose={seen} isLocked
        action={<button type="button" className="primary" onClick={seen}>{strings.challenges.claimedConfirm}</button>}
      >
        <p>{strings.body.refundText}</p>
      </Dialog>
    );
  }
  if (unseen.length === 0) return null;
  const close = (): void => bus.emit('cmd:challenges-seen', {});
  const text = strings.challenges;
  return (
    <Dialog
      title={text.claimedTitle} closeLabel={strings.close} onClose={close} isLocked
      action={<button type="button" className="primary" onClick={close}>{text.claimedConfirm}</button>}
    >
      <div className="challenge-claimed">
        <p>{text.claimedText}</p>
        <ChallengeNotice strings={strings} challenges={unseen} />
      </div>
    </Dialog>
  );
}
