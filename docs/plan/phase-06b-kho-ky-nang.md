# Phase 6B: Kho kỹ năng và chọn bộ trước màn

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
- [ ] Tách kỹ năng đặc biệt theo kiểu, để chiêu mới cùng kiểu chỉ cần dữ liệu. Phần này lấy từ mục 1 của [Phase 15](phase-15-tam-ma-chieu-moi.md).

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

- [ ] Người dùng duyệt danh sách và cách đánh của từng chiêu ở mục "Chiêu mới đề xuất".
- [ ] Làm từng nhóm 2 đến 3 chiêu, cho người dùng xem hình rồi mới làm nhóm sau.
- [ ] Mỗi nhóm: chạy máy chơi thử (skill `balance-game`) với nhiều bộ khác nhau.

### 4B. Chiêu đặc biệt đầu game, rồi khoá Giáng Long Chưởng

Phải làm theo đúng thứ tự: Giáng Long Chưởng đang là chiêu mặc định của phím E, nên cần có chiêu thay thế trước khi khoá.

- [x] Chiêu có sẵn thay ở phím E là Nhất Kiếm Trảm, người dùng đồng ý ngày 2026-12-26.
- [ ] **Người dùng thêm ngày 2026-12-26:** đầu game ẩn hết chiêu đặc biệt hiện có, và làm chiêu mới hợp cốt truyện. Chỉ ẩn sau khi đã có chiêu mới, để phím E và R không bị trống. Còn hỏi: Nhất Kiếm Trảm có giữ lại làm chiêu đầu không, và khi nào các chiêu cũ hiện lại.
- [x] Đổi `tich_diet_chi` trong `SKILL_UNLOCKS` thành `champion:chu_vuong`. Làm cùng đợt 1 của Phase 9A. Phải có trước ngũ hành đợt 1, vì đợt đó thử hệ Thủy bằng Tịch Diệt Chỉ. Ô lưu đã có chiêu thì giữ.
- [ ] Đưa Thanh Mộc Giao Long vào một ải thật, rồi đổi mốc của Giáng Long Chưởng và Định Thân Thuật từ `stage:trial` sang ải đó. Người dùng chốt làm sân mới. Kịch bản, sân và chỗ đứng của ải đã duyệt, ở [kich-ban-chuong-1.md](kich-ban-chuong-1.md).
- [ ] Người dùng chốt danh sách các chiêu đầu game còn lại.
- [x] Làm chiêu có sẵn đầu tiên, đặt vào `DEFAULT_LOADOUT` thay Giáng Long Chưởng.
- [x] Đổi `dragon` trong `SKILL_UNLOCKS` thành `stage:trial`. Ô lưu đã hạ rồng thì giữ chiêu, ô chưa hạ mà đang mang chiêu này thì phím E về chiêu mặc định mới.
- [ ] Đo lại ải Rừng gần thôn, vì người mới không còn Giáng Long Chưởng.
- [ ] Làm các chiêu còn lại, rồi chỉnh lại Giáng Long Chưởng.

### 4C. Chiêu Q: Bất Khuất Quyền

- [x] Người dùng chốt chiêu Q ngày 2026-12-26.
- [x] Sát thương tăng theo phần máu đã mất, có trần, số liệu nằm trong dữ liệu.
- [x] Hình, tiếng, tên và mô tả thay cho Phá Thạch Quyền. Người chơi nhìn ra được đòn đang mạnh hơn khi máu thấp.
- [ ] Đo lại bằng máy chơi thử, vì chiêu Q có từ đầu ván.

### 5. Cơ Duyên: thẻ đổi lối chơi trong trận

Người dùng đã duyệt danh sách thẻ, mức bù và tên gọi ngày 2026-12-26. Chưa bắt đầu sửa code, chờ người dùng bảo làm. Thiết kế ở mục "Cơ Duyên" bên dưới.

- [x] Người dùng duyệt danh sách thẻ (còn 14 thẻ, bỏ Săn Đầu), mức bù độ khó và tên gọi.
- [ ] Đo lại độ khó của bản hiện tại để có mốc so sánh.
- [ ] Đợt 1: bảng chọn, 5 thẻ Phàm, 6 thẻ Linh, điểm và mức bù qua `DifficultySystem`, hiện mức bù trên HUD. Chưa ra phẩm Tiên.
- [ ] Đợt 2: 3 thẻ Tiên, cặp mạnh, cặp bị cấm.
- [ ] Dạy máy chơi thử chọn thẻ, rồi đo ván không thẻ, ván 3 Phàm và ván có cặp mạnh.
- [ ] Người dùng chơi thử Hồi Phong và Phản Chấn, vì máy chơi thử không biết đỡ.

## Chiêu mới đề xuất

Chưa duyệt. Cách đánh của từng chiêu sẽ viết và bàn khi bắt đầu mục 4.

| Loại | Chiêu | Dạng tối thượng |
| --- | --- | --- |
| Đặc biệt | Tàn Dạ | |
| Đặc biệt | Lưu Nguyệt | |

### Chiêu đặc biệt đầu game

Nhất Kiếm Trảm đã được đồng ý, bốn chiêu còn lại là gợi ý chưa duyệt. Mỗi hệ ngũ hành một chiêu, chỉ một động tác, yếu hơn Giáng Long Chưởng và Bát Hoang Lục Hợp nhưng hồi nhanh hơn.

| Chiêu | Hệ | Cách đánh | Cách mở |
| --- | --- | --- | --- |
| Nhất Kiếm Trảm | Kim | Phóng một đường kiếm khí thẳng theo hướng ngắm, xuyên qua quái | Có sẵn, thay Giáng Long Chưởng ở phím E |
| Hoả Xà Thuật | Hỏa | Phun lửa hình quạt trước mặt | Hạ Độc Chu Vương |
| Băng Trùy Thuật | Thủy | Gai băng mọc quanh người, làm quái chậm lại | Thắng Rừng gần thôn |
| Thanh Đằng Thuật | Mộc | Dây leo mọc ở chỗ ngắm, giữ chân và gây độc | Hạ Huyết Lang Vương |
| Trấn Sơn Ấn | Thổ | Ấn đá rơi xuống chỗ ngắm, làm choáng ngắn | Hạ Thạch Ma Vương |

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

- Ba lần, ở 10%, 40% và 65% thời gian của ải. Mỗi lần hiện 3 thẻ cùng phẩm, chọn 1. Có thẻ lên cấp đang chờ thì mở chung một lần dừng.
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
| Tiên (4) | Liên Hoàn Bạo | Quái chết thì nổ, nổ dây chuyền tối đa 3 đời |
| Tiên (4) | Huyết Chú | Q, E, R chưa hồi vẫn tung được, trả bằng 15% máu tối đa |
| Tiên (4) | Pháp Thiên Tượng Địa | Người to gấp rưỡi, húc văng quái thường khi chạm, đi chậm hơn 20% |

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
