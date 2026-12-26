# Phase 11: Nhiệm vụ và shop

**Mục tiêu:** NPC có việc để giao, có đồ để bán, và người chơi có chỗ tiêu tiền thứ hai sau tu luyện.

**Cần có trước:** Phase 9B (trang bị, công thức giá, màn hình danh sách, bộ bốc thưởng), Phase 10 (NPC và hội thoại). **Cỡ:** vừa.

**Không làm ở đây:** thợ rèn và Đổ thạch (13), luyện đan và pháp bảo (14).

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Trạng thái nhiệm vụ phải đúng ở mọi thời điểm tải lại trang | Kẹt nhiệm vụ chính, không chơi tiếp được | Cách thoát khi một nhiệm vụ bị kẹt |
| Kinh tế: thu và chi | Tiền thừa vô nghĩa, hoặc phải cày | Bảng thu chi dự kiến trước khi đặt giá |
| Shop bán đồ mạnh | Mua đồ thay cho đánh boss | Phẩm chất cao nhất được bán |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Nhiệm vụ
- [ ] Dữ liệu nhiệm vụ: người giao, điều kiện nhận, mục tiêu, phần thưởng, nhiệm vụ kế tiếp.
- [ ] Bốn loại mục tiêu: diệt đủ số quái, thắng một map, hạ một boss, nói chuyện với NPC.
- [ ] Trạng thái: chưa nhận, đang làm, xong chờ trả, đã trả. Lưu vào bản lưu. Trả nhiệm vụ đi qua cửa giao dịch của Phase 9A, nên phần thưởng và trạng thái đổi cùng lúc.
- [ ] Sổ nhiệm vụ, và một dòng theo dõi nhỏ trên HUD khi đang đánh.
- [ ] Tách nhiệm vụ chính của cốt truyện và nhiệm vụ phụ.

### 2. Shop và giao dịch
- [ ] Mở rộng Thương Các của Phase 9A, nơi đang bán Trúc Cơ Đan. Đây là shop duy nhất.
- [ ] Thương nhân bán trang bị và vật phẩm, hàng đổi sau mỗi ván. Hàng bốc bằng bộ bốc thưởng của Phase 9B và ghi vào bản lưu, nên tải lại trang không đổi hàng.
- [ ] Mua, bán, mua lại món vừa bán nhầm. Dùng lại màn hình danh sách của Phase 9B.
- [ ] Giá mua tính từ công thức giá của Phase 9B. Giá bán luôn thấp hơn giá mua, để không kiếm lời bằng cách mua đi bán lại. Mua lại món vừa bán thì đúng bằng giá đã bán.

### 3. Đưa việc tu luyện vào thôn
- [ ] Soát lại viên châu Tư Đồ Nam đã mở trang Tu luyện từ Phase 9A, thêm hình và thoại nếu cần.

### 4. Cân bằng tiền
- [ ] Ghi bảng thu và chi: mỗi ván kiếm được bao nhiêu, mỗi thứ tốn bao nhiêu ván.
- [ ] Kiểm tra không có cách kiếm tiền vô hạn.

## Tiêu chí xong

- Nhận, làm và trả một nhiệm vụ, tải lại trang ở từng bước vẫn đúng trạng thái.
- Không thể nhận thưởng hai lần, và tiền không bao giờ âm.
- Làm được một chuỗi 3 nhiệm vụ nối tiếp chỉ bằng cách thêm dữ liệu.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Có trao đổi giữa người chơi không | Không, game chơi một mình |

## Backlog của phase

- Nhiệm vụ lặp lại mỗi ngày.

## Ghi chú

- Mục tiêu nhiệm vụ nên nghe sự kiện trong ván của Phase 5B và kết quả ván, không thêm kiểm tra vào từng hệ thống chiến đấu.
