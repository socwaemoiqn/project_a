/**
 * @file Khung hộp thoại dùng chung: tiêu đề, bốn góc mây, đóng bằng nút, phím Esc hoặc bấm ra ngoài.
 * Chặn mọi thứ phía sau và không để phím lọt xuống game. Dùng bởi `SettingsDialog`, `SaveSlotsDialog` và `StatsDialog`.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { JadeCorners } from './TitleAssets';

interface DialogProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  /** Rộng hơn, dành cho nội dung hai cột. Bỏ nút đóng ở đáy để đỡ phải cuộn, vẫn còn nút ✕. */
  isWide?: boolean;
  /** Phím đóng nhanh, hiện cạnh nút ✕ trên máy có bàn phím. */
  hint?: string;
  children: ReactNode;
}

/** Hộp thoại chặn mọi thứ phía sau. Đóng bằng hai nút, phím Esc hoặc bấm ra ngoài. */
export function Dialog({ title, closeLabel, onClose, isWide = false, hint, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // Bảng dài thì focus vào phần cuộn, để phím mũi tên cuộn được ngay.
    if (isWide) content.current?.focus();
    return () => element?.close();
  }, [isWide]);

  return (
    <dialog
      ref={dialog}
      className="dialog jade-panel"
      data-wide={isWide || undefined}
      aria-labelledby="dialog-title"
      // Không để phím lọt xuống game: Esc sẽ bỏ tạm dừng, còn phím mũi tên không chỉnh được thanh trượt.
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Trình duyệt có thể tự đóng khi bấm Esc nhiều lần. Bỏ qua lần đóng do StrictMode, vì hộp thoại đã mở lại.
      onClose={() => {
        if (!dialog.current?.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-body">
        <header>
          <h1 id="dialog-title">{title}</h1>
          {hint && <kbd>{hint}</kbd>}
          <button type="button" className="dialog-close" aria-label={closeLabel} onClick={onClose}>✕</button>
        </header>
        <div ref={content} className="dialog-content" tabIndex={isWide ? 0 : undefined}>{children}</div>
        {!isWide && <button type="button" className="primary" onClick={onClose}>{closeLabel}</button>}
      </div>
      <JadeCorners />
    </dialog>
  );
}
