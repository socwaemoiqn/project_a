# Phase 5: Lưu dữ liệu, cài đặt và âm thanh

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong. Sau đó còn thêm mã hóa ô lưu, tài khoản lưu online và bảng xếp hạng. Mục "Hiện trạng" trong file là lúc trước khi làm.

**Mục tiêu:** tải lại trang không mất gì, người chơi có kỷ lục để vượt, có nhạc nền, và biết kỹ năng nào mạnh.

**Cần có trước:** Phase 4. **Cỡ:** vừa.

## Hiện trạng

- Chưa có gì được lưu. Ngôn ngữ là state trong `App.tsx`, tắt tiếng nằm trong `AudioSFX`.
- `AudioSFX` tự tổng hợp mọi âm thanh, chỉ có một `master` gain và nút tắt tiếng.
- `RunSummary` chỉ có thời gian, số quái đã diệt và cấp.
- `CombatSystem.hurt` chưa biết đòn đến từ kỹ năng nào.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Cấu trúc bản lưu dùng cho mọi phase sau | Đặt sai thì phase nào cũng phải viết bước nâng cấp, tệ nhất là mất tiến độ của người chơi | Cấu trúc 3 ô lưu, mã ổn định và cách nâng cấp phiên bản |
| Sửa `CombatSystem.hurt`, cửa chung của mọi sát thương | Đếm sai nguồn, hoặc làm chậm lúc sân đông | Cách gắn nguồn mà không cấp phát theo từng đòn |
| Nhạc tự tổng hợp có thể nghe không hay | Tốn công mà vẫn phải thay | Nghe một bản ngắn trước khi làm đủ ba bản |
| Thêm thư viện `playwright-core` để chạy thử tự động | Thêm phụ thuộc khi phát triển | Có đồng ý thêm không |

- [x] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

### Đã chốt ngày 2026-12-24

- 3 ô lưu, tự lưu. Mở game là vào thẳng ô dùng lần trước. Thay bốn mục Tiếp tục, Ván mới, Tải, Cài đặt bằng nút bắt đầu như cũ cùng hai nút "Ô lưu" và "Cài đặt". Xoá dữ liệu nằm trong "Ô lưu", xoá từng ô.
- Cài đặt dùng chung cho cả 3 ô. Không lưu giữa ván.
- Bản lưu hỏng thì giữ một bản sao rồi mới dùng giá trị mặc định.
- Mỗi đòn bắt buộc khai báo nguồn sát thương. Ván dùng công cụ Debug không tính kỷ lục.
- Nhạc: làm một đoạn ngắn cho người dùng nghe trước. Ưng thì làm đủ ba bản, không thì dùng file CC0.
- Đoạn nghe thử đầu tiên được chọn làm nhạc menu. Nhạc trong màn phải mạnh mẽ, hào hùng hơn.
- Nhạc vẫn tự soạn và tự tổng hợp, nhưng tạo sẵn thành file AAC (tổng khoảng 2,4 MB). Tổng hợp ngay lúc chơi mất hơn 12 giây cho một bản và làm trình duyệt hết bộ nhớ.
- Thêm `playwright-core` để chơi thử tự động.

## Checklist theo thứ tự

### 1. Nơi lưu dữ liệu
- [x] Tạo lớp lưu trữ trong `src/engine/core/`, là nơi duy nhất chạm vào `localStorage`. Tách phần đọc ghi thành interface, để sau này thay bằng bộ nhớ của Capacitor hoặc WebView2.
- [x] Bản lưu có số phiên bản và hàm nâng cấp từ bản cũ.
- [x] Dữ liệu hỏng, bị chặn hoặc hết chỗ thì game vẫn chạy với giá trị mặc định.
- [x] Cài đặt lưu riêng với tiến độ chơi, để xoá tiến độ không mất cài đặt.
- [x] Hỗ trợ 3 ô lưu. Tự lưu khi kết thúc ván và khi đổi cài đặt, không lưu theo từng frame.

### 2. Màn hình cài đặt
- [x] Mở được từ màn hình bắt đầu và từ bảng tạm dừng.
- [x] Ba thanh âm lượng: tổng, nhạc, hiệu ứng. Giữ nút tắt tiếng nhanh.
- [x] Ngôn ngữ và mức rung camera (thanh rung hiện nằm trong Debug).
- [x] Nút xoá dữ liệu, có hỏi lại.

### 3. Menu chính
- [x] Nút bắt đầu, "Ô lưu" và "Cài đặt", theo quyết định ở trên.
- [x] Nhớ màn chọn lần trước. Nhân vật cũng lưu, nhưng hiện chỉ có Phàm Nhân. Mã đã lưu mà đang bị ẩn thì về nhân vật mặc định.

### 4. Kỷ lục
- [x] Lưu theo từng màn và nhân vật: thắng nhanh nhất, sống lâu nhất, diệt nhiều nhất, số lần thắng.
- [x] Bảng tổng kết báo khi có kỷ lục mới. Menu hiện kỷ lục của màn đang chọn.
- [x] Ván có dùng công cụ Debug (bất tử, gọi boss, lên cấp nhanh, đổi tốc độ) không được tính.

### 5. Nhạc nền
- [x] Tách `AudioSFX` thành hai nhánh gain: nhạc và hiệu ứng.
- [x] Ba bản: menu, trong màn, đánh boss. Chuyển bản bằng cách mờ dần.
- [x] Nhạc nhỏ lại khi tạm dừng và lên cấp, dừng khi tab bị ẩn.
- [x] `dispose()` dừng mọi nốt và timer của nhạc.

### 6. Bảng tổng kết chi tiết
- [x] Thêm nguồn sát thương vào `CombatSystem.hurt`: từng kỹ năng, đòn chém, chiêu riêng, Giáng Long Chưởng.
- [x] Cộng dồn sát thương thật (không tính phần dư khi quái đã hết máu) và đặt lại trong `resetRun`.
- [x] Hiện tổng, tỉ lệ phần trăm và sát thương mỗi giây tính từ lúc nhận kỹ năng.

### 7. Bài chơi thử tự động
- [x] Đưa bài chơi thử vào `scripts/` và thêm lệnh npm để phase nào cũng chạy lại được.
- [x] Các tình huống đã có từ Phase 4: menu không ra quái, tạm dừng đứng đồng hồ, boss ra khi hết giờ, thắng, thua, chơi lại đặt lại hết, né và đỡ đạn, không có lỗi console.
- [x] Thêm tình huống của phase này: tải lại trang giữ cài đặt và kỷ lục, bản lưu hỏng vẫn mở được game.
- [x] Chạy xong trong khoảng một phút, dùng trình duyệt có sẵn trên máy (Edge hoặc Chrome).

## Tiêu chí xong

- Đổi ngôn ngữ, âm lượng, chơi xong một ván, tải lại trang: mọi thứ còn nguyên.
- Tự sửa hỏng bản lưu trong trình duyệt thì game vẫn mở được.
- Tổng sát thương trong bảng khớp với lượng máu quái đã mất.
- Nghe thử nhạc bằng tai, vì máy chơi thử không kiểm tra được.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Số ô lưu | 3 ô, mỗi ô tự lưu |
| Nhạc lấy từ đâu | Tự tổng hợp theo thang ngũ cung: không lo bản quyền và không tăng dung lượng. Nghe không ưng thì đổi sang file nhạc có giấy phép CC0 |
| Có lưu giữa ván không | Chưa. Mỗi ván tối đa khoảng 10 phút, tính cả trận boss, còn lưu giữa ván phải ghi cả bầy quái |

## Backlog của phase

- Xuất và nhập bản lưu bằng file, để chuyển máy.
- Đồng bộ đám mây.
- Đổi phím và chỉnh kích thước nút cảm ứng.
- Biểu đồ sát thương theo từng phút.

## Ghi chú

- Trình duyệt chỉ cho phát âm thanh sau thao tác đầu tiên, nên nhạc menu bắt đầu ở lần bấm đầu.
- Các bài chơi thử của Phase 4 đang nằm ở thư mục tạm, có thể bị dọn. Nếu đã mất thì viết lại theo danh sách ở mục 7.
- Bài chơi thử cần `playwright-core`, tức là thêm một thư viện chỉ dùng khi phát triển.
- Phase 8 đến 11 và 13 đến 15 đều thêm dữ liệu vào bản lưu, nên phần nâng cấp phiên bản phải làm ngay từ đây.
