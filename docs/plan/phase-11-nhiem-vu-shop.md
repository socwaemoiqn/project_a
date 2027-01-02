# Phase 11: Nhiệm vụ và shop

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** **bỏ cả phase.** Việc ngắn hạn do [Phase 19](phase-19-nhiem-vu-hang-ngay.md) đảm nhận, việc mua bán đã có Thương Các và treo thưởng. Giữ file để tra.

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


## Checklist theo thứ tự

### 1. Nhiệm vụ
- ~~Dữ liệu nhiệm vụ: người giao, điều kiện nhận, mục tiêu, phần thưởng, nhiệm vụ kế tiếp.~~ (bỏ ngày 2027-01-02)
- ~~Bốn loại mục tiêu: diệt đủ số quái, thắng một map, hạ một boss, nói chuyện với NPC.~~ (bỏ ngày 2027-01-02)
- ~~Trạng thái: chưa nhận, đang làm, xong chờ trả, đã trả. Lưu vào bản lưu. Trả nhiệm vụ đi qua cửa giao dịch của Phase 9A, nên phần thưởng và trạng thái đổi cùng lúc.~~ (bỏ ngày 2027-01-02)
- ~~Sổ nhiệm vụ, và một dòng theo dõi nhỏ trên HUD khi đang đánh.~~ (bỏ ngày 2027-01-02)
- ~~Tách nhiệm vụ chính của cốt truyện và nhiệm vụ phụ.~~ (bỏ ngày 2027-01-02)

### 2. Shop và giao dịch
- ~~Mở rộng Thương Các của Phase 9A, nơi đang bán Trúc Cơ Đan. Đây là shop duy nhất.~~ (bỏ ngày 2027-01-02)
- ~~Thương nhân bán trang bị và vật phẩm, hàng đổi sau mỗi ván. Hàng bốc bằng bộ bốc thưởng của Phase 9B và ghi vào bản lưu, nên tải lại trang không đổi hàng.~~ (bỏ ngày 2027-01-02)
- ~~Mua, bán, mua lại món vừa bán nhầm. Dùng lại màn hình danh sách của Phase 9B.~~ (bỏ ngày 2027-01-02)
- ~~Giá mua tính từ công thức giá của Phase 9B. Giá bán luôn thấp hơn giá mua, để không kiếm lời bằng cách mua đi bán lại. Mua lại món vừa bán thì đúng bằng giá đã bán.~~ (bỏ ngày 2027-01-02)

### 3. Đưa việc tu luyện vào thôn
- ~~Soát lại viên châu Tư Đồ Nam đã mở trang Tu luyện từ Phase 9A, thêm hình và thoại nếu cần.~~ (bỏ ngày 2027-01-02)

### 4. Cân bằng tiền
- ~~Ghi bảng thu và chi: mỗi ván kiếm được bao nhiêu, mỗi thứ tốn bao nhiêu ván.~~ (bỏ ngày 2027-01-02)
- ~~Kiểm tra không có cách kiếm tiền vô hạn.~~ (bỏ ngày 2027-01-02)

## Tiêu chí xong

- Nhận, làm và trả một nhiệm vụ, tải lại trang ở từng bước vẫn đúng trạng thái.
- Không thể nhận thưởng hai lần, và tiền không bao giờ âm.
- Làm được một chuỗi 3 nhiệm vụ nối tiếp chỉ bằng cách thêm dữ liệu.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Có trao đổi giữa người chơi không | Không, game chơi một mình |

## Backlog của phase

- Nhiệm vụ lặp lại mỗi ngày: đã tách thành [Phase 19](phase-19-nhiem-vu-hang-ngay.md).

## Ghi chú

- Mục tiêu nhiệm vụ nên nghe sự kiện trong ván của Phase 5B và kết quả ván, không thêm kiểm tra vào từng hệ thống chiến đấu.
