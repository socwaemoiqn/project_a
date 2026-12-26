# Phase 9B: Trang bị, đồ rơi và lực chiến

**Mục tiêu:** boss rơi trang bị đáng mong chờ, và mỗi map có mức lực chiến đề xuất.

**Cần có trước:** Phase 6 (tinh anh, rương), Phase 8 (map), Phase 9A (bảng chỉ số, cửa giao dịch, trần sức mạnh). **Cỡ:** lớn.

**Không làm ở đây:** bộ trang bị và nguyên liệu theo map (14), cường hoá và phân giải (13).

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Túi trữ vật là màn hình phức tạp nhất từ trước tới giờ | Khó dùng trên điện thoại màn hình dọc | Xem bản phác thảo cả hai chiều màn hình trước khi viết code |
| Chỉ số ngẫu nhiên cộng với cảnh giới | Số trường hợp phải đo tăng nhanh, thắng thua do đồ chứ không do kỹ năng | Số dòng, khoảng bốc và mức chia trong trần sức mạnh |
| Bản lưu phình ra khi túi đầy | Ghi chậm hoặc hết chỗ lưu | Giới hạn số món, và xử lý khi túi đầy |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Trang bị
- [ ] Ba ô để bắt đầu: pháp kiếm, đạo bào, ngọc bội.
- [ ] Bốn phẩm chất, có số dòng thuộc tính tăng dần. Dòng thuộc tính bốc ngẫu nhiên trong khoảng cho trước, và món tốt nhất của cả ba ô không vượt phần trang bị trong trần sức mạnh của Phase 9A.
- [ ] Mỗi món lưu mã mẫu, phẩm chất, cấp cường hoá và các dòng đã bốc. Cấp cường hoá luôn là 0 cho tới Phase 13, lưu sẵn để khỏi phải nâng cấp bản lưu.
- [ ] Công thức giá bán tính từ phẩm chất và chỉ số, nằm một chỗ trong dữ liệu. Phase 11 tính giá mua từ chính công thức này.
- [ ] Chỉ số mới làm dòng thuộc tính: sát thương theo loại đòn, linh lực tối đa, thời gian đỡ hoàn hảo, theo [chi-so-nhan-vat.md](chi-so-nhan-vat.md).

### 2. Túi trữ vật
- [ ] Màn hình dạng danh sách dùng chung, theo thiết kế ở dưới.
- [ ] Túi trữ vật: xem, so với món đang mặc, mặc, khoá, bán hàng loạt. Có giới hạn số món. Bán đi qua cửa giao dịch của Phase 9A.

### 3. Đồ rơi
- [ ] Bộ bốc thưởng dùng chung, theo thiết kế ở dưới.
- [ ] Bảng rơi khai báo theo map: boss chắc chắn rơi một món, tinh anh có tỉ lệ.
- [ ] Đồ nhặt trong ván được giữ kể cả khi thua.
- [ ] Bảng tổng kết hiện đồ nhận được. Màn hình thông tin map hiện danh sách đồ có thể rơi.

### 4. Lực chiến
- [ ] Công thức một con số từ chỉ số cuối cùng, chỉ để so sánh và không tham gia tính sát thương.
- [ ] Mức đề xuất của mỗi map lấy từ kết quả máy chơi thử, không đoán.
- [ ] Màn hình chọn map đổi màu khi người chơi yếu hơn mức đề xuất.

### 5. Cân bằng
- [ ] Máy chơi thử nhận thêm bộ trang bị giả lập, bên cạnh cảnh giới giả lập của Phase 9A.
- [ ] Đo từng map ở ba mức: dưới, đúng và trên lực chiến đề xuất.

## Thiết kế phần dùng chung

### Màn hình dạng danh sách

Dùng cho: túi trữ vật (9B), shop (11), rèn (13), công thức (14).

- Danh sách bên trái, chi tiết và so sánh bên phải. Màn hình dọc thì chi tiết trượt lên từ dưới.
- Phần chung chỉ lo khung: danh sách, lọc, sắp xếp, món đang chọn, điều hướng bằng chuột, bàn phím và cảm ứng.
- Mỗi màn hình tự đưa vào danh sách món, phần chi tiết và các nút hành động. Khung chung không hỏi đang là túi hay shop.
- Làm túi trước, rồi chỉnh lại khung khi làm shop. Không đoán trước nhu cầu của màn rèn và công thức.

### Bộ bốc thưởng

Dùng cho: rương nhiều tầng (6), đồ rơi (9B), hàng trong shop (11), Đổ thạch (13).

- Phase 6 viết bảng tỉ lệ và hàm bốc cho rương. Phase này là trường hợp thứ hai nên mới tách phần chung ra, và rương chuyển sang dùng nó.
- Bảng thưởng là dữ liệu: danh sách phần thưởng kèm trọng số. Tỉ lệ hiển thị tính ra từ chính trọng số đó, không viết tay.
- Nguồn số ngẫu nhiên truyền từ ngoài vào, để script chạy lại được cùng một kết quả.
- Bảo hiểm chưa làm ở đây, vì chỉ Đổ thạch cần. Phase 13 thêm vào.

## Tiêu chí xong

- Đúng lực chiến đề xuất thì thắng được khi chơi khá, thấp hơn nhiều thì rất khó.
- Bốc hàng chục nghìn lần bằng script, tỉ lệ thật khớp với tỉ lệ hiển thị.
- Bản lưu của Phase 9A mở được, không mất dữ liệu.
- Bản lưu có túi đầy vẫn đọc và ghi nhanh.
- Túi dùng được trên điện thoại ở cả màn hình ngang và dọc.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Số ô trang bị | 3 ô trước, thêm sau khi thấy vui |
| Trang bị có đổi hình nhân vật không | Chưa. Vương Lâm đang dùng sprite sheet nguyên người, nên đổi từng món phải vẽ lại cả bộ ảnh |
| Trang bị pháp kiếm có cho sẵn một kỹ năng thường khi vào trận không | Bàn lại. Từ bản 0.85.0 người chơi vào trận không có kỹ năng thường nào |
| Túi đầy lúc kết thúc ván thì sao | Bảng tổng kết cho đổi lấy món trong túi. Món không lấy thì tự bán, để không mất trắng |

## Backlog của phase

- Chưa có. Pháp bảo có kỹ năng chủ động đã chuyển sang backlog của Phase 14.

## Ghi chú

- Mục 1 đến 3 làm trước, vì lực chiến và cân bằng cần có trang bị thật để đo.
