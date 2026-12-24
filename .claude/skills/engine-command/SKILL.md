---
name: engine-command
description: Các bước thêm một nút, công tắc, thanh trượt hoặc phím bấm mới điều khiển game từ UI React sang engine qua EventBus (cmd:*) hoặc InputManager, và đưa kết quả trở lại UI. Dùng khi thêm hoặc đổi điều khiển, tuỳ chọn, hay giá trị engine hiển thị trên HUD.
---

# Thêm lệnh từ UI sang engine

Luồng: `component -> bus.emit('cmd:...') -> SandboxEngine -> hệ thống xử lý -> bus.emit('...:change') -> component`. Luật chơi nằm trong engine. Component chỉ gửi lệnh và hiển thị giá trị engine báo về.

## 1. Chọn đường đi

| Loại | Đường đi | Mẫu có sẵn |
| --- | --- | --- |
| Tuỳ chọn hoặc công cụ (preset, tắt tiếng, tốc độ, hình nộm) | `cmd:*` qua `EventBus` | `cmd:dummy` |
| Điều khiển nhân vật (đi, đánh, đỡ, tung chiêu) | `InputManager`: phím, `press`, `setVirtualMove`, `setVirtualBlock` | `ActionPad.tsx` |
| Cài đặt được lưu lại (ngôn ngữ, âm lượng, rung) | Trường trong `Settings`, gửi bằng `cmd:settings` | `SettingsDialog.tsx` |
| Chỉ ảnh hưởng UI (đóng mở panel) | React state, không qua engine | `DebugPanel.tsx` |

Không gọi thẳng phương thức của `SandboxEngine` từ component và không thêm đường giao tiếp thứ ba.

## 2. Lệnh `cmd:*`

- [ ] Khai báo trong `EngineEvents` (`src/engine/core/EventBus.ts`): `'cmd:x'` cho lệnh và `'x:change'` cho kết quả nếu UI cần hiển thị. Payload là object có tên trường, boolean đặt tên dạng `isX`.
- [ ] Đăng ký trong mảng `subscriptions` của `SandboxEngine`, để `dispose()` huỷ được. Kiểm tra hoặc giới hạn giá trị ở đây như `setTimeScale`, không tin giá trị từ UI.
- [ ] Sau khi áp dụng, phát `'x:change'` với giá trị **thực sự được dùng**.
- [ ] Phát giá trị ban đầu trong `emitSnapshot()`. **Trình biên dịch không phát hiện nếu bạn quên bước này**; lỗi chỉ lộ ra khi UI hiện sai giá trị lúc mount.
- [ ] Giá trị thay đổi liên tục không có sự kiện riêng theo frame: thêm vào `telemetry` và ghi vào DOM qua ref.

## 3. Component

- [ ] Đăng ký trong `useEffect` bằng `bus.on('x:change', ..., { replay: true })` và trả về hàm huỷ đăng ký.
- [ ] Không đổi state ngay lúc bấm. Đợi `'x:change'`, để UI không lệch với engine.
- [ ] Nút có `type="button"` và `onMouseDown={keepGameFocus}`. Nút bật tắt có `aria-pressed`, hoặc dùng checkbox trong `<label>`.
- [ ] Chữ và `aria-label` lấy từ `strings`; thêm khoá vào `Strings` và cả hai bản `vi`, `en` trong `src/data/locale.ts`.

## 4. Điều khiển nhân vật

- [ ] Thêm phím trong `InputManager`. Bàn phím, chuột và cảm ứng phải cho ra cùng một intent, để AI cũng dùng lại được `CharacterIntent`.
- [ ] Nút cảm ứng phản hồi ở `onPointerDown`, không đợi `click`. Nút giữ phải nhả được ở `onPointerUp`, `onPointerCancel` và `onLostPointerCapture`.
- [ ] Hành động mới tuân theo `STATE_PRIORITY`; không ngắt trạng thái từ UI.
- [ ] Thêm phím vào `controlList` ở cả hai ngôn ngữ.

## 5. Kiểm tra

- [ ] `npx tsc --noEmit` và `npm run build` đạt.
- [ ] Trong dev server: bấm nút rồi dùng ngay WASD, nhân vật vẫn di chuyển. Đổi ngôn ngữ và tải lại trang, giá trị hiển thị vẫn đúng.
- [ ] HUD vẫn báo `1 loop`, và `npm run playtest` đạt.
- [ ] Làm bước `review-after-coding`.
