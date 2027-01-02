# Phase 19: Nhiệm vụ hằng ngày

**Mục tiêu:** mỗi ngày có việc nhỏ để làm, và kéo người chơi thử nhiều phần của game.

**Cần có trước:** không. Làm được ngay, không phải chờ [Phase 11](phase-11-nhiem-vu-shop.md). **Cỡ:** vừa.

**Người dùng yêu cầu ngày 2027-01-02:** mỗi ngày 10 nhiệm vụ, chia loại nhiệm vụ.

Mọi thứ dưới đây ngoài dòng yêu cầu trên là đề xuất của Claude. Cùng ngày người dùng đồng ý các gợi ý ở phần review và "Cần chốt"; con số cụ thể vẫn bàn lại khi bắt đầu làm.

## Review của Claude

- 10 việc mỗi ngày là nhiều với một game mà một trận dài 5 đến 8 phút. Nên thêm **rương theo điểm**: xong 3, 6, 10 việc thì mở rương, để người ít giờ vẫn có thưởng và 10 việc là phần cho người muốn cày.
- Nhiều việc phải xong được cùng lúc trong một trận, tổng khoảng 20 đến 30 phút cho cả 10.
- [Backlog](backlog.md) đang ghi luật "không ép đăng nhập hằng ngày". Nhiệm vụ hằng ngày vẫn giữ được tinh thần đó nếu **không có chuỗi điểm danh và không có đồ độc quyền**. Cần người dùng xác nhận.
- Game đã có bảng treo thưởng ở Phường thị (ba lệnh săn lặp lại). Hai thứ nên đứng riêng: treo thưởng là việc dài, nhiệm vụ ngày là việc ngắn.

## Thiết kế đề xuất

| Loại | Số việc | Ví dụ |
| --- | --- | --- |
| Chiến đấu | 3 | Hạ 1000 quái; gây sát thương bằng hệ Hỏa; thắng 2 trận |
| Tinh anh và boss | 2 | Hạ 3 tinh anh; hạ 1 boss |
| Thử thách tay nghề | 2 | Đỡ hoàn hảo 5 lần; thắng một trận trúng không quá 15 đòn |
| Tu luyện và chế tạo | 2 | Luyện 1 viên đan; cường hóa 1 lần; tu luyện 1 bậc |
| Khám phá | 1 | Một trận bậc Khó; lên 1 tầng tháp; qua 5 ải vô tận (khi đã có) |

- Mỗi loại có một kho việc, mỗi ngày bốc từ kho. Chỉ bốc việc người chơi đã mở được.
- Đổi mới lúc 0 giờ giờ Việt Nam. Mỗi ngày được đổi một việc không thích.
- Thưởng: mỗi việc một ít Linh Thạch; rương 3, 6, 10 việc cho thêm Huyền Tinh, linh dược, mảnh công pháp.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Đổi giờ máy để lấy việc mới | Lấy thưởng vô hạn | Lấy giờ từ máy chủ của tài khoản đã có |
| Bốc ra việc không làm được | Người chơi kẹt, mất thưởng | Điều kiện mở cho từng việc |
| Thêm một nguồn thu | Tiền và đồ thừa, các giá hiện có mất ý nghĩa | Tổng thưởng một ngày bằng khoảng bao nhiêu trận |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

- [ ] Kho việc và rương khai báo trong `src/data/`, mỗi kiểu mục tiêu một bộ xử lý nghe `RunEvents` và kết quả ván.
- [ ] Bốc việc theo ngày, lưu tiến độ, thêm bước nâng cấp bản lưu.
- [ ] Nhận thưởng qua `SaveStore.transact`. Luyện tập, Phòng thử, Tâm ma và trận dùng Debug không tính.
- [ ] Bảng nhiệm vụ mở bằng một người hoặc vật trong thôn, một dòng nhắc trên HUD.

## Tiêu chí xong

- Tải lại trang, đăng nhập máy khác, đổi giờ máy đều không nhận thưởng hai lần.
- Thêm một việc mới chỉ bằng dữ liệu, khi mục tiêu thuộc kiểu đã có.

## Cần chốt

| Câu hỏi | Đã đồng ý ngày 2027-01-02 |
| --- | --- |
| Có rương theo mốc 3, 6, 10 không | Có |
| Việc chưa làm có cộng dồn sang hôm sau không | Không |
| Có chuỗi điểm danh hoặc đồ độc quyền không | Không |
