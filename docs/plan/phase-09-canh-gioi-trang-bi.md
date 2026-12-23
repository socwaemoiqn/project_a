# Phase 9: Tu luyện, cảnh giới, trang bị và đồ rơi

**Mục tiêu:** thêm chiều sâu RPG. Người chơi mạnh lên theo cảnh giới, boss rơi trang bị, và mỗi map có mức lực chiến đề xuất.

**Cần có trước:** Phase 5 (nơi lưu), Phase 8 (map), Phase 8B (biết chắc hướng cốt truyện vui). Phase này gồm cả phần nâng cấp vĩnh viễn, trước đây là Phase 7. **Cỡ:** lớn.

## Checklist theo thứ tự

### 1. Một nơi tính chỉ số
- [ ] Dùng bảng chỉ số của Phase 5B, thêm các nguồn mới để có đủ: nhân vật, cảnh giới, trang bị, tu vi trong ván.
- [ ] Màn hình nhân vật hiện chỉ số cuối cùng và từng nguồn.

### 2. Tiền
- [ ] Chốt tên tiền và đổi chữ trong `locale.ts` nếu cần. "Linh Thạch" đang là tên viên XP.
- [ ] Nhận tiền từ quái, tinh anh và boss, cộng thẳng chứ không rơi ra sân. Thua vẫn giữ toàn bộ, thắng thì thưởng thêm.
- [ ] HUD hiện tiền trong ván. Bảng tổng kết hiện tiền nhận được và tổng đang có.
- [ ] Ván dùng công cụ Debug không nhận tiền, theo cùng luật với kỷ lục.

### 3. Tu luyện và cảnh giới (nâng cấp vĩnh viễn)
- [ ] Khai báo trong dữ liệu: Ngưng Khí, Trúc Cơ, Kết Đan, Nguyên Anh, Hoá Thần, mỗi cảnh giới có nhiều tầng.
- [ ] Dùng tiền để tu luyện lên từng tầng. Mỗi tầng tăng chỉ số và cho chọn một hướng: sát thương, máu, tốc độ hoặc hồi chiêu.
- [ ] Đột phá cảnh giới cần đủ tầng, thắng boss của chương và qua trận độ kiếp.
- [ ] Nút tán công: trả lại toàn bộ tiền để chọn hướng khác. Giữ nguyên cảnh giới.
- [ ] Tổng lợi ích của mỗi chỉ số trong một cảnh giới không quá khoảng 30%, để kỹ năng vẫn quan trọng.
- [ ] Viết màn hình tu luyện thành component riêng, vì Phase 11 dời nó vào một NPC.
- [ ] Tách chiêu theo kiểu giống vũ khí ở Phase 5B, để chiêu mới là dữ liệu và nhân vật đổi được chiêu.
- [ ] Đột phá mở vùng mới và mở chiêu mới.
- [ ] Đổi hiệu ứng quanh nhân vật theo cảnh giới.

### 4. Độ kiếp và Tâm ma
- [ ] Độ kiếp là một trận đặc biệt khi đột phá: vừa né thiên lôi vừa đánh Tâm ma. Thua thì thử lại được, không mất gì.
- [ ] Tâm ma là bóng tối của chính người chơi, dùng bộ vũ khí của ván thắng gần nhất. Lưu bộ vũ khí này vào bản lưu.
- [ ] Vũ khí của Tâm ma phải có cảnh báo và né được, nên cần phiên bản dành cho địch chứ không dùng thẳng sát thương của người chơi.
- [ ] Chưa thắng ván nào thì Tâm ma dùng vũ khí khởi đầu của nhân vật.

### 5. Thiên Nghịch Châu
- [ ] Mỗi ván một lần: khi sắp chết, thời gian quay ngược vài giây. Người chơi về vị trí và lượng máu lúc đó, quái quanh đó bị đẩy lùi.
- [ ] Ghi vị trí và máu của người chơi vào một vòng đệm cố định, không cấp phát khi đang chơi. Không tua ngược cả bầy quái.
- [ ] Mở khoá theo cốt truyện. HUD hiện còn hay đã dùng.
- [ ] Máy chơi thử đo cả khi có và không có Thiên Nghịch Châu.

### 6. Trang bị
- [ ] Ba ô để bắt đầu: pháp kiếm, đạo bào, ngọc bội.
- [ ] Bốn phẩm chất, có số dòng thuộc tính tăng dần. Dòng thuộc tính bốc ngẫu nhiên trong khoảng cho trước.
- [ ] Mỗi món lưu mã mẫu, phẩm chất, cấp cường hoá và các dòng đã bốc.
- [ ] Bộ trang bị: mặc đủ số món thì có hiệu ứng thêm. Bắt đầu với 2 bộ.
- [ ] Túi trữ vật: xem, so với món đang mặc, mặc, khoá, bán hàng loạt. Có giới hạn số món.

### 7. Đồ rơi
- [ ] Bảng rơi khai báo theo map: boss chắc chắn rơi một món, tinh anh có tỉ lệ.
- [ ] Mỗi map rơi nguyên liệu riêng, dùng cho luyện đan và rèn pháp bảo ở Phase 11.
- [ ] Đồ nhặt trong ván được giữ kể cả khi thua.
- [ ] Bảng tổng kết hiện đồ nhận được. Màn hình thông tin map hiện danh sách đồ có thể rơi.

### 8. Lực chiến
- [ ] Công thức một con số từ chỉ số cuối cùng, chỉ để so sánh và không tham gia tính sát thương.
- [ ] Mức đề xuất của mỗi map lấy từ kết quả máy chơi thử, không đoán.
- [ ] Màn hình chọn map đổi màu khi người chơi yếu hơn mức đề xuất.

### 9. Cân bằng
- [ ] Máy chơi thử nhận được bộ trang bị và cảnh giới giả lập.
- [ ] Đo từng map ở ba mức: dưới, đúng và trên lực chiến đề xuất.

## Tiêu chí xong

- Đúng lực chiến đề xuất thì thắng được khi chơi khá, thấp hơn nhiều thì rất khó.
- Chưa tu luyện gì vẫn thắng được Màn 1, và sau 2 đến 3 ván đầu lên được ít nhất một tầng.
- Bản lưu của Phase 5 đến 8B mở được, không mất dữ liệu.
- Bản lưu có túi đầy vẫn đọc và ghi nhanh.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Tên tiền | Gọi tiền là Linh Thạch vì hợp truyện tu tiên, và đổi viên XP thành Linh Khí |
| Số ô trang bị | 3 ô trước, thêm sau khi thấy vui |
| Trang bị có đổi hình nhân vật không | Chưa. Vương Lâm đang dùng sprite sheet nguyên người, nên đổi từng món phải vẽ lại cả bộ ảnh |
| Trang bị pháp kiếm có đổi vũ khí khởi đầu không | Có, đây là cách rẻ để mỗi ván khác nhau |

## Backlog của phase

- Pháp bảo khác có kỹ năng chủ động.

## Ghi chú

- Người dùng đã đồng ý gộp nâng cấp vĩnh viễn vào cảnh giới, để bớt một lớp chỉ số. Cách này khớp với 5 chương vì mỗi chương ứng với một cảnh giới.
- Số tầng của mỗi cảnh giới cần người dùng soát theo truyện.
- Phase này lớn. Có thể tách thành hai branch: mục 1 đến 5 trước, mục 6 đến 9 sau.
- Làm mục 1 trước mọi thứ khác. Chỉ số nằm rải rác thì về sau rất khó cân bằng.
