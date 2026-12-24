# Backlog chung

Những việc chưa xếp vào phase nào. Backlog riêng của từng phase nằm trong file phase đó. Khi quyết định làm, chuyển mục vào checklist của phase phù hợp.

## Đã muốn làm, chưa xếp lịch

- [ ] **Nhân vật khác nhau rõ hơn.** Hiện chỉ có Phàm Nhân, các nhân vật khác đang ẩn. Ba trong bốn nhân vật đang bắt đầu với Ngự Kiếm Thuật. Mỗi người nên có kỹ năng khởi đầu và nội tại riêng. Hợp làm cùng Phase 15, lúc nhân vật đổi được chiêu.
- [ ] **Cộng hưởng kỹ năng.** Mang đúng một cặp thì có hiệu ứng mới, ví dụ phi kiếm dẫn sét khi có Thiên Lôi Phù. Bắt đầu với 3 cặp. Hợp làm cùng việc thêm kỹ năng.
- [x] **Mở dần kỹ năng đặc biệt khi lên cấp.** Người dùng chốt ngày 2026-12-24, xong ở bản 0.28.0: chiêu riêng có sẵn, Giáng Long Chưởng ở cấp 3, Bát Hoang Lục Hợp ở cấp 5.
- [ ] **Tối ưu và tạo thêm kỹ năng.** Phần tạo thêm đã chuyển vào [Phase 6B](phase-06b-kho-ky-nang.md). Phần tối ưu làm ở giai đoạn sau.
- [ ] **Tối ưu cho điện thoại**, làm khi người dùng yêu cầu: bố cục màn hình dọc, nút cảm ứng, thu gọn ảnh hiệu ứng, và các mục về điện thoại đang tạm gác trong từng file phase.
- [ ] **Đưa HUD, bảng tạm dừng, chọn thẻ và tổng kết về phong cách chung** (skill `ui-style`).

## Đề xuất, chưa chốt

| Ý tưởng | Mô tả | Hợp với phase |
| --- | --- | --- |
| Ngũ hành tương khắc | Kỹ năng và quái có hệ, tạo điểm mạnh yếu thật cho map | Sau 9B |
| Linh thú | Đi theo và đánh cùng | Sau 12 |
| Kỳ ngộ giữa ván | Sự kiện ngẫu nhiên: rương, thương nhân lạ, thử thách đổi thưởng | Sau 8 |
| Đồ giám và thành tựu | Ghi lại quái, boss, công pháp đã gặp | Sau 9B |

## Gacha

Người dùng chốt ngày 2026-12-24: Rương nhiều tầng vào Phase 6, Đổ thạch vào Phase 11 rồi dời sang Phase 13 cùng ngày, Cơ Duyên để sau. Chỉ dùng tiền kiếm trong game, không dùng tiền thật.

- [ ] **Cơ Duyên.** Dùng Thiên Cơ Lệnh kiếm từ boss để rút trang bị, công pháp hoặc linh thú. Có bảo hiểm và hiện số lượt còn lại. Đồ trùng đổi thành mảnh, đủ mảnh thì chọn món mình muốn. Làm sau khi Đổ thạch chạy ổn.

Luật chung cho cả ba:

- Ghi rõ tỉ lệ trên màn hình. Tỉ lệ thật và tỉ lệ hiển thị lấy từ cùng một dữ liệu.
- Phần thưởng thêm cách chơi mới nhiều hơn là thêm sức mạnh. Không rút vẫn qua được cốt truyện.
- Không ép đăng nhập hằng ngày, không có đồ giới hạn thời gian.
- Hiệu ứng mở bỏ qua được.
- Nếu sau này bán bằng tiền thật thì phải xem lại luật từng nước và quy định của kho ứng dụng.

## Cần kiểm tra bằng tay

Máy chơi thử không làm được những việc này:

- [ ] Nghe thử toàn bộ âm thanh, nhất là tiếng boss, thắng và thua của Phase 4.
- [ ] Chơi trên điện thoại thật: độ mượt, nút bấm, phần tai thỏ che màn hình.
- [ ] Một người chơi trọn Màn 1 dài 10 phút.

## Kỹ thuật

- [ ] Đo cân bằng với nhiều ván hơn. Các số ở 0.16.1 lấy từ 2 ván mỗi màn nên còn dao động nhiều.
- [ ] Theo dõi dung lượng. File JavaScript của bản build hiện khoảng 970 KB trước khi nén. Khi thêm truyện và map thì tải riêng từng phần.
- [ ] Cho Playwright MCP dùng Edge (`--browser msedge` trong `.mcp.json`), vì máy đang dùng không tìm thấy Chrome.
- [ ] Cân nhắc test tự động cho phần không cần hình ảnh: bản lưu, chỉ số, bảng rơi, nhiệm vụ. Hiện dự án chưa có test.

## Ghi chú

- Mục đánh dấu "đề xuất" là ý của Claude, chưa được người dùng chốt.
