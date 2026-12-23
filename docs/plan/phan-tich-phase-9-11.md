# Phân tích khối lượng Phase 9 và Phase 11

Ngày 2026-12-24. File này dùng để bàn giao cho thread mới, nơi sẽ tối ưu hai phase. Phần "Đề xuất" chưa được người dùng chốt, nên các file phase chưa sửa theo.

## Kết luận

Hai phase có 64 mục, trong khi Chương 1 chỉ cần khoảng 40 mục. 24 mục còn lại nên làm sau khi Chương 1 chơi được. Cả hai phase nên tách nhỏ, vì mỗi phase hiện chứa nhiều hệ thống không phụ thuộc nhau.

## Khối lượng từng phần

Độ khó tính theo mức đụng vào code và công cân bằng, là ước lượng khi đọc code bản 0.16.1. "Chương 1" là phần cần có để chơi trọn Chương 1.

### Phase 9: 37 mục, 9 phần

| Phần | Mục | Độ khó | Chương 1 | Nhận xét |
| --- | --- | --- | --- | --- |
| 1. Bảng chỉ số | 2 | Thấp | Cần | Nền đã làm ở Phase 5B |
| 2. Tiền | 4 | Thấp | Cần | Nghe sự kiện quái chết của Phase 5B |
| 3. Tu luyện, cảnh giới | 9 | Vừa | Cần 6 | Chương 1 chỉ dùng Ngưng Khí và một lần đột phá. Hệ thống chiêu mới và hiệu ứng theo cảnh giới để sau được |
| 4. Độ kiếp, Tâm ma | 4 | Rất cao | Cần 1 | Tâm ma cần bản dành cho địch của từng kiểu vũ khí. Đây là phần đắt nhất của cả hai phase |
| 5. Thiên Nghịch Châu | 4 | Vừa | Cần | Là bảo vật chính của Chương 1 |
| 6. Trang bị | 5 | Cao | Cần 4 | Túi trữ vật là màn hình phức tạp nhất. Bộ trang bị để sau được |
| 7. Đồ rơi | 4 | Vừa | Cần 3 | Nguyên liệu chưa có chỗ dùng cho tới Phase 11 |
| 8. Lực chiến | 3 | Vừa | Cần | Phụ thuộc kết quả cân bằng |
| 9. Cân bằng | 2 | Cao | Cần | Số tổ hợp phải đo tăng theo số nguồn chỉ số |

### Phase 11: 27 mục, 7 phần

| Phần | Mục | Độ khó | Chương 1 | Nhận xét |
| --- | --- | --- | --- | --- |
| 1. Nhiệm vụ | 5 | Vừa | Cần | Cốt truyện không chạy được nếu thiếu |
| 2. Shop | 3 | Vừa | Cần | Chỗ tiêu tiền thứ hai, sau tu luyện |
| 3. Thợ rèn | 3 | Vừa | Để sau | Thêm một lớp sức mạnh phải cân bằng |
| 4. Luyện đan, pháp bảo | 4 | Cao | Để sau | Lý Mộ Uyển tới Chương 4 mới xuất hiện |
| 5. Đưa tu luyện vào thôn | 1 | Thấp | Cần | Chỉ dời màn hình |
| 6. Đổ thạch | 8 | Cao | Để sau | Độc lập với cốt truyện, nên dời được mà không vướng gì |
| 7. Cân bằng tiền | 3 | Vừa | Cần 2 | Mục mô phỏng Đổ thạch đi theo Đổ thạch |

## Vì sao đang nặng

1. **Nhiều lớp sức mạnh cùng lúc:** cảnh giới, trang bị, dòng thuộc tính, bộ, cường hoá, đan dược, pháp bảo. Mỗi lớp thêm vào phải đo lại mọi map.
2. **Nhiều màn hình mới:** Phase 9 cần nhân vật, tu luyện và túi trữ vật. Phase 11 cần sổ nhiệm vụ, shop, rèn, công thức và Đổ thạch. Mỗi màn hình phải chạy được với chuột, bàn phím, cảm ứng, màn hình ngang và dọc.
3. **Bản lưu phình ra:** tiền, cảnh giới, túi đồ, bộ vũ khí gần nhất, nhiệm vụ, hàng trong shop, lượt bảo hiểm.

## Chỗ kế hoạch chưa khớp

- [ ] Đột phá cần thắng boss của chương, nhưng boss đó tới Phase 12 mới có. Phase 9 không kiểm tra trọn được.
- [ ] Phase 9 có bán đồ hàng loạt, còn công thức giá nằm ở Phase 11.
- [ ] Phase 9 rơi nguyên liệu, nhưng Phase 11 mới có chỗ dùng.
- [ ] Phase 9 khai báo đủ 5 cảnh giới, trong khi chỉ Chương 1 được làm trước.

## Đề xuất chia lại

| Phase mới | Nội dung | Mục |
| --- | --- | --- |
| 9A. Tiền và tu luyện | Bảng chỉ số, tiền, cảnh giới Ngưng Khí, Thiên Nghịch Châu | 16 |
| 9B. Trang bị | 3 ô trang bị, túi trữ vật, đồ rơi, lực chiến, cân bằng | 12 |
| 10. Thôn, NPC, hội thoại | Giữ nguyên | |
| 11. Nhiệm vụ và shop | Nhiệm vụ, shop, đưa tu luyện vào thôn, bảng thu chi | 11 |
| 12. Chương 1 | Thêm trận độ kiếp bản đơn giản ở cuối chương: chỉ né thiên lôi, dùng lại Thiên Phạt của Phase 6 | thêm 1 |
| 13. Rèn và Đổ thạch | Cường hoá, phân giải, bốc lại dòng, Đổ thạch | 12 |
| 14. Luyện đan và pháp bảo | Nguyên liệu, công thức, luyện đan, pháp bảo, bộ trang bị | 6 |
| 15. Tâm ma và chiêu mới | Tâm ma dùng bộ vũ khí của người chơi, chiêu theo cảnh giới | 6 |

Phase 13 đến 15 độc lập với nhau, nên chọn làm cái nào trước cũng được, kể cả xen giữa các chương sau.

Số mục khớp với hiện tại: 16 + 12 + 1 + 3 mục nhóm chiêu + 3 mục Tâm ma + 1 bộ trang bị + 1 nguyên liệu là 37 của Phase 9. 11 + 12 + 4 là 27 của Phase 11.

## Cách làm gọn hơn

- **Một màn hình dạng danh sách dùng chung** cho túi đồ, shop, rèn và công thức: danh sách bên trái, chi tiết và so sánh bên phải.
- **Một bộ bốc thưởng dùng chung** cho đồ rơi, rương, hàng trong shop và Đổ thạch, có sẵn tỉ lệ hiển thị và bảo hiểm.
- **Mọi giao dịch qua một cửa:** kiểm tra đủ tiền, trừ, trao đồ rồi lưu một lần. Tránh tiền âm và nhận thưởng hai lần.
- **Trần sức mạnh chung** cho mọi nguồn ngoài ván, thay vì đặt riêng cho từng hệ thống. Thêm hệ thống mới thì chia lại phần, không cộng thêm.

## Việc cho thread mới

- [ ] Người dùng chốt ba câu ở dưới.
- [ ] Tách file phase 9 thành 9A và 9B, thu gọn phase 11, tạo phase 13 đến 15. Không làm mất mục nào.
- [ ] Sửa bốn chỗ chưa khớp ở trên.
- [ ] Thiết kế bốn phần dùng chung ở mục "Cách làm gọn hơn", rồi ghi vào phase dùng tới đầu tiên.
- [ ] Cập nhật bảng thứ tự và bảng ý tưởng trong [README.md](README.md), cùng [backlog.md](backlog.md).
- [ ] Chỉ sửa kế hoạch, không viết tính năng.

## Cần người dùng chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Dời Đổ thạch ra sau Chương 1? | Có. Nó không ảnh hưởng cốt truyện và có 8 mục |
| Dời Tâm ma ra sau Chương 1, thay bằng độ kiếp né sét? | Có. Đây là phần đắt nhất, và lúc đó đã có nhiều vũ khí để Tâm ma dùng |
| Cường hoá trang bị có cần cho Chương 1 không? | Chưa. Tu luyện và shop đã đủ chỗ tiêu tiền |
