# Kế hoạch phát triển

Cập nhật: 2026-12-24. Đây là mục lục và thứ tự làm. Mỗi phase có một file riêng, gồm checklist, tiêu chí xong, những điều cần chốt, backlog và ghi chú.

## Thứ tự làm

| Phase | Nội dung | Cỡ | Cần có trước | Trạng thái |
| --- | --- | --- | --- | --- |
| 1-4 | Nhân vật, chiến đấu, bầy quái, vũ khí, lên cấp, boss, vòng chơi | | | Xong. Phase 4 đã commit ở bản 0.16.1 |
| [5](phase-05-luu-tru-cai-dat-am-thanh.md) | Lưu dữ liệu, kỷ lục, cài đặt, nhạc nền, bảng tổng kết chi tiết, bài chơi thử tự động | Vừa | 4 | Tiếp theo |
| [5B](phase-05b-nen-mo-rong.md) | Nền mở rộng: gỡ những chỗ đang viết cứng trước khi thêm tính năng | Vừa | 5 | Chưa làm |
| [6](phase-06-boss-giai-doan-2-tinh-anh.md) | Boss giai đoạn 2, tinh anh, rương thưởng, Phản đạn, Thẻ Nghịch Thiên, hình boss mới | Lớn | 5B | Chưa làm |
| [8](phase-08-chon-map-loading.md) | Chọn map, thông tin map, màn hình loading, cảnh boss xuất hiện | Lớn | 5, 6 | Chưa làm |
| [8B](phase-08b-chuong-1-ban-nho.md) | Bản nhỏ của Chương 1 để thử xem có vui không | Vừa | 8 | Chưa làm |
| [9](phase-09-canh-gioi-trang-bi.md) | Tiền, tu luyện, cảnh giới, độ kiếp và Tâm ma, Thiên Nghịch Châu, trang bị, lực chiến | Lớn | 5, 8, 8B | Chưa làm |
| [10](phase-10-thon-npc-hoi-thoai.md) | Thôn đi lại được, NPC, hội thoại, bản đầy đủ | Lớn | 8, 8B | Chưa làm |
| [11](phase-11-nhiem-vu-shop-ren.md) | Nhiệm vụ, shop, nâng cấp trang bị, luyện đan, rèn pháp bảo, Đổ thạch | Lớn | 9, 10 | Chưa làm |
| [12](phase-12-chuong-1.md) | Chương 1 hoàn chỉnh | Lớn | 8 đến 11 | Chưa làm |
| Sau đó | Chương 2 đến 5, mỗi chương một phase | | 12 | Mới có dàn ý |

Phase 7 (nâng cấp vĩnh viễn) đã gộp vào Phase 9, nên không còn số 7.

File đi kèm:

- [cot-truyen.md](cot-truyen.md): cốt truyện 5 chương, địa điểm và NPC.
- [backlog.md](backlog.md): việc chưa xếp vào phase nào.
- [phan-tich-phase-9-11.md](phan-tich-phase-9-11.md): khối lượng Phase 9 và 11, kèm đề xuất chia nhỏ. Chưa chốt.

## Vì sao xếp như vậy

1. **Lưu dữ liệu đi đầu**, vì tiền, trang bị, nhiệm vụ và tiến độ truyện đều cần chỗ lưu.
2. **Gỡ chỗ viết cứng trước khi thêm tính năng.** Phase 6 đã cần đòn nhiều vùng cảnh báo, chỉ số có nhiều nguồn và vật phẩm mới. Sửa nền lúc còn ít nội dung thì rẻ hơn.
3. **Boss và tinh anh đi trước map.** Hai phần này cảm nhận được ngay, và map sau này dùng lại tinh anh, rương và boss nhiều giai đoạn.
4. **Bản nhỏ của Chương 1 đi ngay sau map**, để biết sớm hướng cốt truyện có vui không, trước khi đầu tư vào trang bị và shop.
5. **Map đi trước thôn.** Hiện `ArenaBuilder` chỉ dựng được đúng một sân cố định. Phase 8 biến sân thành dữ liệu, và thôn dùng lại cách dựng đó.
6. **Nâng cấp vĩnh viễn gộp vào cảnh giới**, vì nhiều lớp cộng chỉ số riêng rẽ rất khó cân bằng.
7. **Thôn đi trước nhiệm vụ và shop**, vì cả hai đều do NPC đưa ra.
8. **Chương 1 đầy đủ ở cuối**, khi đã đủ hệ thống. Lúc đó chủ yếu là làm nội dung.

## Ý tưởng nằm ở đâu

| Ý tưởng | Phase |
| --- | --- |
| Lưu dữ liệu và kỷ lục (đề xuất 1) | 5 |
| Boss giai đoạn 2 (đề xuất 2) | 6 |
| Tinh anh giữa màn, rương thưởng (đề xuất 3) | 6 |
| Nâng cấp vĩnh viễn (đề xuất 4) | 9 |
| Nhạc nền và thanh âm lượng (đề xuất 5) | 5 |
| Bảng tổng kết chi tiết (đề xuất 6) | 5 |
| Menu, Save, Load, Setting | 5 |
| Trang loading, cảnh thông báo khi đánh boss | 8 |
| Chọn map lớn rồi map nhỏ, theo cốt truyện | 8, nội dung ở 12 |
| Thông tin map: quái, điểm mạnh yếu, lực chiến đề xuất, đồ rơi | 8, lực chiến và đồ rơi thật ở 9 |
| Yếu tố RPG: cảnh giới, độ kiếp, trang bị có dòng thuộc tính và bộ | 9 |
| NPC có thoại mới sau mỗi ván | 10 |
| Luyện đan, rèn pháp bảo | 11 |
| Thành trấn đi lại được, NPC, hội thoại NPC và boss | 10 |
| Phản đạn, Thẻ Nghịch Thiên | 6 |
| Tâm ma, Thiên Nghịch Châu | 9 |
| Bài chơi thử tự động | 5 |
| Rương nhiều tầng | 6 |
| Đổ thạch | 11 |
| Cộng hưởng vũ khí, gacha Cơ Duyên | [backlog](backlog.md) |
| Nhiệm vụ, giao dịch, shop, nâng cấp trang bị | 11 |
| Hình Yêu Vương bằng nb3-pixel-character-craft | 6 |
| Ngũ hành, linh thú, kỳ ngộ, đồ giám và thành tựu, nhân vật khác biệt hơn | [backlog](backlog.md) |

## Điều đã chốt

- Thành trấn là bản đồ nhân vật đi lại được, không phải menu NPC.
- Nhân vật chính là Vương Lâm. Cốt truyện theo Tiên Nghịch và giữ tên theo tác phẩm, vì đây là dự án cá nhân.
- Đã duyệt dàn ý 5 chương. Làm trước chỉ Chương 1: 1 thôn nhỏ, 3 NPC, 2 map, 1 boss.
- Đồng ý thử nb3-pixel-character-craft cho riêng Yêu Vương, dùng chế độ Gemini miễn phí.
- Tối ưu và tạo thêm kỹ năng để giai đoạn sau.
- Ngày 2026-12-24: gộp nâng cấp vĩnh viễn vào cảnh giới, làm bản nhỏ của Chương 1 sau Phase 8, thêm Phản đạn, Thẻ Nghịch Thiên, Tâm ma, Thiên Nghịch Châu và bài chơi thử tự động.
- Ngày 2026-12-24: gacha chỉ dùng tiền kiếm trong game. Rương nhiều tầng ở Phase 6, Đổ thạch ở Phase 11, Cơ Duyên để backlog.

## Điều cần chốt sớm

Chi tiết nằm trong từng phase. Các câu dưới đây ảnh hưởng tới nhiều phase:

| Câu hỏi | Gợi ý | Cần trước phase |
| --- | --- | --- |
| Lưu một hồ sơ tự động hay nhiều ô lưu? | 3 ô, mỗi ô tự lưu | 5 |
| Tiền tên gì? "Linh Thạch" đang là tên viên XP. | Đổi viên XP thành "Linh Khí", để Linh Thạch làm tiền | 9 |
| Kiếm Tu và Pháp Tu còn vai trò gì khi nhân vật chính là Vương Lâm? | Giữ cho chế độ chơi tự do, cốt truyện dùng Vương Lâm | 8B |
| Cửu U Yêu Vương nằm ở đâu trong cốt truyện? | Giữ ở Màn 1 chơi tự do, Chương 1 có boss riêng | 12 |

## Quy tắc mở rộng

Người dùng yêu cầu ngày 2026-12-24: không làm theo hướng viết cứng.

- Nội dung là dữ liệu, engine là cách hoạt động. Engine không hỏi mã cụ thể như `ngu_kiem` hay `dan_duoc`, chỉ hỏi kiểu.
- Mỗi kiểu có một bộ xử lý nằm một chỗ. Thiếu bộ xử lý thì TypeScript phải báo lỗi, không có nhánh mặc định âm thầm.
- Dữ liệu lưu dùng mã ổn định, không dùng tên hiển thị hay số thứ tự. Đổi mã thì phải có bước nâng cấp bản lưu.
- Không làm khung tổng quát khi mới có một trường hợp.

## Quy tắc khi làm một phase

- Mỗi phase một thread và một branch riêng. Chỉ commit, push hoặc mở PR khi người dùng yêu cầu.
- Trước khi bắt đầu, chốt mục "Cần chốt" của phase đó.
- Tên riêng của tác phẩm và mọi lời thoại nằm trong file dữ liệu, để đổi tên được nếu sau này phát hành thương mại.
- Nội dung mới có quái, boss, chỉ số hoặc phần thưởng thì phải chạy lại máy chơi thử (skill `balance-game`).
- Xong phase: `npx tsc --noEmit`, `npm run build`, `npm run check:docs` đều đạt, đã chơi thử trên trình duyệt ở cả màn hình ngang và dọc, đã tăng version và ghi `CHANGELOG.md`.
- Đánh dấu checklist trong file phase và cập nhật cột trạng thái ở bảng trên.
