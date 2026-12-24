/**
 * @file Khung hộp thoại dùng chung: tiêu đề, bốn góc mây, đóng bằng nút, phím Esc hoặc bấm ra ngoài.
 * Chặn mọi thứ phía sau và không để phím lọt xuống game. Dùng bởi `SettingsDialog` và `SaveSlotsDialog`.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { ModalCloudCorner } from './TitleAssets';

interface DialogProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}

/** Hộp thoại chặn mọi thứ phía sau. Đóng bằng hai nút, phím Esc hoặc bấm ra ngoài. */
export function Dialog({ title, closeLabel, onClose, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="dialog"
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
          <button type="button" className="dialog-close" aria-label={closeLabel} onClick={onClose}>✕</button>
        </header>
        {children}
        <button type="button" className="primary" onClick={onClose}>{closeLabel}</button>
      </div>
      <ModalCloudCorner position="tl" />
      <ModalCloudCorner position="tr" />
      <ModalCloudCorner position="bl" />
      <ModalCloudCorner position="br" />
    </dialog>
  );
}
