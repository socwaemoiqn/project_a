# Phase 6B: Kho kỹ năng và chọn bộ trước màn

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** gần xong. Còn chỉnh lại Giáng Long Chưởng, đo cân bằng và người dùng chơi thử. Hai chiêu Tàn Dạ, Lưu Nguyệt đã bỏ.

**Mục tiêu:** mỗi lần chơi lại một khác, nhờ người chơi tự chọn bộ kỹ năng trước khi vào màn và mở thêm kỹ năng theo tiến trình.

**Cần có trước:** Phase 6. **Cỡ:** lớn, chia nhiều đợt.

Người dùng đồng ý hướng này ngày 2026-12-24. Danh sách chiêu mới, hình và âm thanh mới là đề xuất, chưa duyệt từng chiêu.

## Đã chốt

- **Kho kỹ năng** mở dần theo tiến trình: thắng màn, qua chương, hạ boss. Ban đầu Giáng Long Chưởng và Bát Hoang Lục Hợp có sẵn trong kho, nay đổi theo "Chốt ngày 2026-12-26".
- **Trước màn chọn** 2 kỹ năng đặc biệt cho phím E và R, và tối đa 6 kỹ năng thường. Phím Q giữ chiêu riêng của nhân vật.
- **Trong màn**, thẻ lên cấp chỉ ra kỹ năng thường đã chọn, và mỗi ván học được tối đa 4 trong số đó (đã có từ 0.50.0). Ô E mở ở cấp 3, ô R mở ở cấp 5, dù đặt chiêu nào vào ô đó.
- **Kỹ năng tối thượng** đi theo kỹ năng thường, không chọn riêng.
- Game **nhớ bộ đã chọn**.
- Làm bảng chọn với các kỹ năng hiện có trước, nhưng phát hành cùng nhóm chiêu mới đầu tiên. Sau đó thêm chiêu mới từng đợt 2 đến 3 chiêu để người dùng duyệt hình.
- Chiêu mới là thêm vào, không thay chiêu hiện có.

### Chốt ngày 2026-12-25

- Số quái mọi màn tăng 20%, chỉnh bằng một số `WAVE_RULES.quantity`.
- Thêm 2 chiêu đặc biệt: **Định Thân Thuật** (vòng khí phủ cả sân đi được, giữ quái 3 giây rồi trừ 30% máu tối đa; boss và tinh anh 1,5 giây, 20% máu hiện tại; hồi 15 giây, ban đầu là 20) và **Hoán Vũ** (mưa 10 giây, nhân vật nhanh hơn 40%, quái chậm 35%, boss chậm 15%, quái nhận thêm 25% sát thương; hồi 15 giây từ lúc tạnh). Boss đang tung tuyệt kỹ thì không bị giữ.
- Thêm 5 kỹ năng thường, mỗi cái có dạng tối thượng: Tịch Diệt Chỉ (Hoàng Tuyền Chỉ), Địa Liệt (Sơn Băng), Hoả Cầu Thuật (Phần Thiên Hoả Vũ), Phá Diệt Cấm (Sinh Tử Cấm), Luyện Hồn (Toả Hồn). Tát Đậu Thành Binh để sau.
- Làm ba đợt, người dùng xem hình xong mới sang đợt sau: đợt 1 là quái, bảng chọn chiêu và hai chiêu đặc biệt (**xong ở 0.47.0**); đợt 2 là Tịch Diệt Chỉ và Địa Liệt (**xong ở 0.48.0**, tối thượng đi cùng Tĩnh Tâm Quyết và Kim Thân); đợt 3 là Hoả Cầu Thuật, Phá Diệt Cấm và Luyện Hồn (**xong ở 0.49.0**, tối thượng đi cùng Kiếm Ý, và hai tu vi tốc độ chạy, tầm nhặt).
- Học 4 kỹ năng mỗi ván xong ở 0.50.0. Kho mở dần và bảng chọn 6 kỹ năng thường xong ở 0.52.0, theo các quyết định sau:

| Cách mở | Nhận được |
| --- | --- |
| Có sẵn | Ngự Kiếm Thuật, Hộ Thân Kiếm Trận, Thanh Liên Trận, Thiên Lôi Phù, Phong Hoả Luân, Nhất Kiếm Trảm, Bát Hoang Lục Hợp |
| Hạ Huyết Lang Vương | Hoả Cầu Thuật |
| Hạ Thạch Ma Vương | Địa Liệt |
| Hạ U Hồn Vương | Luyện Hồn |
| Thắng Màn thử | Tịch Diệt Chỉ, Giáng Long Chưởng, Định Thân Thuật |
| Thắng Màn 1 | Phá Diệt Cấm, Hoán Vũ |

- Hạ tinh anh rồi thua ván vẫn được mở. Ván có dùng lệnh Debug thì không.
- Ô lưu có từ trước 0.52.0 giữ nguyên kỷ lục và có sẵn mọi kỹ năng.
- Người dùng chốt ngày 2026-12-26, xong ở 0.85.0: vào màn không có kỹ năng thường nào, kể cả Ngự Kiếm Thuật. Bảng thẻ đầu tiên chỉ ra kỹ năng trong bộ. Quyết định này thay cho kỹ năng khởi đầu chiếm 1 trong 6 ô. Để trống ô vẫn vào màn được, nhưng bộ phải còn ít nhất một kỹ năng.
- Chỉ đo cân bằng của các bộ và báo số, không tự chỉnh độ khó.
- Người dùng yêu cầu không viết cứng: cách mở là dữ liệu trong `src/data/unlocks.ts`, bản lưu chỉ nhớ mốc đã đạt. Mở map (Phase 8), nhân vật và skin (Phase 9A), chiêu theo đột phá (Phase 15) dùng lại `MILESTONES`.
- Tàn Dạ, Lưu Nguyệt và việc tách chiêu theo kiểu để lại sau, vì chưa duyệt cách đánh.

### Chốt ngày 2026-12-26

- **Giáng Long Chưởng chỉ mở khi hạ Thanh Mộc Giao Long** (hiện là boss của ải Luyện tập, sau này có một ải thật). Sau này chỉnh lại chiêu cho phù hợp. Quyết định này thay cho "có sẵn trong kho" ở trên. Xong ở bản 0.84.0.
- **Sẽ có thêm nhiều kỹ năng đặc biệt đơn giản, yếu hơn cho giai đoạn đầu game.** Chưa chốt chiêu nào, gợi ý ở mục "Chiêu đặc biệt đầu game".
- **Chỉ có một nhân vật chính, chiêu Q là Bất Khuất Quyền,** hợp với thân phận phàm nhân. Chi tiết ở mục "Chiêu Q: Bất Khuất Quyền". Skin làm ở [Phase 9A](phase-09a-tien-tu-luyen.md).
- **Cách mở các chiêu đang gắn với Luyện tập:** Tịch Diệt Chỉ mở khi hạ Độc Chu Vương. Luyện tập thành nơi chỉ để thử ngay ở đợt 1 của Phase 9A, nên Giáng Long Chưởng và Định Thân Thuật tạm khoá trong trận thật cho tới khi Thanh Mộc Giao Long có một ải thật. Ô lưu đã mở thì vẫn giữ. Việc làm ở mục 4B.
- Hệ của từng chiêu nằm ở [Phase 6D](phase-06d-ngu-hanh.md).

### Chốt ngày 2026-12-27

- **Năm chiêu đặc biệt mới, làm ba đợt,** người dùng xem hình sau mỗi đợt rồi mới làm đợt kế. Nhất Kiếm Trảm giữ lại làm chiêu có sẵn. Số liệu dưới đây là mức khởi điểm.
  - **Đợt 1:** Hoả Xà Thuật (Hỏa, có sẵn, về sau là chiêu mặc định của phím R) và Băng Trùy Thuật (Thủy, mở khi thắng Rừng gần thôn).
  - **Đợt 2:** Thanh Đằng Thuật (Mộc, mở khi hạ Huyết Lang Vương) và Trấn Sơn Ấn (Thổ, mở khi hạ Thạch Ma Vương). Cả hai ngắm vào một điểm trên sàn.
  - **Đợt 3:** Cửu U Trấn Hồn (Ám, mở khi thắng Hậu sơn), chiêu lấy từ trận đánh Cửu U Yêu Vương. Sau đó ẩn Bát Hoang Lục Hợp.
- **Bát Hoang Lục Hợp tạm ẩn** khỏi mọi trận thật, kể cả với ô lưu cũ, chỉ còn dùng được ở Luyện tập. Ô nào đang mang nó thì đổi sang Hoả Xà Thuật. Sau này mở lại bằng cách đánh một boss khác hoặc làm phần thưởng sự kiện. Làm ở đợt 3 (0.102.0): `HIDDEN` trong `unlocks.ts`, mở lại thì thay bằng một mốc.
- Cách mở Hoả Xà Thuật đổi từ "hạ Độc Chu Vương" thành có sẵn từ đầu.

## Hiện trạng

- Có 10 kỹ năng thường và 5 chiêu cho E, R, chọn 2. Kho phải có từ 7 kỹ năng thường thì 6 ô mới bắt người chơi phải chọn, và từ 0.48.0 đã đủ.
- `SKILL_SLOTS` là 4 (từ 0.50.0): mỗi ván mang tối đa 4 kỹ năng thường, bốc từ cả 10 kỹ năng.
- Phím E và R trỏ tới ô, ô trỏ tới chiêu. Cấp mở tính theo ô (`SPECIAL_SLOT_LEVELS`). Hai chiêu đã chọn lưu trong ô lưu (`SaveData.loadout`).
- Bản lưu có kho kỹ năng (các mốc đã đạt) và bộ đã chọn, từ 0.52.0.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Bản lưu có thêm kho kỹ năng và bộ đã chọn | Người chơi cũ mất kỷ lục, hoặc mất chiêu đang có | Bản cũ giữ đủ 10 kỹ năng hiện có, màn đã thắng thì mở luôn phần thưởng tương ứng |
| Nhiều chiêu thì nhiều cách ghép | Có bộ quá mạnh hoặc quá yếu, khó cân bằng | Máy chơi thử đo những bộ nào, mức lệch chấp nhận được |
| Tách chiêu khỏi phím đụng tới nhân vật và animation | Hỏng chiêu đang chạy, đòn đã huỷ vẫn trúng | Làm riêng, chạy `npm run trace` để so trước và sau |
| Mỗi ván học 4 kỹ năng thay vì 3 | Người chơi mạnh hơn về cuối màn, hoặc cấp bị chia mỏng nên khó lên tối thượng | Đo lại độ khó và nhịp lên cấp bằng máy chơi thử |
| Khoá bớt kỹ năng đang có | Người chơi mới ít lựa chọn, màn đầu khó hơn | Giữ cả 5 kỹ năng thường hiện có là mở sẵn |

- [x] Đã thảo luận với người dùng ngày 2026-12-25, quyết định ghi ở "Chốt ngày 2026-12-25". Tàn Dạ và Lưu Nguyệt phải bàn riêng.

## Checklist theo thứ tự

### 1. Tách chiêu khỏi phím
- [x] Phím E và R trỏ tới ô, ô trỏ tới chiêu đang chọn. Cấp mở tính theo ô.
- [x] Việc ngắm bằng chuột do chiêu quyết định, không do phím.
- [x] HUD, thông báo mở chiêu và bảng sát thương đọc theo bộ đang chọn.
- [x] Tách kỹ năng đặc biệt theo kiểu, để chiêu mới cùng kiểu chỉ cần dữ liệu. Phần này lấy từ mục 1 của [Phase 15](phase-15-tam-ma-chieu-moi.md).

### 2. Kho kỹ năng và bản lưu
- [x] Tăng `SKILL_SLOTS` từ 3 lên 4, HUD hiện đủ 4 ô, rồi đo lại cân bằng (skill `balance-game`).
- [x] Khai báo trong dữ liệu cách mở của từng kỹ năng: có sẵn, thắng màn, hạ boss, qua chương. Điều kiện qua chương chỉ dùng được khi đã có chương (Phase 8B và 12).
- [x] Lưu kho kỹ năng (các mốc đã đạt) và bộ đã chọn bằng mã ổn định trong `SaveStore`, có bước chuyển đổi bản cũ.
- [x] Mã không còn tồn tại hoặc chưa mở thì bỏ khỏi bộ. Hai ô E, R về bộ mặc định, còn ô kỹ năng thường để trống.
- [x] Mở kỹ năng mới thì báo ở bảng tổng kết. Ván có dùng lệnh Debug không mở được.

### 3. Bảng chọn trước màn
- [x] Đọc skill `ui-style`. Bảng có 2 ô đặc biệt, 6 ô thường và danh sách kho. Kho chưa đủ 6 thì để trống ô vẫn vào màn được.
- [x] Mỗi kỹ năng hiện hình, mô tả ngắn, dạng tối thượng. Kỹ năng còn khoá hiện cách mở.
- [x] Mở ra là có sẵn bộ lần trước, bấm một nút là vào màn.
- [x] Thẻ lên cấp chỉ bốc trong bộ đã chọn.
- [x] Bài chơi thử tự động đi qua được bảng chọn.

### 4. Đợt chiêu mới đầu tiên

Định Thân Thuật, Hoán Vũ và năm kỹ năng thường mới đã xong ở 0.47.0 đến 0.49.0. Các ô dưới đây tính cho Tàn Dạ và Lưu Nguyệt.

- ~~Người dùng duyệt danh sách và cách đánh của từng chiêu ở mục "Chiêu mới đề xuất".~~ (bỏ ngày 2027-01-02)
- ~~Làm từng nhóm 2 đến 3 chiêu, cho người dùng xem hình rồi mới làm nhóm sau.~~ (bỏ ngày 2027-01-02)
- ~~Mỗi nhóm: chạy máy chơi thử (skill `balance-game`) với nhiều bộ khác nhau.~~ (bỏ ngày 2027-01-02)

### 4B. Chiêu đặc biệt đầu game, rồi khoá Giáng Long Chưởng

Phải làm theo đúng thứ tự: Giáng Long Chưởng đang là chiêu mặc định của phím E, nên cần có chiêu thay thế trước khi khoá.

- [x] Chiêu có sẵn thay ở phím E là Nhất Kiếm Trảm, người dùng đồng ý ngày 2026-12-26.
- [x] **Người dùng thêm ngày 2026-12-26:** đầu game ẩn hết chiêu đặc biệt hiện có, và làm chiêu mới hợp cốt truyện. Chỉ ẩn sau khi đã có chiêu mới, để phím E và R không bị trống. Chốt ngày 2026-12-27: giữ Nhất Kiếm Trảm, ẩn Bát Hoang Lục Hợp ở đợt 3, sau này mở bằng boss khác hoặc sự kiện.
- [x] Đổi `tich_diet_chi` trong `SKILL_UNLOCKS` thành `champion:chu_vuong`. Làm cùng đợt 1 của Phase 9A. Phải có trước ngũ hành đợt 1, vì đợt đó thử hệ Thủy bằng Tịch Diệt Chỉ. Ô lưu đã có chiêu thì giữ.
- [x] Đưa Thanh Mộc Giao Long vào một ải thật, rồi đổi mốc của Giáng Long Chưởng và Định Thân Thuật từ `stage:trial` sang ải đó. Người dùng chốt làm sân mới. Kịch bản, sân và chỗ đứng của ải đã duyệt, ở [kich-ban-chuong-1.md](kich-ban-chuong-1.md). Đã có ải Linh Mạch Cổ Đàm.
- [x] Người dùng chốt danh sách các chiêu đầu game còn lại, ngày 2026-12-27.
- [x] Làm chiêu có sẵn đầu tiên, đặt vào `DEFAULT_LOADOUT` thay Giáng Long Chưởng.
- [x] Đổi `dragon` trong `SKILL_UNLOCKS` thành `stage:trial`. Ô lưu đã hạ rồng thì giữ chiêu, ô chưa hạ mà đang mang chiêu này thì phím E về chiêu mặc định mới.
- [ ] Đo lại ải Rừng gần thôn, vì người mới không còn Giáng Long Chưởng.
- [x] Đợt 1: khung chiêu theo dữ liệu (`spells.ts`, `SpellSystem`), Hoả Xà Thuật và Băng Trùy Thuật. Xong ở 0.100.0, người dùng xem và duyệt ngày 2026-12-27.
- [x] Đợt 2: ngắm vào một điểm trên sàn, Thanh Đằng Thuật và Trấn Sơn Ấn. Xong ở 0.101.0, người dùng xem và cho làm đợt 3 ngày 2026-12-27.
- [x] Đợt 3: Cửu U Trấn Hồn, xong ở 0.102.0, chờ người dùng xem hình. Kèm hai chỉnh số người dùng chọn cùng ngày: độc của Thanh Đằng Thuật gấp đôi, Hoả Xà Thuật bớt 40% sát thương nhận vào lúc phun. Đã đổi `DEFAULT_LOADOUT` thành Nhất Kiếm Trảm và Hoả Xà Thuật, ẩn Bát Hoang Lục Hợp, đổi ô đang mang nó ở mọi ô lưu.
- [x] Nâng cấp Cửu U Trấn Hồn (người dùng yêu cầu ngày 2026-12-27), ở 0.102.1 và 0.104.0, chờ người dùng xem: cú nổ dựng bằng Blender, trận đồ chữ phù, chín hồn phan và xích, trời tối một nhịp, cơ chế Thu Hồn.
- [ ] Đo cân bằng lại sau đợt người dùng tự chỉnh tầm và sát thương năm chiêu đầu game cùng Thu Hồn.
- [ ] Chỉnh lại Giáng Long Chưởng.

### 4C. Chiêu Q: Bất Khuất Quyền

- [x] Người dùng chốt chiêu Q ngày 2026-12-26.
- [x] Sát thương tăng theo phần máu đã mất, có trần, số liệu nằm trong dữ liệu.
- [x] Hình, tiếng, tên và mô tả thay cho Phá Thạch Quyền. Người chơi nhìn ra được đòn đang mạnh hơn khi máu thấp.
- [ ] Đo lại bằng máy chơi thử, vì chiêu Q có từ đầu ván.

### 5. Cơ Duyên: thẻ đổi lối chơi trong trận

Người dùng đã duyệt danh sách thẻ, mức bù và tên gọi ngày 2026-12-26. Code xong đủ 14 thẻ ở 0.107.0. Thiết kế ở mục "Cơ Duyên" bên dưới.

- [x] Người dùng duyệt danh sách thẻ (còn 14 thẻ, bỏ Săn Đầu), mức bù độ khó và tên gọi.
- [x] Đo lại độ khó của bản hiện tại để có mốc so sánh (0.104.1: Rừng gần thôn và Hậu sơn, Nhất Kiếm Trảm và Hoả Xà Thuật).
- [x] Đợt 1, lượt 1 (0.105.0, chờ người dùng xem): bảng chọn, đổi một lần, 5 thẻ Phàm, điểm và mức bù qua `DifficultySystem`, mức bù trên HUD và bảng chỉ số.
- [x] Đợt 1, lượt 2 (0.106.0, chờ người dùng xem): 6 thẻ Linh, tỉ lệ phẩm, tinh anh thêm khi đủ 6 điểm. Chưa ra phẩm Tiên.
- [x] Ghi số điểm Cơ Duyên vào kỷ lục mới, kỷ lục cũ giữ nguyên (0.107.0).
- [x] Đợt 2 (0.107.0, chờ người dùng xem): 3 thẻ Tiên, tỉ lệ ba phẩm, cặp mạnh, cặp bị cấm, tối đa 6 vụ nổ dây chuyền mỗi khung hình.
- [x] Máy chơi thử biết chọn thẻ (`BOONS` trong simulate.js: all, none, common, pair).
- [ ] Đo ván không thẻ, ván 3 Phàm và ván có cặp mạnh. Chỉ đo khi người dùng xác nhận.
- [ ] Người dùng chơi thử Hồi Phong và Phản Chấn, vì máy chơi thử không biết đỡ.

### 6. Đợt thẻ mới (người dùng duyệt ngày 2026-12-29, code ở 0.156.0)

Số là mức khởi điểm, chưa đo cân bằng.

- [x] 4 Thẻ Nghịch Thiên, mỗi thẻ vẫn thêm một bậc Thiên Phạt; mỗi trận lấy nhiều nhất 5 trên 9 thẻ.

| Thẻ | Được | Mất |
| --- | --- | --- |
| Sát Lục Đạo | +18% tỉ lệ chí mạng | máu tối đa x0,8 |
| Hư Ảnh | +15% né tránh | sát thương x0,85 |
| Phệ Linh | sát thương x1,25 | mất tự hồi máu |
| Bất Diệt | sống lại 1 lần mỗi trận với 30% máu | máu tối đa x0,75 |

- [x] 5 thẻ Cơ Duyên: Tụ Khí (Phàm); Hấp Tinh, Tật Phong (Linh); Thân Ngoại Hoá Thân, Vạn Kiếm Giáng Thế (Tiên). Tổng 19 thẻ: 6 Phàm, 8 Linh, 5 Tiên. Thẻ Định Thân Thuật đã bỏ ở 0.157.0. Tác dụng của từng thẻ ở `boons.ts`. Cặp mạnh mới: Huyết Chú với Vạn Kiếm Giáng Thế. Cặp bị cấm mới: Pháp Thiên Tượng Địa với Tật Phong. Tỉ lệ gặp 30% và mức bù giữ nguyên. Phẩm Tiên vẫn không đổi được.
- [x] Đổi bộ thẻ ở 0.230.0 (người dùng chốt ngày 2027-01-02): bỏ Phản Chấn, Dư Chấn, Linh Bạo; Tật Phong thêm sát thương; thêm Phá Địch, Hộ Thể Cương Khí (Phàm), Ngũ Hành Cộng Minh, Lôi Dẫn (Linh), Kiếm Vực (Tiên). Tổng 21 thẻ: 7 Phàm, 8 Linh, 6 Tiên. Tu vi thêm Sát Tâm Quyết và Linh Hải Quyết. Chưa đo cân bằng.
- [x] 0.157.0: Thân Ngoại Hoá Thân tung cùng chiêu Q, E, R với 40% lực (`CloneArts.ts`); Hoán Vũ, Định Thân Thuật và Bát Hoang không nhân đôi.
- [x] 0.157.1: chiêu Q cũng gọi Vạn Kiếm Giáng Thế (vẫn cách nhau ít nhất 5 giây); phân thân đứng xa gấp đôi để hai chiêu tách ra.
- [x] 0.157.2: phân thân tự quay chém con gần nó nhất, vì đứng xa thì chém theo hướng người chơi hay hụt.
- [x] 0.157.4: sửa theo review. Vạn Kiếm gọi lúc chiêu thật sự tung ra, kiếm lặp còn 50%; bỏ cặp mạnh Huyết Chú và Vạn Kiếm; Phệ Linh chặn mọi nguồn hồi máu, sát thương +35%; phân thân không ra ngoài sân; cháy độc của thẻ không kích hoạt thẻ khác.
- [x] Vẽ lại 10 icon bằng tranh (bản hiện tại là hình tạm), lời nhắc ở `.prompt/create-card-icons.md`. Xong ở 0.157.3.
- [ ] Người dùng chơi thử. Đo cân bằng khi người dùng xác nhận.

## Chiêu mới đề xuất

Chưa duyệt. Cách đánh của từng chiêu sẽ viết và bàn khi bắt đầu mục 4.

| Loại | Chiêu | Dạng tối thượng |
| --- | --- | --- |
| Đặc biệt | Tàn Dạ | |
| Đặc biệt | Lưu Nguyệt | |

### Chiêu đặc biệt đầu game

Đã duyệt ngày 2026-12-27. Mỗi hệ ngũ hành một chiêu, chỉ một động tác, yếu hơn Giáng Long Chưởng và Bát Hoang Lục Hợp nhưng hồi nhanh hơn. Cửu U Trấn Hồn là phần thưởng của boss đầu tiên nên mạnh hơn.

| Chiêu | Hệ | Cách đánh | Cách mở |
| --- | --- | --- | --- |
| Nhất Kiếm Trảm | Kim | Phóng một đường kiếm khí thẳng theo hướng ngắm, xuyên qua quái | Có sẵn, thay Giáng Long Chưởng ở phím E |
| Hoả Xà Thuật | Hỏa | Phun lửa hình quạt theo hướng ngắm: góc 70 độ, tầm 5, 3 nhịp x 14, để lại thiêu đốt. Hồi 8 giây | Có sẵn |
| Băng Trùy Thuật | Thủy | Gai băng mọc quanh người: bán kính 3,5, 2 đợt x 20, mỗi đợt thêm một tầng lạnh, nên đủ 2 tầng cho Vỡ băng. Hồi 9 giây | Thắng Rừng gần thôn |
| Thanh Đằng Thuật | Mộc | Dây leo mọc ở điểm ngắm, giữ chân 1,2 giây và gây độc, 4 nhịp x 8. Hồi 11 giây | Hạ Huyết Lang Vương |
| Trấn Sơn Ấn | Thổ | Ấn đá rơi xuống điểm ngắm, 60 sát thương, choáng ngắn. Hồi 10 giây | Hạ Thạch Ma Vương |
| Cửu U Trấn Hồn | Ám | Chín huyết ấn thành vòng quanh điểm ngắm, bán kính 5,5, sáng lần lượt trong khoảng 1,8 giây. Mỗi ấn kéo quái vào giữa và gây 6, đủ chín ấn thì nổ 70, mỗi con chết trong trận thêm 6% (tối đa 60%). Tinh anh và boss không bị kéo. Hồi 10 giây | Thắng Hậu sơn |

### Chiêu Q: Bất Khuất Quyền

Người dùng chốt ngày 2026-12-26. Dồn sức đấm xuống đất, hất văng quái quanh người. Máu càng thấp đòn càng mạnh, tối đa thêm 80% khi còn 20% máu. Chiêu dùng sức người nên thuộc hệ Vô.

- Phải có trần, vì chiêu ghép được với các thẻ đổi máu lấy sức mạnh.
- Con số là mức khởi điểm, chỉnh lại sau khi đo.
- Hiện chiêu Q là một cú nện quanh người, số liệu ở `weapon.slam` trong `characterConfig.ts`.

**Hình:** dùng pixelfx cho nổ, khói và tia. Hình đặc thù của từng chiêu vẽ bằng code.

**Âm thanh:** kỹ năng đặc biệt và tối thượng có tiếng riêng. Kỹ năng thường dùng chung tiếng theo nhóm, âm nhỏ, vì chúng tự đánh liên tục.

## Cơ Duyên: thẻ đổi lối chơi mỗi trận

Lấy ý từ lõi nâng cấp của ARAM Hỗn Loạn. Người dùng đồng ý ngày 2026-12-26: 3 lần chọn mỗi trận, trộn hai hướng nhưng nghiêng về vui, quái mạnh lên theo tổ hợp để giữ cân bằng.

Chốt cùng ngày:

- Bản thử có 14 thẻ: 5 Phàm, 6 Linh, 3 Tiên. Bỏ Săn Đầu (thêm sát thương lên tinh anh và boss) khỏi danh sách đề xuất, không thay thẻ khác.
- Quái chỉ bù khoảng một nửa sức mạnh của bộ thẻ, và người chơi thấy mức bù đó.
- Tên "Cơ Duyên" dành cho hệ thẻ này. Phần rút thưởng bằng Thiên Cơ Lệnh trong [backlog](backlog.md) đổi tên thành "Thiên Cơ".

Các con số dưới đây là mức khởi điểm, chỉnh lại sau khi đo.

### Cách chọn

- Ba mốc, ở 10%, 40% và 65% thời gian của ải. Mỗi mốc có 30% gặp cơ duyên (chốt 2026-12-27), trượt thì qua luôn. Gặp thì hiện 3 thẻ cùng phẩm, chọn 1. Có thẻ lên cấp đang chờ thì mở chung một lần dừng.
- Tỉ lệ Phàm / Linh / Tiên: 50/40/10, rồi 35/45/20, rồi 20/50/30. Mỗi trận gặp phẩm Tiên tối đa một lần, gặp rồi thì phần của Tiên dồn sang Linh.
- Mỗi trận đổi thẻ được một lần. Phẩm Tiên không đổi được vì chỉ có 3 thẻ.
- Không thẻ nào đòi có sẵn một kỹ năng cụ thể. Thẻ Nghịch Thiên giữ nguyên: nó cho chỉ số, còn Cơ Duyên đổi cách đánh.

### Thẻ

| Phẩm (điểm) | Thẻ | Tác dụng |
| --- | --- | --- |
| Phàm (1) | Khinh Thân | Lướt ngắn tốn 20 linh lực thay vì 35 |
| Phàm (1) | Thừa Thắng | Lướt xong, mọi sát thương tăng 25% trong 1,5 giây |
| Phàm (1) | Cố Thủ | Máu dưới 40% thì nhận ít hơn 25% sát thương |
| Phàm (1) | Dưỡng Khí | 5 giây không trúng đòn thì hồi 1% máu mỗi giây, tới khi trúng đòn |
| Phàm (1) | Phản Chấn | Đỡ trúng đòn thì hất văng và làm choáng trong vùng rộng gấp rưỡi |
| Linh (2) | Lôi Bộ | Lướt để lại vệt lôi điện 3 giây |
| Linh (2) | Kiếm Khí | Nhát chém thứ ba liên tiếp phóng kiếm khí xuyên cả hàng |
| Linh (2) | Hồi Phong | Đỡ hoàn hảo thì lướt hồi ngay, Q, E, R hồi nhanh thêm 3 giây |
| Linh (2) | Dư Chấn | Chiêu Q nổ thêm lần hai sau 0,6 giây, bằng 60% lực |
| Linh (2) | Tàn Hồn | Quái chết có 12% hoá hồn, bay tới đánh con gần nhất |
| Linh (2) | Linh Bạo | Nhặt đủ 25 viên Linh Khí thì nổ quanh người, cách nhau ít nhất 2 giây |
| Tiên (4) | Liên Hoàn Bạo | Quái chết có 50% phát nổ, dây chuyền tối đa 2 đời (giảm ngày 2026-12-27) |
| Tiên (4) | Huyết Chú | Q, E, R chưa hồi vẫn tung được, trả bằng 15% máu tối đa |
| Tiên (4) | Pháp Thiên Tượng Địa | Người to gấp rưỡi, húc văng quái thường khi chạm, chạy nhanh hơn 15%, thêm 20% máu tối đa (tăng ngày 2026-12-27) |

### Cân bằng

- Quái chỉ bù khoảng một nửa sức mạnh của bộ thẻ. Tính theo điểm thẻ, không theo tay nghề, trần 10 điểm. Mức bù hiện công khai trong trận.
- Mỗi điểm thêm 3% số quái và 1,5% máu quái thường, có hiệu lực từ đợt kế tiếp. XP mỗi con giảm đúng theo số quái tăng. Không tăng sát thương quái và máu boss.
- Từ 6 điểm thêm một tinh anh có rương ở 88% thời gian của ải.
- **Cặp mạnh, cộng 2 điểm:** Khinh Thân với Lôi Bộ, Huyết Chú với Dư Chấn, Huyết Chú với Cố Thủ, Liên Hoàn Bạo với Linh Bạo.
- **Cặp bị cấm:** Liên Hoàn Bạo với Tàn Hồn, Pháp Thiên Tượng Địa với Phản Chấn.
- Sát thương do thẻ Cơ Duyên gây ra không kích hoạt thẻ Cơ Duyên khác. Tối đa 6 vụ nổ mỗi khung hình và 12 tàn hồn cùng lúc.
- Đạt khi ván có thẻ chết không lệch quá 25% so với ván không thẻ, và hạ boss không nhanh hơn 35 giây.

### Rủi ro

- Sân có trần `HORDE.maxAlive` là 290 con. Cuối ải đã đầy thì tăng số quái vô ích, phải chuyển phần bù sang máu.
- Hậu sơn vốn đã khó hơn mục tiêu, xem "Đo cân bằng ở 0.52.0", nên phải so với ván không thẻ chứ không so với mục tiêu cũ.
- Kỷ lục cũ lập khi chưa có Cơ Duyên. Đề xuất ghi thêm số điểm vào kỷ lục mới và giữ kỷ lục cũ.

Để sau bản thử: thưởng bộ khi gom thẻ cùng hệ, và dị tượng đổi luật cả trận, xem [Phase 6C](phase-06c-choi-lai.md).

## Tiêu chí xong

- Bản lưu cũ mở được, giữ nguyên kỷ lục và mọi kỹ năng đang có.
- Đặt chiêu nào vào E hoặc R cũng chạy đúng, kể cả khi đổi chỗ hai chiêu.
- Thẻ lên cấp không bao giờ ra kỹ năng ngoài bộ đã chọn.
- Vào màn với bộ cũ chỉ tốn một lần bấm.
- Các bộ được đo đều đạt mục tiêu của máy chơi thử.

## Đo cân bằng ở 0.52.0

Máy chơi thử, Màn 1, Phàm Nhân, Giáng Long Chưởng và Bát Hoang Lục Hợp. Mục tiêu là chết 3 đến 14 lần mỗi 10 phút và hạ boss trong 35 đến 80 giây. Mỗi bộ chỉ 4 đến 12 ván nên số còn dao động nhiều.

| Bộ kỹ năng thường | Số ván | Chết mỗi 10 phút | Hạ boss (giây) |
| --- | --- | --- | --- |
| Trước 0.52.0, bốc từ cả 10 | 12 | 27,8 | 95 |
| 5 kỹ năng có sẵn | 4 | 22,8 | 86 |
| 6 kỹ năng tự điền của ô lưu cũ | 12 | 24,3 | 116 |
| Ngự Kiếm Thuật và 5 kỹ năng mới | 8 | 27,0 | 94 |
| Chỉ 4: Ngự Kiếm Thuật, Hoả Cầu Thuật, Thiên Lôi Phù, Luyện Hồn | 8 | 15,9 | 85 |

Bộ 5 hoặc 6 kỹ năng khó ngang trước. Bộ gọn 4 kỹ năng dễ hơn rõ, vì thẻ dồn vào ít thứ hơn. Độ khó giữ nguyên theo quyết định của người dùng.

## Đo cân bằng ở 0.100.0

Máy chơi thử chạy ẩn, Phàm Nhân, kiểu thả diều, không lấy thẻ Nghịch Thiên, 5 kỹ năng có sẵn từ đầu, 8 ván mỗi dòng. Cột "có ngắm" cho máy trỏ chiêu vào con gần nhất, cột kia tung theo hướng đang chạy, là lúc máy hay phun lửa ra chỗ trống. Mục tiêu là chết 3 đến 14 lần mỗi 10 phút và hạ boss trong 35 đến 80 giây.

| Ải | Hai chiêu | Chết mỗi 10 phút (không ngắm / có ngắm) | Hạ boss, giây (không ngắm / có ngắm) |
| --- | --- | --- | --- |
| Rừng gần thôn | Nhất Kiếm Trảm, Bát Hoang Lục Hợp | 13,5 / 11,0 | 48 / 47 |
| Rừng gần thôn | Nhất Kiếm Trảm, Hoả Xà Thuật | 19,3 / 15,3 | 48 / 46 |
| Hậu sơn | Nhất Kiếm Trảm, Bát Hoang Lục Hợp | 18,0 / 15,5 | 84 / 100 |
| Hậu sơn | Nhất Kiếm Trảm, Hoả Xà Thuật | 26,1 / 25,9 | 72 / 87 |

Đổi Bát Hoang lấy Hoả Xà thì hạ boss ngang hoặc nhanh hơn, nhưng chết nhiều hơn khoảng 40 đến 70%. Nguyên nhân có thể là Bát Hoang cho bất tử và đánh cả vòng quanh người, còn Hoả Xà chỉ gây sát thương; phần này chưa đo riêng. Độ khó giữ nguyên, phải chốt cách bù trước khi ẩn Bát Hoang.

## Đo cân bằng ở 0.101.0

Cách đo như ở 0.100.0, chỉ ở Hậu sơn, 8 ván mỗi số. "Có ngắm" là máy đánh vào chỗ con gần nhất đang đứng. Máy không biết ghép combo và không biết ngắm vào giữa đám.

| Đi cùng Nhất Kiếm Trảm | Chết mỗi 10 phút (không ngắm / có ngắm) | Hạ boss, giây (không ngắm / có ngắm) |
| --- | --- | --- |
| Bát Hoang Lục Hợp (0.100.0) | 18,0 / 15,5 | 84 / 100 |
| Hoả Xà Thuật (0.100.0) | 26,1 / 25,9 | 72 / 87 |
| Thanh Đằng Thuật | 25,5 / 17,0 | 84 / 85 |
| Trấn Sơn Ấn | 26,6 / 21,3 | 106 / 88 |

Có ngắm thì Thanh Đằng gần ngang Bát Hoang, Trấn Sơn Ấn nằm giữa Bát Hoang và Hoả Xà. Độ khó giữ nguyên.

## Đo cân bằng ở 0.102.0

Cách đo như trên, chỉ đo có ngắm. Hoả Xà đã bớt 40% sát thương lúc phun, độc của Thanh Đằng đã gấp đôi.

| Ải | Đi cùng Nhất Kiếm Trảm | Số ván | Chết mỗi 10 phút | Hạ boss, giây |
| --- | --- | --- | --- | --- |
| Rừng gần thôn | Hoả Xà Thuật | 8 | 14,0 | 42 |
| Hậu sơn | Hoả Xà Thuật | 8 | 20,3 | 86 |
| Hậu sơn | Thanh Đằng Thuật | 24 | 21,6 (ba lượt: 27,7, 16,4, 20,8) | 92 (101, 75, 99) |
| Hậu sơn | Thanh Đằng Thuật, độc như cũ để đối chứng | 16 | 22,2 (hai lượt: 21,6, 22,8) | 83 (83, 84) |
| Linh Mạch Cổ Đàm | Hoả Xà Thuật | 8 | 17,5 | 42 |
| Linh Mạch Cổ Đàm | Cửu U Trấn Hồn | 8 | 14,6 | 56 |

Cùng một bộ, các lượt 8 ván lệch nhau tới 11 lần chết và 26 giây, nên chênh lệch nhỏ hơn thế giữa hai lượt 8 ván, kể cả ở các bảng trên, chưa kết luận được gì. Độc gấp đôi của Thanh Đằng chạy đúng (có bài playtest) nhưng máy chơi thử chưa cho thấy lợi ích. Hậu sơn vẫn khó hơn mục tiêu; độ khó giữ nguyên theo yêu cầu.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Tàn Dạ và Lưu Nguyệt đánh thế nào, mở bằng việc gì | Bàn khi bắt đầu mục 4 |

## Backlog của phase

- Lưu nhiều bộ và đặt tên cho từng bộ.
- Cộng hưởng kỹ năng, xem [backlog](backlog.md).

## Ghi chú

- Phase 8 thêm màn hình chọn map. Bảng chọn bộ kỹ năng nằm sau bước chọn map, nên giữ nó tách rời màn hình bắt đầu.
- Phase 9A mở skin theo tiến trình, nên dùng chung cách khai báo điều kiện mở.
- Phase 15 mở chiêu khi đột phá: thêm "đột phá" thành một cách mở kho, không làm hệ thống mở khoá thứ hai.
- Kiểu kỹ năng mới cần một bản cho Tâm ma ở Phase 15.
