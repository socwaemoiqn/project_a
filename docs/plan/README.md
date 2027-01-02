# Kế hoạch phát triển

Cập nhật: 2026-12-30 (rà lại theo code bản 0.175.0). Đây là mục lục và thứ tự làm. Mỗi phase có một file riêng, gồm rủi ro cần thảo luận, checklist, tiêu chí xong, những điều cần chốt, backlog và ghi chú.

**Đã làm thêm từ 0.176.0 tới 0.240.0** (ghi ngày 2027-01-02, xem chi tiết ở CHANGELOG.md): Chương 2 với tám ải và Phường thị, cường hóa trang bị bằng Huyền Tinh, luyện đan, Cực Cảnh, Truy nã, cây Thể Tu tới Thần Thể, thẻ Cơ Duyên và dị tượng mới, đợt đầu của Mảnh công pháp và trang Kỹ năng (Yếu quyết chưa làm), tài khoản lưu online và bảng xếp hạng. Bảng dưới đây chưa được rà lại từ bản 0.175.0.

## Thứ tự làm

| Phase | Nội dung | Cỡ | Cần có trước | Trạng thái |
| --- | --- | --- | --- | --- |
| 1-4 | Nhân vật, chiến đấu, bầy quái, kỹ năng, lên cấp, boss, vòng chơi | | | Xong. Phase 4 đã commit ở bản 0.16.1 |
| [5](phase-05-luu-tru-cai-dat-am-thanh.md) | Lưu dữ liệu, kỷ lục, cài đặt, nhạc nền, bảng tổng kết chi tiết, bài chơi thử tự động | Vừa | 4 | Xong. Bản 0.24.0 |
| [5B](phase-05b-nen-mo-rong.md) | Nền mở rộng: gỡ những chỗ đang viết cứng trước khi thêm tính năng | Vừa | 5 | Xong, bản 0.27.1 và 0.27.2 |
| [6](phase-06-boss-giai-doan-2-tinh-anh.md) | Boss giai đoạn 2, tinh anh, rương thưởng, Phản đạn, Thẻ Nghịch Thiên, hình boss mới | Lớn | 5B | Xong. Đợt 1 (boss giai đoạn 2, Phản đạn) ở bản 0.32.0, đợt 2 (tinh anh, rương) ở bản 0.33.0, đợt 3 (Thẻ Nghịch Thiên) ở bản 0.35.0. Hình boss mới ở bản 0.37.0, tuyệt kỹ của boss ở bản 0.38.0 và 0.41.0 |
| [6B](phase-06b-kho-ky-nang.md) | Kho kỹ năng mở dần, chọn bộ kỹ năng trước màn, chiêu mới từng đợt | Lớn | 6 | Gần xong: chiêu cho E và R, kho mở dần, năm chiêu đầu game, Cơ Duyên 19 thẻ. Còn Tàn Dạ, Lưu Nguyệt và chỉnh Giáng Long Chưởng |
| [6C](phase-06c-choi-lai.md) | Chơi lại nhiều lần: sự kiện giữa trận, nhiệm vụ nhỏ, cơ chế chiến đấu mới, dị tượng, thử thách, độ khó Thiên Kiếp, thử thách hằng ngày, vô tận | Lớn | Cơ Duyên (6B) | Dở dang: xong đợt 1, 2 (một phần), 4, đợt 5 (ba bậc độ khó, 0.150.0) và đợt 3 (dị tượng, 0.161.0). Còn Liên hoàn sát, bảo vệ dân làng, mưa sét, thử thách hằng ngày, vô tận |
| [6D](phase-06d-ngu-hanh.md) | Ngũ hành: mỗi chiêu một hệ, mỗi hệ một hiệu ứng bất lợi, khắc chế nhẹ | Vừa | Đợt 1 của 9A | Xong phần code (đợt 3 và đủ năm hệ ở 0.127.0). Chờ người dùng thử và đo lại |
| [8](phase-08-chon-map-loading.md) | Chọn map, thông tin map, màn hình loading, cảnh boss xuất hiện | Lớn | 5, 6 | Xong. Còn một việc tối ưu: chỉ tạo chỗ vẽ cho quái có trong ải |
| [8B](phase-08b-chuong-1-ban-nho.md) | Bản nhỏ của Chương 1 để thử xem có vui không | Vừa | 8 | Đã làm ở bản 0.57.0, kèm thôn 64 x 64 và phim mở đầu có lồng tiếng. Chờ người dùng chơi thử và trả lời ba câu cuối file |
| [8C](phase-08c-do-hoa.md) | Đại tu đồ hoạ: ánh sáng, chất liệu, nước, đèn, hạt | Lớn | 8, 8B | Xong. Đợt 1 (ánh sáng, hai mức đồ hoạ) ở bản 0.58.0, đợt 2 (thôn) ở bản 0.59.0, thôn ban đêm ở bản 0.60.0. Đợt 3 (sân đấu, chỉ đường) ở bản 0.61.0 |
| [8D](phase-08d-moi-truong.md) | Tương tác môi trường: cỏ rạp, đồ vỡ được, vết cháy, thú trong thôn, thùng dầu, nước dẫn điện, linh tuyền, cây đổ | Vừa | 8C | Xong bốn đợt (0.72.0), chưa cân bằng lại. Dân làng và ao trong thôn người dùng bảo chưa cần |
| [9A](phase-09a-tien-tu-luyen.md) | Tiền, tu luyện, cảnh giới Ngưng Khí, độ kiếp đánh Tâm ma và đột phá Trúc Cơ bốn phẩm, Thiên Nghịch Châu, skin có nội tại | Lớn | 5, 5B, 8B | Gần xong: tu luyện, độ kiếp, Trúc Cơ bốn phẩm, linh dược, Thương Các, Thiên Nghịch Châu, skin. Còn Định Thân Thuật cho Tâm ma, đo cân bằng và người dùng thử |
| [9B](phase-09b-trang-bi.md) | Trang bị, túi trữ vật, đồ rơi, lực chiến | Lớn | 6, 8, 9A | Gần xong (0.165.0 tới 0.170.0): sáu ô, bốn phẩm, hai bộ, đồ rơi, túi, ghép, lực chiến. Còn bán hàng loạt, ba dòng chỉ số đã hẹn, đo bậc Khó và Hiểm |
| [9C](phase-09c-cay-bi-dong.md) | Ba cây bị động: Thể Tu, Thần Thông, Đạo Tâm | Lớn | 9A, nên sau 9B | Đợt 1 xong (0.171.0): cây Thể Tu. Thần Thông và Đạo Tâm chưa làm |
| [10](phase-10-thon-npc-hoi-thoai.md) | Thôn đi lại được, NPC, hội thoại, bản đầy đủ | Lớn | 8, 8B, 9B | Dở dang: thôn đi lại được, truyền tống trận, thoại với cha và Tư Đồ Nam. Còn nhạc thôn, hệ NPC theo dữ liệu, thoại mới sau mỗi ván |
| [11](phase-11-nhiem-vu-shop.md) | Nhiệm vụ và shop | Vừa | 9B, 10 | Chưa làm |
| [12](phase-12-chuong-1.md) | Chương 1 hoàn chỉnh | Lớn | 6, 8 đến 11 | Dở dang: đủ 8 ải và boss. Còn hướng dẫn người mới, chuỗi nhiệm vụ chính, kết chương |
| [13](phase-13-ren-do-thach.md) | Rèn và Đổ thạch | Lớn | 11, 12 | Chưa làm |
| [14](phase-14-luyen-dan-phap-bao.md) | Luyện đan, pháp bảo, bộ trang bị | Vừa | 11, 12 | Chưa làm. Riêng bộ trang bị đã làm ở 9B |
| [15](phase-15-tam-ma-chieu-moi.md) | Tâm ma đánh bằng kỹ năng của người chơi, chiêu mới theo cảnh giới | Lớn | 9A, 12 | Dở dang: Tâm ma đã dùng chiêu của người chơi (0.120.0, 0.174.0), chưa dùng kỹ năng thường |
| [16](phase-16-co-op-2-nguoi.md) | Co-op 2 người: tạo phòng, vào bằng mã, đánh chung một map | Rất lớn | 8, 12 | Chưa làm |
| Sau đó | Chương 2 đến 5, mỗi chương một phase | | 12 | Mới có dàn ý |

**Thứ tự đề xuất từ ngày 2026-12-30,** người dùng đồng ý cập nhật tài liệu, các bước sau vẫn chỉ làm khi người dùng bảo:

1. Người dùng chơi thử (ngũ hành, Tâm ma, trang bị, độ khó mới), chỉnh theo góp ý. Đo cân bằng khi người dùng đồng ý.
2. Hoàn tất Chương 1: hướng dẫn người mới, chuỗi 5 đến 7 nhiệm vụ (chỉ lấy phần tối thiểu của Phase 11), NPC thứ ba, kết chương.
3. Sau đó mới chọn giữa thử thách hằng ngày và vô tận (6C), hai cây còn lại (9C), hoặc rèn (13).

**Thứ tự các đợt cũ (đã làm xong, giữ để tra),** người dùng chốt ngày 2026-12-26. Mỗi đợt chỉ bắt đầu khi người dùng bảo làm.

1. Xong ở bản 0.84.0. Chiêu và dọn code: xoá Kiếm Tu và Pháp Tu ([9A](phase-09a-tien-tu-luyen.md), mục 6), Bất Khuất Quyền ([6B](phase-06b-kho-ky-nang.md), mục 4C), Nhất Kiếm Trảm thay ở phím E rồi khoá Giáng Long Chưởng (6B, mục 4B).
2. (Xong ở 0.87.0) Đợt 1 của Phase 9A: tiền, tu luyện (mục 1 đến 4) và thôn bản tối thiểu (mục 3B: phím C, nút Về thôn, truyền tống trận, Luyện tập chỉ để thử). Kèm việc đổi cách mở Tịch Diệt Chỉ ([6B](phase-06b-kho-ky-nang.md), mục 4B).
   **Chen vào trước Ngũ hành,** người dùng chốt ngày 2026-12-26: ải thật của Thanh Mộc Giao Long, tách từ đợt 5. Hình sân đã dựng, kịch bản phim đã viết, cả hai chờ duyệt ([kịch bản ải](kich-ban-chuong-1.md), [phim](phim-giao-long.md)).
3. (Xong ở 0.92.0, phần hiển thị và Phòng thử ở 0.93.0, chờ người dùng chơi thử) Ngũ hành đợt 1: khung hiệu ứng, thử với Hỏa và Thủy ([6D](phase-06d-ngu-hanh.md)).
4. (Xong ở 0.94.0, chờ người dùng xem) Ngũ hành đợt 2: đủ các hệ, khắc chế, miễn nhiễm.
5. (Ba đợt xong ở 0.100.0, 0.101.0 và 0.102.0, chờ người dùng xem đợt 3) Các chiêu đầu game còn lại, làm ba đợt, và ẩn Bát Hoang Lục Hợp (6B, mục 4B).
6. Bản thử trận Tâm ma, người dùng chơi thử (9A, mục 4B).
7. Nơi bế quan, linh dược, Trúc Cơ Đan và đột phá bốn phẩm (9A, mục 4B).
8. Skin có nội tại (9A, mục 6). Đứng sau đột phá, vì Bạch Bào mở khi đột phá Trúc Cơ.
9. Thiên Nghịch Châu (9A, mục 5).
10. (Làm sớm ở 0.97.0, chờ người dùng thử) Ngũ hành đợt 3: kết hợp hệ.
11. Cơ Duyên (6B, mục 5).
12. Chơi lại nhiều lần ([6C](phase-06c-choi-lai.md)), từng đợt một.

Người dùng chốt cùng ngày: ngũ hành làm trước Tâm ma, và đồng ý thứ tự này sau khi rà lại toàn bộ kế hoạch.

Phase 7 (nâng cấp vĩnh viễn) đã gộp vào Phase 9A, nên không còn số 7.

Người dùng chốt ngày 2026-12-24: làm cho web trên máy tính trước, mobile tối ưu sau. Các mục về điện thoại, màn hình dọc và cảm ứng trong mọi file phase tạm gác, không tính vào tiêu chí xong.

Phase 13, 14, 15 và 16 độc lập với nhau, nên chọn làm cái nào trước cũng được, kể cả xen giữa các chương sau.

File đi kèm:

- [cot-truyen.md](cot-truyen.md): cốt truyện 5 chương, địa điểm và NPC.
- [chi-so-nhan-vat.md](chi-so-nhan-vat.md): bộ chỉ số nhân vật, cái nào giữ, gộp, bỏ. Đã duyệt, làm theo ba đợt.
- [kich-ban-chuong-1.md](kich-ban-chuong-1.md): danh sách ải, lời thoại và sân của Thanh Mộc Giao Long. Đã duyệt.
- [kich-ban-chuong-2.md](kich-ban-chuong-2.md): kịch bản Chương 2, lời thoại và phim chờ duyệt.
- [chuong-2-dot.md](chuong-2-dot.md): yêu cầu Chương 2 chia đợt, đợt 1 đã làm ở 0.177.0.
- [so-tay-chuong.md](so-tay-chuong.md): sổ tay tra nhanh khi làm chương mới.
- [cong-phap-yeu-quyet.md](cong-phap-yeu-quyet.md): mảnh công pháp tiến hóa chiêu ngũ hành và yếu quyết gắn cho E, R. Làm sau đợt cường hóa, khi người dùng bảo.
- [backlog.md](backlog.md): việc chưa xếp vào phase nào.
- [phan-tich-phase-9-11.md](phan-tich-phase-9-11.md): vì sao Phase 9 và 11 cũ được chia nhỏ, và mỗi phần cũ nay nằm ở đâu.

## Vì sao xếp như vậy

1. **Lưu dữ liệu đi đầu**, vì tiền, trang bị, nhiệm vụ và tiến độ truyện đều cần chỗ lưu.
2. **Gỡ chỗ viết cứng trước khi thêm tính năng.** Phase 6 đã cần đòn nhiều vùng cảnh báo, chỉ số có nhiều nguồn và vật phẩm mới. Sửa nền lúc còn ít nội dung thì rẻ hơn.
3. **Boss và tinh anh đi trước map.** Hai phần này cảm nhận được ngay, và map sau này dùng lại tinh anh, rương và boss nhiều giai đoạn.
4. **Bản nhỏ của Chương 1 đi ngay sau map**, để biết sớm hướng cốt truyện có vui không, trước khi đầu tư vào trang bị và shop.
5. **Map đi trước thôn.** Hiện `ArenaBuilder` chỉ dựng được đúng một sân cố định. Phase 8 biến sân thành dữ liệu, và thôn dùng lại cách dựng đó.
6. **Nâng cấp vĩnh viễn gộp vào cảnh giới**, vì nhiều lớp cộng chỉ số riêng rẽ rất khó cân bằng.
7. **Thôn đi trước nhiệm vụ và shop**, vì cả hai đều do NPC đưa ra.
8. **Chương 1 đi trước các hệ thống phụ.** Rèn, Đổ thạch, luyện đan và bản Tâm ma dùng kỹ năng của người chơi không cần cho cốt truyện Chương 1, nên làm sau khi chương này chơi được trọn vẹn.
9. **Phần dùng chung làm ở phase cần tới đầu tiên**: cửa giao dịch và trần sức mạnh ở 9A, màn hình danh sách và bộ bốc thưởng ở 9B. Các phase sau chỉ dùng lại.

## Ý tưởng nằm ở đâu

| Ý tưởng | Phase |
| --- | --- |
| Lưu dữ liệu và kỷ lục (đề xuất 1) | 5 |
| Boss giai đoạn 2 (đề xuất 2) | 6 |
| Tinh anh giữa màn, rương thưởng (đề xuất 3) | 6 |
| Nâng cấp vĩnh viễn (đề xuất 4) | 9A |
| Cây kỹ năng bị động, hào quang và danh hiệu khi đầy cây | 9C |
| Nhạc nền và thanh âm lượng (đề xuất 5) | 5 |
| Bảng tổng kết chi tiết (đề xuất 6) | 5 |
| Menu, Save, Load, Setting | 5 |
| Trang loading, cảnh thông báo khi đánh boss | 8 |
| Chọn map lớn rồi map nhỏ, theo cốt truyện | 8, nội dung ở 12 |
| Thông tin map: quái, điểm mạnh yếu, lực chiến đề xuất, đồ rơi | 8, lực chiến và đồ rơi thật ở 9B |
| Yếu tố RPG: cảnh giới, độ kiếp, trang bị có dòng thuộc tính và bộ | Cảnh giới và độ kiếp 9A, trang bị 9B, bộ trang bị 14 |
| NPC có thoại mới sau mỗi ván | 10 |
| Luyện đan, rèn pháp bảo | 14 |
| Thành trấn đi lại được, NPC, hội thoại NPC và boss | 10 |
| Phản đạn, Thẻ Nghịch Thiên | 6 |
| Thiên Nghịch Châu | 9A |
| Skin mở theo tiến trình, mỗi skin có nội tại riêng | 9A |
| Tâm ma, chiêu mới theo cảnh giới | Tâm ma bản đầu 9A, phần còn lại 15 |
| Kho kỹ năng, chọn bộ trước màn, chiêu mới từng đợt | 6B |
| Cơ Duyên: thẻ đổi lối chơi trong trận, kiểu lõi ARAM Hỗn Loạn | 6B |
| Sự kiện giữa trận (kỳ ngộ), nhiệm vụ nhỏ trong trận, liên hoàn sát, dị tượng, thử thách và thành tựu, độ khó Thiên Kiếp, thử thách hằng ngày, vô tận | 6C |
| Bài chơi thử tự động | 5 |
| Rương nhiều tầng | 6 |
| Đổ thạch | 13 |
| Mảnh công pháp tiến hóa chiêu, yếu quyết gắn cho E và R | [Mảnh công pháp và Yếu quyết](cong-phap-yeu-quyet.md) |
| Cộng hưởng kỹ năng, gacha Thiên Cơ | [backlog](backlog.md) |
| Co-op 2 người theo phòng | 16 |
| Nhiệm vụ, giao dịch, shop | 11 |
| Nâng cấp trang bị | 13 |
| Hình Yêu Vương bằng nb3-pixel-character-craft | 6 |
| Nâng cấp hình các nhân vật và quái còn lại | [backlog](backlog.md) |
| Trang admin chỉnh số liệu, vật phẩm, phần thưởng, shop | Chuẩn bị ở 5B, chỉnh skill và quái sau 5B, vật phẩm và shop sau 9B và 11 |
| Ngũ hành tương khắc, hiệu ứng bất lợi (độc, chậm, thiêu đốt, phá giáp, choáng) | 6D |
| Linh thú, đồ giám | [backlog](backlog.md) |

## Điều đã chốt

- Thành trấn là bản đồ nhân vật đi lại được, không phải menu NPC.
- Nhân vật chính là Vương Lâm. Cốt truyện theo Tiên Nghịch và giữ tên theo tác phẩm, vì đây là dự án cá nhân.
- Đã duyệt dàn ý 5 chương. Làm trước chỉ Chương 1. Phạm vi cũ là 2 map và 1 boss, nay mở rộng theo quyết định ngày 2026-12-26 ở dưới.
- Đồng ý thử nb3-pixel-character-craft cho riêng Yêu Vương, dùng chế độ Gemini miễn phí.
- Tối ưu và tạo thêm kỹ năng để giai đoạn sau.
- Ngày 2026-12-24: gộp nâng cấp vĩnh viễn vào cảnh giới, làm bản nhỏ của Chương 1 sau Phase 8, thêm Phản đạn, Thẻ Nghịch Thiên, Tâm ma, Thiên Nghịch Châu và bài chơi thử tự động.
- Ngày 2026-12-24: gacha chỉ dùng tiền kiếm trong game. Rương nhiều tầng ở Phase 6, Cơ Duyên (nay là Thiên Cơ) để backlog. Đổ thạch ban đầu ở Phase 11, nay ở Phase 13.
- Ngày 2026-12-24: dời Đổ thạch ra sau Chương 1. Phần về Tâm ma và độ kiếp né sét chốt cùng ngày đã được thay bằng quyết định ngày 2026-12-26 ở dưới. Chương 1 chưa có cường hoá trang bị.
- Ngày 2026-12-24: hiện chỉ có một nhân vật là Phàm Nhân, các nhân vật khác tạm ẩn. Nhân vật và skin mới mở theo tiến trình chơi.
- Ngày 2026-12-24: có kho kỹ năng mở dần theo tiến trình. Trước màn chọn 2 kỹ năng đặc biệt (E, R) và tối đa 6 kỹ năng thường, trong ván học được tối đa 4. Làm sau Phase 6, bảng chọn làm trước nhưng phát hành cùng nhóm chiêu mới đầu tiên ([Phase 6B](phase-06b-kho-ky-nang.md)).
- Ngày 2026-12-24: có ba cây bị động Thể Tu, Thần Thông, Đạo Tâm, mỗi cây 12 đến 15 nút và một nút lớn đổi cách chơi ở cuối. Điểm từ đột phá và hạ boss, giữ vĩnh viễn, tẩy miễn phí. Đầy cây chủ yếu thưởng hình ảnh và danh hiệu ([Phase 9C](phase-09c-cay-bi-dong.md)).
- Ngày 2026-12-25: có co-op 2 người theo phòng, làm sau Phase 8 và Chương 1, bắt đầu bằng bản thử hai người chạy và đánh chung một sân. Một người làm chủ phòng, hai máy nối thẳng. Lên cấp không dừng game, XP chung, đồ rơi riêng, gục thì đồng đội cứu ([Phase 16](phase-16-co-op-2-nguoi.md)).
- Ngày 2026-12-25: giữ nguyên độ khó của bản 0.51.1, dù máy chơi thử chết nhiều hơn và hạ boss chậm hơn mục tiêu. Số đo ở [backlog](backlog.md).
- Ngày 2026-12-26: mỗi trận có 3 lần chọn thẻ Cơ Duyên, bản thử 14 thẻ. Quái mạnh lên theo bộ thẻ nhưng chỉ bù khoảng một nửa, và hiện mức bù cho người chơi. Gacha Cơ Duyên đổi tên thành Thiên Cơ ([Phase 6B](phase-06b-kho-ky-nang.md)).
- Ngày 2026-12-26: đồng ý hướng ngũ hành: năm hệ, mỗi hệ một hiệu ứng, khắc thì +25% và bị khắc thì -15%, boss không bị khống chế cứng. Thêm bốn hệ đặc biệt Lôi, Quang, Ám, Vô không khắc chế nhau; Lôi, Quang, Ám miễn nhiễm chiêu cùng hệ. Làm sau đợt 1 của Phase 9A ([Phase 6D](phase-06d-ngu-hanh.md)).
- Ngày 2026-12-26: Giáng Long Chưởng chỉ mở khi hạ Thanh Mộc Giao Long, và sẽ có thêm nhiều chiêu đặc biệt đơn giản, yếu hơn cho đầu game. Chiêu Q đổi thành Bất Khuất Quyền ([Phase 6B](phase-06b-kho-ky-nang.md)).
- Ngày 2026-12-26: **chỉ có một nhân vật chính là Vương Lâm,** không dùng khái niệm nhiều nhân vật nữa. Nội dung mở thêm là skin, mỗi skin có nội tại chỉ số, hình và vài nét đặc thù riêng. Bỏ hẳn Kiếm Tu và Pháp Tu. Quyết định này thay cho các quyết định cũ về nhân vật ([Phase 9A](phase-09a-tien-tu-luyen.md)).
- Ngày 2026-12-26: độ kiếp ở nơi bế quan trong thôn rồi đánh Tâm ma. Trúc Cơ có bốn phẩm: Phàm Đạo, Nhân Đạo, Địa Đạo, Thiên Đạo, tuỳ số lần trúng đòn của Tâm ma và cấp linh dược rơi từ boss, cộng Trúc Cơ Đan mua bằng Linh Thạch. Cảnh giới tách khỏi cốt truyện. Ngưng Khí có 9 tầng, mỗi tầng chia Sơ kì, Trung kì, Hậu kì, tăng đều sát thương và máu, không chọn hướng. Tiền tên là Linh Thạch, viên XP đổi thành Linh Khí. Thay cho quyết định ngày 2026-12-24 về dời Tâm ma ra sau Chương 1 và độ kiếp chỉ né sét ([Phase 9A](phase-09a-tien-tu-luyen.md)).
- Ngày 2026-12-26, sau khi rà kế hoạch: thôn bản tối thiểu làm cùng đợt tiền và tu luyện. Tịch Diệt Chỉ mở khi hạ Độc Chu Vương, Thanh Mộc Giao Long có một ải thật. Skin làm sau đột phá. Vào trận Tâm ma thì E và R mở sẵn, không có kỹ năng thường.
- Ngày 2026-12-26: mỗi chương có rất nhiều trận đấu. Thanh Mộc Giao Long có kịch bản và sân riêng. Bỏ trận né sét cuối Chương 1, thiên lôi có thể thêm vào trận Tâm ma sau. Danh sách 8 ải và kịch bản rồng ở [kich-ban-chuong-1.md](kich-ban-chuong-1.md) đã duyệt cùng ngày.
- Ngày 2026-12-26: duyệt bộ 19 chỉ số và bảng sức mạnh của Trúc Cơ. Chỉ số làm theo ba đợt ghi ở [chi-so-nhan-vat.md](chi-so-nhan-vat.md). Bảng Chọn Ải kiểu mới đã vào game ở 0.88.0.
- Ngày 2026-12-27: chốt năm chiêu đặc biệt đầu game, làm ba đợt: Hoả Xà Thuật và Băng Trùy Thuật, rồi Thanh Đằng Thuật và Trấn Sơn Ấn, rồi Cửu U Trấn Hồn lấy từ trận Cửu U Yêu Vương. Sau đợt 3 thì ẩn Bát Hoang Lục Hợp, sau này mở lại bằng boss khác hoặc sự kiện ([Phase 6B](phase-06b-kho-ky-nang.md)).
- Ngày 2026-12-29: ô kỹ năng thường lúc đầu là 4 (mang vào bằng số học trong trận), hạ Thạch Ma Vương mở ô 5, hạ Thanh Mộc Giao Long mở ô 6 và Thiên Lôi Phù. Linh dược chỉ rơi ở ải Hậu sơn. Ải đầu chấm sao theo máu còn lại. Thay cho số ô chốt ngày 2026-12-24.

## Điều cần chốt sớm

Chi tiết nằm trong từng phase. Các câu dưới đây ảnh hưởng tới nhiều phase:

| Câu hỏi | Gợi ý | Cần trước phase |
| --- | --- | --- |
| Mỗi skin có nội tại gì, mở khi nào? | Được chỉ số này thì mất chỉ số khác, để không skin nào mạnh hẳn. Bạch Bào mở khi đột phá Trúc Cơ | 9A |

## Trang admin chỉnh số liệu

Người dùng yêu cầu ngày 2026-12-24, và được tư vấn đưa vào lộ trình. Làm từng bước, không làm ngay.

1. **Phase 5B: chuẩn bị nền (xong ở 0.27.2 cho kỹ năng, quái, boss và đòn).** Đưa số liệu sang JSON có khuôn và kiểm tra lỗi khi nạp, có số phiên bản. Đây là điều kiện để admin đọc ghi được.
2. **Sau 5B: trang dev chỉnh số.** Thêm chế độ chỉnh số của skill, quái và boss trên trang `#/dev`, có nút chạy máy chơi thử để thấy ảnh hưởng ngay. Chạy local trên máy của người phát triển.
3. **Sau 9B và 11: thêm mới vật phẩm, phần thưởng, shop.** Lúc đó các loại này mới tồn tại trong code.

Giới hạn đã chốt:

- Chưa làm admin online. Cần server, đăng nhập và bảo mật, hiện chưa đáng.
- Trang admin chỉ thêm hoặc chỉnh được thứ thuộc **kiểu đã có**. Cơ chế hoàn toàn mới, ví dụ một cách đánh mới, vẫn phải viết code.
- Sửa số dễ làm lệch cân bằng, nên mọi lần sửa phải chạy lại máy chơi thử (skill `balance-game`).
- Không làm ngay vì nếu làm trước khi cấu trúc dữ liệu ổn định, trang admin phải sửa lại mỗi lần khuôn đổi.

## Quy tắc mở rộng

Người dùng yêu cầu ngày 2026-12-24: không làm theo hướng viết cứng.

- Nội dung là dữ liệu, engine là cách hoạt động. Engine không hỏi mã cụ thể như `ngu_kiem` hay `dan_duoc`, chỉ hỏi kiểu.
- Mỗi kiểu có một bộ xử lý nằm một chỗ. Thiếu bộ xử lý thì TypeScript phải báo lỗi, không có nhánh mặc định âm thầm.
- Dữ liệu lưu dùng mã ổn định, không dùng tên hiển thị hay số thứ tự. Đổi mã thì phải có bước nâng cấp bản lưu.
- Không làm khung tổng quát khi mới có một trường hợp.

## Thảo luận rủi ro trước khi sửa code

Người dùng yêu cầu ngày 2026-12-24. Áp dụng cho mọi phase, và cho mọi phase mới viết sau này.

1. Đọc file phase và đọc lại code liên quan. Danh sách rủi ro trong file được viết từ trước, nên bổ sung hoặc bỏ bớt theo code hiện tại.
2. Trình bày cho người dùng bằng lời dễ hiểu: phần nào phức tạp và vì sao, ảnh hưởng thế nào tới trò chơi, có cách nào đơn giản hơn, và Claude khuyên chọn cách nào.
3. Chờ người dùng đồng ý rồi mới sửa code. Đọc code, đo đạc và viết kế hoạch thì không cần chờ.
4. Ghi quyết định vào file phase, đánh dấu mục thảo luận rồi mới làm mục đầu tiên của checklist.
5. Giữa chừng gặp rủi ro mới hoặc phải đổi hướng thì dừng lại bàn tiếp, không tự quyết.

File phase mới phải có mục "Thảo luận trước khi sửa code" nằm ngay trên checklist.

## Quy tắc khi làm một phase

- Mỗi phase một thread và một branch riêng. Chỉ commit, push hoặc mở PR khi người dùng yêu cầu.
- Trước khi sửa code, thảo luận rủi ro theo mục ở trên và chốt mục "Cần chốt" của phase đó.
- Tên riêng của tác phẩm và mọi lời thoại nằm trong file dữ liệu, để đổi tên được nếu sau này phát hành thương mại.
- Nội dung mới có quái, boss, chỉ số hoặc phần thưởng thì phải chạy lại máy chơi thử (skill `balance-game`).
- Xong phase: `npx tsc --noEmit`, `npm run build`, `npm run check:docs` đều đạt, đã chơi thử trên trình duyệt ở cả màn hình ngang và dọc, đã tăng version và ghi `CHANGELOG.md`.
- Đánh dấu checklist trong file phase và cập nhật cột trạng thái ở bảng trên.
