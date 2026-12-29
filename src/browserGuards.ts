/**
 * @file Chặn những hành vi của trình duyệt làm người chơi văng khỏi game: menu chuột phải,
 * bôi đen chữ, kéo thả và phím mở DevTools.
 * `main.tsx` gọi một lần khi mở game (không gọi ở trang dev #/dev). Nghe ở cấp document và window nên phủ cả
 * hộp thoại, HUD và phần tử portal ra ngoài #root. Chuột phải để đỡ đòn vẫn do `InputManager` xử lý bằng `mousedown`.
 * Trình duyệt không cho trang web chặn tuyệt đối DevTools: vẫn mở được từ menu của trình duyệt.
 */

/** Phím đi với Ctrl+Shift (macOS: Cmd+Option) để mở DevTools: bảng kiểm tra, console, chọn phần tử. */
const INSPECT_CODES: ReadonlySet<string> = new Set(['KeyI', 'KeyJ', 'KeyC']);

/** Ô gõ chữ vẫn phải bôi đen được để sửa nội dung. */
function isTextField(target: EventTarget | null): boolean {
  // `selectstart` thường nhắm vào node chữ, nên xét phần tử chứa nó.
  const element = target instanceof Node && !(target instanceof Element) ? target.parentElement : target;
  return element instanceof Element && element.closest('textarea, input:not([type="range"], [type="checkbox"], [type="radio"]), [contenteditable="true"]') !== null;
}

/** So theo `event.code` (vị trí phím) nên không lệ thuộc bộ gõ hay ngôn ngữ bàn phím. */
function isDevToolsShortcut({ code, ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent): boolean {
  if (code === 'F12') return true;
  if (!ctrlKey && !metaKey) return false;
  // Ctrl+U: xem mã nguồn trang.
  return code === 'KeyU' || ((shiftKey || altKey) && INSPECT_CODES.has(code));
}

/**
 * @param blockDevTools tắt khi chạy `npm run dev`, để còn mở DevTools mà kiểm thử
 */
export function installBrowserGuards(blockDevTools: boolean): void {
  document.addEventListener('contextmenu', (event) => event.preventDefault(), { capture: true });
  document.addEventListener('selectstart', (event) => {
    if (!isTextField(event.target)) event.preventDefault();
  }, { capture: true });
  // Kéo ảnh, chữ hay link của game. Joystick dùng pointer event nên không bị ảnh hưởng.
  document.addEventListener('dragstart', (event) => event.preventDefault(), { capture: true });
  // Thả file hay chữ từ ngoài vào: nếu không chặn, trình duyệt mở file đó và mất ván đang chơi.
  const refuseDrop = (event: DragEvent): void => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
  };
  for (const type of ['dragenter', 'dragover', 'drop'] as const) document.addEventListener(type, refuseDrop, { capture: true });
  if (!blockDevTools) return;
  // Chỉ huỷ hành vi mặc định, không chặn lan truyền: các phím của game vẫn tới nơi như cũ.
  window.addEventListener('keydown', (event) => {
    if (isDevToolsShortcut(event)) event.preventDefault();
  }, { capture: true });
}
