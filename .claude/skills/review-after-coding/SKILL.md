---
name: review-after-coding
description: Tự review diff đúng một lượt sau khi viết hoặc sửa code trong src/, khi tsc và build đã đạt và trước khi báo xong - tìm lỗi mà trình biên dịch không bắt được (rò rỉ khi dispose, cấp phát theo frame, đòn đã huỷ vẫn trúng, thiếu bản dịch, comment lỗi thời), sửa rồi chạy lại kiểm tra. Dùng mỗi lần có thay đổi code chạy được.
---

# Review sau khi viết code

Đọc lại thay đổi bằng con mắt khác với lúc viết. Dự án chưa có lint, còn `npm run playtest` chỉ thử các tình huống chính, nên bước này là lớp kiểm tra chính ngoài TypeScript. Quy tắc gốc nằm trong `CLAUDE.md`; checklist dưới đây chỉ nhắc những chỗ dễ sót.

Bỏ qua khi chỉ sửa tài liệu hoặc comment.

## Cách làm

1. `npx tsc --noEmit` và `npm run build` phải đạt trước. Sửa luật chơi, menu hoặc bản lưu thì chạy cả `npm run playtest`.
2. Lấy phạm vi bằng `git status --short`, `git diff` và `git diff --cached`. Đọc cả file mới chưa được track. Nếu có phiên khác đang sửa cùng thư mục, chỉ review và sửa file bạn đã đổi.
3. Đọc lại từng file đã đổi, không dựa vào trí nhớ. Đi qua checklist và ghi phát hiện kèm `file:line`.
4. Sửa lỗi thuộc phạm vi việc đang làm. Lỗi có sẵn hoặc ngoài phạm vi thì báo cho người dùng, không tự sửa.
5. Nếu có sửa, chạy lại hai lệnh ở bước 1.
6. Chỉ làm một lượt. Trong báo cáo, nêu ngắn gọn: tìm được gì, đã sửa gì, còn lại gì.

Khi thay đổi lớn trong vòng lặp hoặc vòng đời engine, có thể đề nghị người dùng chạy thêm agent `perf-reviewer`. Nó không thay thế checklist này.

## Checklist

**Vòng đời và bộ nhớ**

- [ ] Mỗi listener, timer, đăng ký bus, tài nguyên GPU hoặc audio node mới đều được giải phóng từ `SandboxEngine.dispose()`, và gọi hai lần vẫn an toàn.
- [ ] Mesh nằm ngoài `scene` và `customDepthMaterial` có đường dispose riêng. `disposeObject` trong `SandboxEngine.ts` không tự tìm thấy chúng; nó chỉ lo geometry, material và texture (kể cả trong `uniforms`) nằm trong `scene`.
- [ ] `useEffect` có cleanup và chạy đúng khi StrictMode mount hai lần.

**Hot path (mọi thứ được gọi từ `SandboxEngine.tick`)**

- [ ] Không tạo object, mảng, closure hay vector mới theo từng frame.
- [ ] Không có `setState` theo từng frame. Lần theo mỗi `bus.emit` mới đến nơi đăng ký.
- [ ] Phần tử lấy từ pool được đặt lại mọi trường. Pool đầy thì có cách xử lý rõ ràng.

**Luật chiến đấu**

- [ ] Sát thương vào nhân vật chỉ đi qua `CharacterController.receiveHit`. Mục tiêu mới triển khai `CombatTarget`.
- [ ] Đòn hoặc chiêu bị ngắt không phát sự kiện trúng đòn hay tung chiêu. Mỗi cú vung chỉ gây sát thương một lần.
- [ ] Thời gian gameplay dùng `dt` đã nhân time scale; camera dùng thời gian thực. Thử cả 0.1x lẫn lúc hit-stop.
- [ ] Không chia cho 0 khi hai vật trùng vị trí. HP không âm, không `NaN`.

**Kiến trúc và dữ liệu**

- [ ] `src/engine/` không import React hay `src/components/`. `src/data/` không import Three.js và không có logic.
- [ ] Số cân bằng nằm trong `src/data/`, mỗi con số chỉ có một nơi.
- [ ] Không có `any`, `@ts-ignore` hay ép kiểu để che lỗi.

**UI và chữ**

- [ ] Phần UI mới hoặc vừa sửa theo đúng skill `ui-style`: dùng lại màu, khung và nút chung, không có kiểu riêng.
- [ ] Chữ hiển thị nằm trong `src/data/locale.ts`, có đủ `vi` và `en`, kể cả `aria-label`.
- [ ] Nút mới có `type="button"` và `onMouseDown={keepGameFocus}` để bàn phím vẫn điều khiển game sau khi bấm.

**Tài liệu**

- [ ] `npm run check:docs` đạt, và mô tả trên trang dev còn đúng với hành vi mới (skill `dev-docs-sync`).
- [ ] JSDoc và comment còn đúng với hành vi mới, không còn tên cũ hay số cũ.
- [ ] `CLAUDE.md` và các skill trong `.claude/skills/` vẫn đúng nếu bạn đổi tên file, thêm hệ thống hoặc đổi quy tắc.
- [ ] Những gì chưa kiểm tra được (hình ảnh, âm thanh, thiết bị cảm ứng) được nói rõ trong báo cáo.
