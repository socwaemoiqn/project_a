/**
 * @file Khung hộp thoại dùng chung: tiêu đề, bốn góc mây, đóng bằng nút, phím Esc hoặc bấm ra ngoài.
 * `isLocked` là bảng bắt buộc đọc: không có nút ✕, Esc và bấm ra ngoài không đóng, chỉ nút `action` đóng được.
 * Chặn mọi thứ phía sau và không để phím lọt xuống game. Mọi bảng mở từ menu, thôn và bảng tạm dừng đều dùng. Mở chồng lên nhau được.
 */
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { JadeCorners } from './TitleAssets';

interface DialogProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  /** Rộng hơn, dành cho nội dung hai cột. Bỏ nút đóng ở đáy để đỡ phải cuộn, vẫn còn nút ✕. */
  isWide?: boolean;
  /** Kín màn hình, tranh làm nền: tiêu đề nổi ở trên, nội dung tự bày và tự giữ focus. Dành cho các màn hình lớn ngoài trận. */
  isFull?: boolean;
  /** Đang ở tầng sâu của bảng: có thêm nút lui ở góc trái, và Esc lui một tầng thay vì đóng. */
  back?: { label: string; onBack: () => void };
  /** Hàng tab đứng cạnh tiêu đề, dành cho bảng kín màn hình có nhiều trang. */
  headerTabs?: ReactNode;
  /** Phím đóng nhanh, hiện cạnh nút ✕ trên máy có bàn phím. */
  hint?: string;
  /** Mã phím mở bảng này, bấm lại thì đóng. */
  closeKey?: string;
  /** Nút chính ở đáy, thay cho nút đóng, để mỗi bảng chỉ có một nút son. Vẫn còn nút ✕. */
  action?: ReactNode;
  /** Chỉ nút `action` đóng được: cho tin mà người chơi phải thấy. */
  isLocked?: boolean;
  children: ReactNode;
}

/** Hộp thoại chặn mọi thứ phía sau. Đóng bằng hai nút, phím Esc hoặc bấm ra ngoài. */
export function Dialog({ title, closeLabel, onClose, isWide = false, isFull = false, back, headerTabs, hint, closeKey, action, isLocked = false, children }: DialogProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    // Bảng dài thì focus vào phần cuộn, để phím mũi tên cuộn được ngay.
    if (isWide) content.current?.focus();
    return () => {
      element?.close();
      // Bảng này đã rời trang nên trình duyệt không tự trả focus. Còn bảng khác ở dưới mà mất focus thì phím lọt xuống game.
      if (opener instanceof HTMLElement && opener.closest('dialog[open]')) opener.focus();
    };
  }, [isWide]);

  return (
    <dialog
      ref={dialog}
      className="dialog jade-panel"
      data-wide={isWide || undefined}
      data-full={isFull || undefined}
      aria-labelledby={titleId}
      // Không để phím lọt xuống game: Esc sẽ bỏ tạm dừng, còn phím mũi tên không chỉnh được thanh trượt.
      onKeyDown={(event) => {
        event.stopPropagation();
        // Ctrl+C là chép chữ, không phải phím C.
        if (event.code !== closeKey || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        // Phím còn giữ từ lúc mở bảng thì không được đóng ngay.
        if (!event.repeat) onClose();
      }}
      // Bảng khác mở chồng lên trên thì sự kiện của nó cũng tới đây, và không được đóng bảng này theo.
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (isLocked) return;
        if (back) back.onBack();
        else onClose();
      }}
      // Trình duyệt có thể tự đóng khi bấm Esc nhiều lần. Bỏ qua lần đóng do StrictMode, vì hộp thoại đã mở lại.
      onClose={(event) => {
        if (event.target !== event.currentTarget || dialog.current?.open) return;
        // Trình duyệt tự đóng bảng khoá thì mở lại.
        if (isLocked) dialog.current?.showModal();
        else onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isLocked) onClose();
      }}
    >
      <div className="dialog-body">
        <header>
          {back && <button type="button" className="dialog-back" onClick={back.onBack}>‹ {back.label}</button>}
          <h1 id={titleId}>{title}</h1>
          {headerTabs}
          {hint && <kbd>{hint}</kbd>}
          {!isLocked && <button type="button" className="dialog-close" aria-label={closeLabel} onClick={onClose}>✕</button>}
        </header>
        <div ref={content} className="dialog-content" tabIndex={isWide ? 0 : undefined}>{children}</div>
        {action ?? (!isWide && !isFull && <button type="button" className="primary" onClick={onClose}>{closeLabel}</button>)}
      </div>
      {!isFull && <JadeCorners />}
    </dialog>
  );
}
