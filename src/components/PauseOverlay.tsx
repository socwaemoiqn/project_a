/**
 * @file Nút và bảng tạm dừng: tiếp tục, chơi lại, về thôn (hỏi lại, giữ Linh Thạch như khi thua), về màn hình chính, mở cài đặt, bảng xếp hạng và bảng chỉ số (cũng mở được bằng Tab). Tự dừng khi rời cửa sổ hoặc đổi tab. Tay cầm: nút Menu tạm dừng, nút View mở bảng chỉ số, rút tay cầm đang dùng thì tự dừng.
 * Gửi `cmd:pause` cho engine và hiện theo `pause:change`; luật tạm dừng nằm ở `RunFlow`.
 */
import { useCallback, useEffect, useState } from 'react';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import { Dialog } from './Dialog';
import { keepGameFocus } from './GameHUD';
import { LeaderboardDialog, useHasLeaderboard } from './LeaderboardDialog';
import { SettingsDialog } from './SettingsDialog';
import { StatsDialog } from './StatsDialog';
import { JadeCorners } from './TitleAssets';

interface PauseOverlayProps {
  bus: EventBus;
  strings: Strings;
  /** Ở thôn không có ván nào, nên không có bảng chỉ số và nút chơi lại. */
  isInVillage: boolean;
}

/** Hộp thoại đang mở. `quickStats` là bảng chỉ số mở thẳng từ trận bằng Tab, đóng lại thì chơi tiếp luôn. */
type OpenDialog = 'settings' | 'stats' | 'quickStats' | 'leave' | 'ranking' | null;

/**
 * Tạm dừng bằng phím Esc, nút ở góc phải trên, hoặc tự động khi rời cửa sổ (trừ trận chơi chung, trận đó cũng không có nút Chơi lại). Lúc đang chọn công pháp thì engine bỏ qua
 * lệnh dừng, vì game đã đứng yên. Chỉ mount khi đang trong ván hoặc ở thôn. Các panel bên cạnh vẫn bấm được khi đang dừng.
 */
export function PauseOverlay({ bus, strings, isInVillage }: PauseOverlayProps) {
  const [isPaused, setIsPaused] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const hasLeaderboard = useHasLeaderboard(bus);
  const [isCoop, setCoop] = useState(false);
  useEffect(() => bus.on('coop:change', ({ status }) => setCoop(status === 'playing' || status === 'ended'), { replay: true }), [bus]);
  const closeStats = useCallback(() => {
    if (dialog === 'quickStats') bus.emit('cmd:pause', { isPaused: false });
    setDialog(null);
  }, [bus, dialog]);

  useEffect(() => bus.on('pause:change', (event) => {
    setIsPaused(event.isPaused);
    if (!event.isPaused) setDialog(null);
  }, { replay: true }), [bus]);

  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    const pause = (): void => bus.emit('cmd:pause', { isPaused: true });
    /** @returns false khi engine không cho dừng lúc này */
    const openStats = (): boolean => {
      let isAccepted = false;
      const off = bus.on('pause:change', (change) => { isAccepted = change.isPaused; });
      pause();
      off();
      // Đang chọn thẻ hoặc mở rương thì engine không dừng, và Tab được trả lại cho bảng đó.
      if (!isAccepted) return false;
      setDialog('quickStats');
      return true;
    };
    const flip = (): void => bus.emit('cmd:pause', { isPaused: !isPaused });
    // Trận chơi chung không tự dừng khi rời cửa sổ, để bạn chơi không thấy mình đứng im.
    const autoPause = (): void => { if (!isCoop) pause(); };
    const onKeyDown = (event: KeyboardEvent): void => {
      // Trong bảng tạm dừng, Tab vẫn dùng để chuyển nút.
      const isStatsKey = event.code === 'Tab' && !isPaused && !event.repeat && !event.altKey && !event.ctrlKey;
      if (isStatsKey && !isInVillage && openStats()) event.preventDefault();
      if (event.code !== 'Escape' || event.repeat) return;
      event.preventDefault();
      flip();
    };
    const offPress = bus.on('gamepad:press', ({ action }) => {
      // Đang mở một bảng ở thôn hay trong trận thì nút B đóng bảng đó trước, không chồng thêm tạm dừng.
      if (!isPaused && document.querySelector('dialog[open]')) return;
      if (action === 'pause') flip();
      else if (action === 'stats' && !isInVillage) {
        if (isPaused) flip();
        else openStats();
      }
    });
    const offPad = bus.on('gamepad:change', ({ wasInUse }) => {
      if (wasInUse) autoPause();
    });
    window.addEventListener('keydown', onKeyDown, { signal });
    window.addEventListener('blur', autoPause, { signal });
    document.addEventListener('visibilitychange', () => document.hidden && autoPause(), { signal });
    return () => {
      abort.abort();
      offPress();
      offPad();
    };
  }, [bus, isPaused, isInVillage, isCoop]);

  const toggle = (): void => bus.emit('cmd:pause', { isPaused: !isPaused });
  return (
    <>
      <button
        type="button"
        className="pause-button"
        aria-label={isPaused ? strings.resume : strings.pause}
        onMouseDown={keepGameFocus}
        onClick={toggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={isPaused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} />
        </svg>
      </button>
      {isPaused && dialog === 'quickStats' && <StatsDialog bus={bus} strings={strings} onClose={closeStats} />}
      {isPaused && dialog !== 'quickStats' && (
        <div className="pause-overlay">
          <section className="pause-card jade-panel" role="dialog" aria-labelledby="pause-title">
            <h1 id="pause-title">{strings.paused}</h1>
            <button type="button" className="primary" autoFocus onClick={toggle}>{strings.resume}</button>
            {!isInVillage && <button type="button" onClick={() => setDialog('stats')}>{strings.stats}</button>}
            {hasLeaderboard && <button type="button" onClick={() => setDialog('ranking')}>{strings.leaderboard.title}</button>}
            <button type="button" onClick={() => setDialog('settings')}>{strings.settings}</button>
            {!isInVillage && !isCoop && <button type="button" onClick={() => bus.emit('cmd:restart', {})}>{strings.playAgain}</button>}
            {!isInVillage && <button type="button" onClick={() => setDialog('leave')}>{strings.toVillage}</button>}
            <button type="button" onClick={() => bus.emit('cmd:menu', {})}>{strings.toMenu}</button>
            <JadeCorners />
          </section>
          {dialog === 'leave' && (
            <Dialog
              title={strings.leaveRun.title} closeLabel={strings.close} onClose={() => setDialog(null)}
              action={<button type="button" className="primary" onClick={() => { setDialog(null); bus.emit('cmd:village', {}); }}>{strings.leaveRun.confirm}</button>}
            >
              <p>{strings.leaveRun.text}</p>
            </Dialog>
          )}
          {dialog === 'ranking' && <LeaderboardDialog bus={bus} strings={strings} onClose={() => setDialog(null)} />}
          {dialog === 'settings' && <SettingsDialog bus={bus} strings={strings} onClose={() => setDialog(null)} />}
          {dialog === 'stats' && <StatsDialog bus={bus} strings={strings} onClose={closeStats} />}
        </div>
      )}
    </>
  );
}
