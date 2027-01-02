# Phân tích khối lượng Phase 9 và Phase 11

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** tài liệu lịch sử. Phase 11 và 13 đã bỏ, đừng dùng file này để biết việc còn lại.

Ngày 2026-12-24. Người dùng đã chốt cách chia và các file phase đã sửa theo. File này giữ lại lý do và chỗ tra cứu. "Phase 9" và "Phase 11" ở đây là bản cũ, trước khi chia.

> Một phần đã thay đổi ngày 2026-12-26: độ kiếp và bản đầu của Tâm ma nay ở [Phase 9A](phase-09a-tien-tu-luyen.md). Số liệu dưới đây giữ nguyên như lúc phân tích.

## Kết luận

Hai phase có 64 mục, trong khi Chương 1 chỉ cần khoảng 40 mục. 24 mục còn lại nên làm sau khi Chương 1 chơi được. Cả hai phase được tách nhỏ, vì mỗi phase cũ chứa nhiều hệ thống không phụ thuộc nhau.

## Khối lượng từng phần

Độ khó tính theo mức đụng vào code và công cân bằng, là ước lượng khi đọc code bản 0.16.1. "Chương 1" là phần cần có để chơi trọn Chương 1.

### Phase 9: 37 mục, 9 phần

| Phần | Mục | Độ khó | Chương 1 | Nhận xét |
| --- | --- | --- | --- | --- |
| 1. Bảng chỉ số | 2 | Thấp | Cần | Nền đã làm ở Phase 5B |
| 2. Tiền | 4 | Thấp | Cần | Nghe sự kiện quái chết của Phase 5B |
| 3. Tu luyện, cảnh giới | 9 | Vừa | Cần 6 | Chương 1 chỉ dùng Ngưng Khí và một lần đột phá. Hệ thống chiêu mới và hiệu ứng theo cảnh giới để sau được |
| 4. Độ kiếp, Tâm ma | 4 | Rất cao | Cần 1 | Tâm ma cần bản dành cho địch của từng kiểu kỹ năng. Đây là phần đắt nhất của cả hai phase |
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
3. **Bản lưu phình ra:** tiền, cảnh giới, túi đồ, bộ kỹ năng gần nhất, nhiệm vụ, hàng trong shop, lượt bảo hiểm.

## Chỗ chưa khớp và cách sửa

| Chỗ chưa khớp | Cách sửa |
| --- | --- |
| Đột phá cần boss chương, nhưng boss đó tới Phase 12 mới có | Điều kiện đột phá là dữ liệu. 9A thử bằng boss sẵn có, Phase 12 gắn boss chương và trận độ kiếp |
| Bán đồ hàng loạt có trước công thức giá | Công thức giá chuyển lên 9B, Phase 11 dùng lại |
| Nguyên liệu rơi trước khi có chỗ dùng | Nguyên liệu theo map chuyển sang Phase 14, cùng chỗ với công thức |
| Khai báo đủ 5 cảnh giới quá sớm | 9A chỉ có Ngưng Khí và một tầng Trúc Cơ làm đích |
| Rèn cần nguyên liệu, nhưng nguyên liệu nằm ở Phase 14, trong khi hai phase phải độc lập | Phase 13 có nguyên liệu chung riêng, lấy từ phân giải và đá vỡ |
| HUD của thôn cần tiền, cảnh giới và túi đồ | Phase 10 ghi rõ cần 9A và 9B |

Hai dòng cuối được tìm thấy khi tách file, không có trong bản phân tích đầu tiên.

## Mỗi phần cũ nay nằm ở đâu

Không mục nào bị bỏ. Số trong ngoặc là số mục.

| Phần cũ | Nơi mới |
| --- | --- |
| 9.1 Bảng chỉ số (2), 9.2 Tiền (4), 9.5 Thiên Nghịch Châu (4) | 9A |
| 9.3 Tu luyện, cảnh giới (9) | 9A (6), 15 (3: tách chiêu, mở chiêu mới, hiệu ứng theo cảnh giới) |
| 9.4 Độ kiếp, Tâm ma (4) | 12 (1: trận độ kiếp), 15 (3: Tâm ma) |
| 9.6 Trang bị (5) | 9B (4), 14 (1: bộ trang bị) |
| 9.7 Đồ rơi (4) | 9B (3), 14 (1: nguyên liệu theo map) |
| 9.8 Lực chiến (3), 9.9 Cân bằng (2) | 9B |
| 11.1 Nhiệm vụ (5), 11.2 Shop (3), 11.5 Tu luyện vào thôn (1) | 11 |
| 11.3 Thợ rèn (3), 11.6 Đổ thạch (8) | 13 |
| 11.4 Luyện đan, pháp bảo (4) | 14 |
| 11.7 Cân bằng tiền (3) | 11 (2), 13 (1: mô phỏng Đổ thạch) |

## Khối lượng sau khi chia

Không tính mục "Đã thảo luận với người dùng" có ở đầu mỗi phase.

| Phase | Mục cũ | Mục thêm | Tổng |
| --- | --- | --- | --- |
| 9A | 16 | 4: cửa giao dịch, đo cảnh giới bằng máy chơi thử, mở khoá nhân vật và skin (2) | 20 |
| 9B | 12 | 3: công thức giá, màn hình danh sách, bộ bốc thưởng | 15 |
| 11 | 11 | 0 | 11 |
| 12, phần chuyển sang | 1 | 0 | 1 |
| **Trước khi xong Chương 1** | **40** | **7** | **47** |
| 13 | 12 | 1: nguyên liệu chung | 13 |
| 14 | 6 | 0 | 6 |
| 15 | 6 | 1: đo từng kiểu đòn của Tâm ma | 7 |
| **Sau Chương 1** | **24** | **2** | **26** |

Trước Chương 1 còn 47 mục thay vì 64. Năm mục thêm là phần dùng chung và phần đo, làm một lần rồi các phase sau dùng lại. Hai mục còn lại là mở khoá nhân vật và skin, người dùng yêu cầu ngày 2026-12-24. Trần sức mạnh không tính là mục thêm, vì nó mở rộng mục "không quá khoảng 30%" đã có.

## Đã chốt

Người dùng đồng ý cả ba gợi ý ngày 2026-12-24:

- Dời Đổ thạch ra sau Chương 1.
- Dời Tâm ma ra sau Chương 1, thay bằng trận độ kiếp né sét.
- Chương 1 chưa cần cường hoá trang bị.
