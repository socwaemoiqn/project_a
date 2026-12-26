# Backlog chung

Những việc chưa xếp vào phase nào. Backlog riêng của từng phase nằm trong file phase đó. Khi quyết định làm, chuyển mục vào checklist của phase phù hợp.

## Đã muốn làm, chưa xếp lịch

- [ ] **Nhân vật khác nhau rõ hơn.** Hiện chỉ có Phàm Nhân và skin Hắc Bào, các nhân vật khác đang ẩn. Ba trong bốn nhân vật đang bắt đầu với Ngự Kiếm Thuật. Mỗi người nên có kỹ năng khởi đầu và nội tại riêng. Hợp làm cùng Phase 15, lúc nhân vật đổi được chiêu.
- [ ] **Cộng hưởng kỹ năng.** Mang đúng một cặp thì có hiệu ứng mới, ví dụ phi kiếm dẫn sét khi có Thiên Lôi Phù. Bắt đầu với 3 cặp. Hợp làm cùng việc thêm kỹ năng.
- [x] **Mở dần kỹ năng đặc biệt khi lên cấp.** Người dùng chốt ngày 2026-12-24, xong ở bản 0.28.0: chiêu riêng có sẵn, Giáng Long Chưởng ở cấp 3, Bát Hoang Lục Hợp ở cấp 5.
- [ ] **Tối ưu và tạo thêm kỹ năng.** Phần tạo thêm đã chuyển vào [Phase 6B](phase-06b-kho-ky-nang.md). Phần tối ưu làm ở giai đoạn sau.
- [ ] **Tối ưu cho điện thoại**, làm khi người dùng yêu cầu: bố cục màn hình dọc, nút cảm ứng, thu gọn ảnh hiệu ứng, và các mục về điện thoại đang tạm gác trong từng file phase.
- [ ] **Đưa HUD, bảng tạm dừng, chọn thẻ và tổng kết về phong cách chung** (skill `ui-style`).

## Hình nhân vật và quái còn phải nâng cấp

Người dùng chốt ngày 2026-12-26: ghi lại các hình còn sót, nâng cấp sau. Chỉ bắt đầu khi người dùng yêu cầu.

Đã xong, dùng làm chuẩn về nét vẽ: Phàm Nhân, người cha, Yêu Lang, Huyết Lang Vương, Yêu Lang Vương, Cửu U Yêu Vương, Thanh Mộc Giao Long.

Thứ tự dưới đây là đề xuất của Claude, xếp theo mức hay gặp trong trận.

- [ ] **Âm Hồn.** Đang là hình pixel. Ra ở mọi ải, từ đợt đầu và rất đông.
- [ ] **Độc Chu.** Đang là hình pixel. Ra ở Rừng gần thôn.
- [ ] **Thạch Ma.** Đang là hình pixel. Ra ở Hậu sơn và ải Luyện tập.
- [ ] **U Hồn Vương, Độc Chu Vương, Thạch Ma Vương.** Ba tinh anh đang mượn hình của con gốc rồi phóng to. Vẽ riêng như Huyết Lang Vương, tiện nhất là làm cùng lượt với con gốc.
- [ ] **Hắc Bào và Bạch Bào.** Đang dùng bảng 4x4 cũ, ít khung hơn Phàm Nhân. Cần ba ảnh: chạy, đứng và chém, đỡ cùng trúng đòn và tung chiêu. Bạch Bào đang ẩn nên làm sau.
- [ ] **Kiếm Tu và Pháp Tu.** Đang là búp bê ghép từng phần, chưa có ảnh vẽ. Cả hai đang ẩn, làm khi mở nhân vật ở [Phase 9A](phase-09a-tien-tu-luyen.md).
- [ ] **Ô hình nhỏ trong bảng Chọn Ải.** Yêu Lang lông sẫm nằm trên nền tối nên khó thấy. Làm sáng nền của ô cho mọi quái.
- [ ] **Dáng choáng của Yêu Lang và Huyết Lang Vương.** Đang dùng tạm dáng thu mình. Không gấp.

Cách làm: skill `add-sprite-character`, prompt mẫu trong `.prompt/` (bầy quái theo `create-wolf-pack.md`), ghép bằng `npm run sprites:poses` hoặc `npm run sprites:actions`. Con lông tối phải xem thử trên nền cỏ trước khi chốt, vì dễ bị chìm.

## Đề xuất, chưa chốt

| Ý tưởng | Mô tả | Hợp với phase |
| --- | --- | --- |
| Ngũ hành tương khắc | Kỹ năng và quái có hệ, tạo điểm mạnh yếu thật cho map | Sau 9B |
| Linh thú | Đi theo và đánh cùng | Sau 12 |
| Thương nhân lạ giữa ván | Phần còn lại của ý tưởng kỳ ngộ, các sự kiện khác đã chuyển vào [Phase 6C](phase-06c-choi-lai.md) | Sau 11 |
| Đồ giám | Ghi lại quái, boss, công pháp đã gặp. Thành tựu đã chuyển vào [Phase 6C](phase-06c-choi-lai.md) | Sau 9B |

## Gacha

Người dùng chốt ngày 2026-12-24: Rương nhiều tầng vào Phase 6, Đổ thạch vào Phase 11 rồi dời sang Phase 13 cùng ngày, Cơ Duyên để sau. Ngày 2026-12-26 phần này đổi tên thành Thiên Cơ, vì "Cơ Duyên" nay là hệ thẻ trong trận ở [Phase 6B](phase-06b-kho-ky-nang.md). Chỉ dùng tiền kiếm trong game, không dùng tiền thật.

- [ ] **Thiên Cơ.** Dùng Thiên Cơ Lệnh kiếm từ boss để rút trang bị, công pháp hoặc linh thú. Có bảo hiểm và hiện số lượt còn lại. Đồ trùng đổi thành mảnh, đủ mảnh thì chọn món mình muốn. Làm sau khi Đổ thạch chạy ổn.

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
- [ ] Một người chơi trọn Màn 1 dài 8 phút.

## Kỹ thuật

- [ ] Đo cân bằng với nhiều ván hơn. Ở 0.51.1, 12 ván Màn 1 với Phàm Nhân, Giáng Long Chưởng và Bát Hoang Lục Hợp: chết 27,8 lần mỗi 10 phút (mục tiêu 3 đến 14), hạ boss 95 giây (mục tiêu 35 đến 80). Người dùng chốt ngày 2026-12-25 là giữ độ khó này, nên lệch mức đó không phải lỗi.
- [ ] Theo dõi dung lượng. File JavaScript của bản build hiện khoảng 1,2 MB trước khi nén (bản 0.51.1). Khi thêm truyện và map thì tải riêng từng phần.
- [ ] Cho Playwright MCP dùng Edge (`--browser msedge` trong `.mcp.json`), vì máy đang dùng không tìm thấy Chrome.
- [ ] Cân nhắc test tự động cho phần không cần hình ảnh: bản lưu, chỉ số, bảng rơi, nhiệm vụ. Hiện chỉ có bài chơi thử qua trình duyệt (`npm run playtest`).

## Ghi chú

- Mục đánh dấu "đề xuất" là ý của Claude, chưa được người dùng chốt.
