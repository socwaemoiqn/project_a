# Phase 9A: Tiền, tu luyện, độ kiếp và Thiên Nghịch Châu

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong phần chính, gồm tu luyện, độ kiếp, Trúc Cơ, linh dược, Thương Các, Thiên Nghịch Châu và skin; tu luyện Trúc Cơ chín bậc thêm ở Chương 2. Cho Tâm ma dùng Định Thân Thuật đã bỏ. Còn chơi thử, đo cân bằng và việc Debug không tính linh dược.

**Mục tiêu:** mỗi ván đều có ích cho ván sau. Người chơi kiếm tiền, tu luyện trong cảnh giới Ngưng Khí, độ kiếp để đột phá Trúc Cơ, và có Thiên Nghịch Châu cứu nguy.

**Cần có trước:** Phase 5 (nơi lưu), Phase 5B (bảng chỉ số, sự kiện trong ván), Phase 8B (biết chắc hướng cốt truyện vui). Phase này gồm cả phần nâng cấp vĩnh viễn, trước đây là Phase 7. **Cỡ:** lớn, chia nhiều đợt.

**Không làm ở đây:** trang bị (9B), ba cây bị động (9C), chiêu mới và Tâm ma đánh bằng kỹ năng của người chơi (15), shop đầy đủ (11), các cảnh giới sau Trúc Cơ.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Sức mạnh vĩnh viễn làm game dễ dần | Map cũ mất thử thách, hoặc phải cày mới qua được | Trần sức mạnh, và số ván cần cho mỗi tầng |
| Tiền và giao dịch chạm vào bản lưu | Mất tiền, tiền âm, nhận thưởng hai lần | Thiết kế cửa giao dịch, và cách thử các trường hợp lỗi |
| Thiên Nghịch Châu quay ngược thời gian | Kẹt trong cột, sống lại giữa vùng nổ rồi chết ngay | Quay lại bao nhiêu giây, có bất tử ngắn sau đó không |
| Tâm ma là trận một đấu một, tính từng đòn trúng | Quá khó thì không ai đạt phẩm cao, quá dễ thì phẩm vô nghĩa | Làm bản thử cho người dùng chơi trước, rồi mới chốt số đòn |
| Linh dược Tiên cấp rơi theo may rủi | Cày mãi không ra, nản | Tỉ lệ rơi, và luật ghép 3 thành 1 |
| Bốn phẩm chênh nhau về sức mạnh | Người được Phàm Đạo thấy bị phạt mãi, hoặc bản lưu nào cũng phải cân riêng | Phẩm cao thưởng gì, và nằm trong trần sức mạnh thế nào |
| Đổi tên viên XP và tiền | Người đang chơi nhầm lẫn | Chốt tên trước khi sửa chữ |

- [ ] (Đợt 1 đã bàn xong, các đợt sau còn bàn) Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

Đợt 1 (mục 1 đến 4 và 3B) làm xong ở bản 0.87.0 ngày 2026-12-26, chờ người dùng chơi thử. Đo bằng máy chơi thử, mỗi ván không tính thưởng thắng: Rừng gần thôn khoảng 1.400 Linh Thạch, Hậu sơn khoảng 3.500. Giá ba bậc đầu cộng lại 1.060, cả cảnh giới 39.770, tức khoảng 9 ván thắng Hậu sơn.

### 1. Một nơi tính chỉ số
- [x] Dùng bảng chỉ số của Phase 5B, thêm nguồn cảnh giới. Phase 9B thêm nguồn trang bị theo đúng cách này.
- [x] Màn hình nhân vật hiện chỉ số cuối cùng và từng nguồn.

### 2. Cửa giao dịch dùng chung
- [x] Một hàm giao dịch duy nhất cho mọi việc thêm hoặc bớt tiền và đồ, theo thiết kế ở dưới.

### 3. Tiền
- [x] Tiền tên là Linh Thạch. Viên XP đang mang tên này nên đổi thành Linh Khí ở mọi chữ trong `locale.ts`, cả tiếng Anh, và trong tài liệu, comment.
- [x] Nhận tiền từ quái, tinh anh và boss, cộng thẳng chứ không rơi ra sân. Thua vẫn giữ toàn bộ, thắng thì thưởng thêm.
- [x] HUD hiện tiền trong ván. Bảng tổng kết hiện tiền nhận được và tổng đang có.
- [x] Ván dùng công cụ Debug không nhận tiền, theo cùng luật với kỷ lục.

### 3B. Thôn bản tối thiểu
Người dùng đồng ý ngày 2026-12-26, làm cùng đợt với tiền và tu luyện để có chỗ mở màn hình tu luyện. Thiết kế ở mục "Thôn làm trung tâm" bên dưới. Phase 10 mở rộng tiếp.

- [x] Phím C trong thôn mở bảng nhân vật, bản đầu có Chỉ số và Tu luyện. Trong trận thì phím này khoá.
- [x] Bảng tổng kết luôn có nút Về thôn, cả thắng lẫn thua, kể cả ván không đi từ Cốt truyện.
- [x] Truyền tống trận giữa thôn mở bảng Chọn Ải. Cần có ngay, vì thắng Rừng gần thôn rồi thì cổng thôn khoá.
- [x] Viên châu Tư Đồ Nam trong thôn, lại gần thì mở trang Tu luyện.
- [x] Luyện tập chỉ để thử: mọi kỹ năng dùng được, E và R mở từ cấp 1, không tiền, kỷ lục hay mốc nào, kể cả mốc hạ tinh anh. Giáng Long Chưởng và Định Thân Thuật vì vậy tạm khoá trong trận thật, xem [Phase 6B](phase-06b-kho-ky-nang.md) mục 4B.

Để sau: phím B làm cùng linh dược (mục 4B), menu rút gọn khi thôn đã đủ chỗ thay thế.

### 4. Tu luyện và cảnh giới (nâng cấp vĩnh viễn)
- [x] (Ngưng Khí xong ở 0.87.0, còn Trúc Cơ) Cảnh giới là dữ liệu. Chỉ khai báo Ngưng Khí đủ 9 tầng, mỗi tầng ba kì, và Trúc Cơ với một tầng đầu làm đích đột phá. Kết Đan, Nguyên Anh, Hoá Thần thêm khi làm chương tương ứng. Trúc Cơ xong ở 0.127.0.
- [x] Dùng tiền để tu luyện lên từng kì rồi từng tầng, theo mục "Ngưng Khí" bên dưới. Tăng đều sát thương và máu, không cho chọn hướng.
- [x] Đột phá đọc một danh sách điều kiện trong dữ liệu, theo mục "Độ kiếp và đột phá" bên dưới. Tầng cuối của Ngưng Khí là điều kiện để được độ kiếp. Xong ở 0.127.0.
- [x] Trần sức mạnh ngoài ván, theo thiết kế ở dưới. Tổng lợi ích của mỗi chỉ số từ tu luyện trong một cảnh giới không quá khoảng 20%, để kỹ năng vẫn quan trọng.
- [x] Viết màn hình tu luyện thành component riêng, vì phím C và Tư Đồ Nam cùng mở nó.

### 4B. Độ kiếp và đột phá
Người dùng chốt ngày 2026-12-26. Thiết kế ở mục "Độ kiếp và đột phá" bên dưới. Làm bản thử trận Tâm ma trước, người dùng chơi thấy vui rồi mới làm các mục sau.

- [x] (Bản thử ở 0.112.0, chờ người dùng chơi) Bản thử trận Tâm ma: sân riêng, bóng đen của Vương Lâm dùng lại hình nhân vật, khoảng 4 đòn riêng có cảnh báo, đòn nào cũng né hoặc đỡ được. Đếm số lần trúng đòn và hiện trên HUD. Người dùng chốt ngày 2026-12-27: tạm mượn sân đã có (Hậu sơn), sân riêng làm sau.
- [x] (0.112.0) Người chơi vào trận với E và R mở sẵn, dùng hai chiêu đang mang theo. Không có kỹ năng thường, thẻ hay XP. Thiên Nghịch Châu không có tác dụng.
- [x] (0.119.0) Người dùng chơi thử ngày 2026-12-27 thấy bóng quá yếu. Đợt 1: chạy 4,5, máu 1800, sát thương 10, thêm đòn dịch chuyển rồi chém, từ nửa máu gọi lôi kiếp và chém liền ba lần.
- [x] (0.120.0) Đợt 2: Tâm ma dùng chiêu của người chơi, ưu tiên hai chiêu E, R đang mang, xen chiêu ngẫu nhiên đã mở. Làm Nhất Kiếm Trảm và 5 chiêu trong `spells.ts` trước (viết theo `kind`, để chiêu mới cùng kiểu tự có); Giáng Long, Định Thân, Hoán Vũ sau. Sát thương đặt riêng, giữ chân chỉ khoá rất ngắn.
- ~~Tâm ma dùng nốt Định Thân Thuật (và Bát Hoang khi mở lại). Giáng Long Chưởng và Hoán Vũ xong ở 0.174.0.~~ (bỏ ngày 2027-01-02)
- [ ] Người dùng chơi thử, chốt có vui không và số đòn cho từng phẩm. Mốc 2, 5, 10 đang là tạm.

Phần còn lại chia ba đợt, người dùng đồng ý ngày 2026-12-28: A là bế quan và độ kiếp, B là linh dược, túi đồ và Thương Các, C là đột phá. Đợt A: nơi bế quan là đài đá cạnh viên châu, vẽ bằng code; cần tầng 9 Hậu kì; bỏ lối thử bằng phím G.
- [x] (0.122.0) Nơi bế quan trong thôn, có nút Độ kiếp. Chưa đủ tầng thì nói rõ còn thiếu gì.
- [x] (0.122.0, sét vẽ bằng hiệu ứng của game, chưa dùng phần Thiên Phạt vì sét ở đây không gây sát thương) Cảnh độ kiếp trong engine: mây tối, sét đánh quanh người, camera kéo gần, rồi chuyển sang sân Tâm ma. Dùng lại phần thiên lôi của Thiên Phạt. Bỏ qua được từ lần thứ hai.
- [x] (0.122.0) Thắng Tâm ma thì lưu thành tích tốt nhất. Thua không mất gì và thử lại được ngay.
- [x] (0.126.0) Túi đồ mở bằng phím B trong thôn, bản đầu chỉ chứa linh dược và đan dược. Phase 9B thay bằng túi trữ vật đầy đủ.
- [x] (0.126.0) Linh dược bốn cấp rơi từ boss, tỉ lệ khai báo trong dữ liệu và hiện cho người chơi. Ghép 3 gốc cùng cấp thành 1 gốc cấp trên.
- [x] (0.126.0, giá 10.000, gian hàng vẽ bằng code) Thương Các trong thôn, bản đầu chỉ bán Trúc Cơ Đan bằng Linh Thạch. Phase 11 thêm trang bị và hàng đổi sau mỗi ván.
- [x] (0.127.0, màn Bế quan kín màn hình) Bảng Đột phá: hiện từng điều kiện, phẩm sẽ nhận được, và thứ gì đang kéo phẩm xuống. Bấm Đột phá mới trừ linh dược và đan, đi qua cửa giao dịch.
- [x] (0.127.0) Bảng chúc mừng Trúc Cơ khi đột phá xong: phẩm đạt được, chỉ số nhận được, lời Tư Đồ Nam và nút "Tiếp tục tu luyện". Hiệu ứng lên bậc của Ngưng Khí (0.98.0) cố ý chưa có bảng này.
- [x] (0.127.0, đan chỉ tốn ở lần đầu) Đột phá lại để nâng phẩm. Phẩm không bao giờ tụt.
- [x] (0.127.0 danh hiệu, lượt đổi thẻ và chỉ số cũ; 0.128.0 chí mạng, né tránh, khuếch đại và thu nhỏ cuối, hào quang; chỉ số chưa đo cân bằng) Hào quang, danh hiệu và lượt đổi thẻ theo phẩm.
- [ ] Ván dùng công cụ Debug không rơi linh dược và không tính thành tích Tâm ma.

### 5. Thiên Nghịch Châu
Người dùng chốt ngày 2026-12-28: lần ngã đầu trong ván hiện bảng hỏi có dùng châu không, ghi rõ cái giá. Dùng thì quay về chỗ 3 giây trước, còn 40% máu, bất tử 2 giây; Linh Thạch kiếm trong ván mất 50%, tỉ lệ rơi đồ giảm 25% (linh dược boss còn 75% cơ hội), không tính kỷ lục, thắng vẫn mở ải và kỹ năng. Không dùng thì thua như thường, không phạt. Luyện tập và Tâm ma không có châu.

- [x] (0.138.0) Mỗi ván một lần: ngã xuống thì hỏi, dùng thì quay ngược và đẩy lùi quái.
- [x] (0.138.0) Ghi vị trí vào một vòng đệm cố định, không cấp phát khi đang chơi. Không tua ngược cả bầy quái.
- [x] (0.138.0) Mở khi ô lưu đã thắng một ải (suy từ mốc, không thêm cờ). HUD hiện còn hay đã dùng. Phase 12 đổi sang mở theo cốt truyện.
- [ ] Máy chơi thử đo cả khi có và không có Thiên Nghịch Châu.

### 6. Skin
Làm sau mục 4B, vì Bạch Bào mở khi đột phá Trúc Cơ. Bạch Bào còn cần ảnh mới, xem [backlog](backlog.md). Chỉ có một nhân vật chính. Thiết kế ở mục "Skin" bên dưới.

- [x] Xong ở bản 0.84.0. Làm trước cả phase này, cùng đợt với chiêu Q: xoá Kiếm Tu và Pháp Tu khỏi code. Ô lưu đang chọn một trong hai thì về Phàm Nhân, kỷ lục cũ không làm hỏng ô lưu. Giữ lại búp bê ghép từng phần, vì đó là hình dự phòng khi thiếu ảnh.
Người dùng chốt lại ngày 2026-12-28, thay cho bảng nội tại ở mục "Skin" bên dưới: nội tại chỉ cộng, rải nhiều chỉ số, có cộng theo hệ; Phàm Nhân không cộng gì; Hắc Bào và Bạch Bào khoá, mở sau này; mỗi skin có chiêu Q riêng và chiêu đủ ngũ hành riêng theo chiêu Q đó; hình hai skin vẽ lại theo nét Phàm Nhân.

- [x] (0.130.0) Đợt A: skin khai báo bằng dữ liệu (`skins.ts`), nội tại là một nguồn của `StatSheet`, trang Skin trong bảng Nhân vật, vòng chân riêng, Trainer mở tạm.
- [x] (0.131.0, chờ người dùng xem) Đợt B: hình mới cho Hắc Bào và Bạch Bào (người dùng tạo ảnh).
- [x] (0.132.0, chờ người dùng chơi thử) Đợt C: Hồn Phiên và Ngũ Hành Phiên (Hắc Bào), Huyền Băng Kiếm và Ngũ Hành Kiếm (Bạch Bào). Cả hai giữ luật máu càng thấp đánh càng đau như Bất Khuất Quyền.
- [x] Điều kiện mở hai skin. Đã mở bằng thử thách: Bạch Bào khi đột phá Trúc Cơ, Hắc Bào khi thắng Cổ Đàm bậc Hiểm.
- [ ] Đo từng skin bằng máy chơi thử, khi người dùng xác nhận.

### 7. Cân bằng
- [x] Máy chơi thử nhận được cảnh giới giả lập (`CULTIVATION` trong `simulate.js`). Đo tầng đầu và tầng cuối của Ngưng Khí trên từng map.

## Thiết kế phần dùng chung

### Cửa giao dịch

Dùng cho: tu luyện, đột phá, ghép linh dược, thưởng cuối ván (9A), bán đồ (9B), nhiệm vụ và shop (11), rèn và Đổ thạch (13), luyện đan (14).

1. Nhận vào những gì phải trả, những gì được nhận, và thay đổi trạng thái đi kèm, ví dụ nhiệm vụ chuyển sang "đã trả".
2. Kiểm tra trước: đủ tiền, đủ đồ, túi còn chỗ, trạng thái còn hợp lệ. Thiếu gì thì trả về lý do để UI hiện, không đổi gì cả.
3. Áp dụng cả gói vào một bản nháp của bản lưu, rồi ghi đúng một lần. Không có lúc nào đã trừ tiền mà chưa có đồ.
4. Kết quả ngẫu nhiên phải bốc trước và nằm trong cùng lần ghi đó, nên tải lại trang không bốc lại được.
5. Không ghi được vào bộ nhớ thì game vẫn chạy tiếp với dữ liệu trong RAM và báo "chưa lưu được", theo quy tắc của Phase 5.

Chống nhận hai lần nhờ bước 2 và 3: phần thưởng và trạng thái "đã trả" luôn đi cùng nhau.

### Thôn làm trung tâm

Người dùng chốt ngày 2026-12-26:

- Mọi chức năng mở từ một NPC hoặc một nơi trong thôn. Một số có phím tắt. Phím tắt chỉ dùng được ở thôn, trong trận thì khoá.
- **C: thông tin nhân vật,** gồm nhiều tính năng.
- **B: túi đồ,** chứa trang bị, linh dược, đan dược và danh sách skin.
- **Thương Các** bán đan dược, trang bị. Trúc Cơ Đan bán ở đây.
- Bảng tổng kết luôn có nút Về thôn, cả khi thắng lẫn thua.
- Menu về sau chỉ còn: Vào game, lưu và tải game, cài đặt, nhật ký thay đổi. Chỉ rút gọn khi trong thôn đã có đủ chỗ thay thế.
- **Ải Luyện tập** chỉ để thử: không cho tiền, đồ rơi, kỷ lục hay mốc mở khoá. Ở đó dùng được mọi kỹ năng, kể cả chưa mở.
- **Truyền tống trận** giữa thôn mở bảng Chọn Ải.
- (0.162.0, người dùng yêu cầu ngày 2026-12-30) Trận thành đài đá lớn tám trụ ở chính giữa thôn, thay giếng. Về thôn thì xuất hiện cạnh trận.
- (0.163.0, người dùng hỏi nơi bế quan ngày 2026-12-30) Đài bế quan thành động phủ ở phía tây thôn, không còn nằm trong sân nhà.
- **Chiêu đặc biệt hiện có sẽ ẩn hết lúc đầu game,** sau khi làm một số chiêu mới hợp cốt truyện ([Phase 6B](phase-06b-kho-ky-nang.md), mục 4B).

Đề xuất của Claude, chưa duyệt:

- Trang của phím C: Chỉ số, Tu luyện, Kỹ năng. Tư Đồ Nam cũng mở trang Tu luyện. Bản đầu ông là viên châu phát sáng, chưa cần ảnh.
- Phím M mở nhanh bảng Chọn Ải.
- Độ kiếp và Thương Các không có phím tắt, phải đi tới.

### Ngưng Khí

Người dùng chốt ngày 2026-12-26: 9 tầng, mỗi tầng chia Sơ kì, Trung kì, Hậu kì. Tổng cộng 27 bậc. Người mới bắt đầu ở Tầng 1 Sơ kì, nên có 26 lần nâng.

Cách chia dưới đây do Claude tính lại cho 9 tầng, giữ tổng khoảng 20% sát thương và máu đã được đồng ý. Chỉnh lại sau khi đo.

| Lần nâng | Số lần | Mỗi lần tăng | Cộng |
| --- | --- | --- | --- |
| Lên Trung kì hoặc Hậu kì | 18 | 0,5% | 9% |
| Lên tầng 2, 4, 5, 7, 8 | 5 | 1% | 5% |
| Lên tầng 3, 6, 9 (mốc lớn) | 3 | 2% | 6% |

Tầng 9 Hậu kì là điều kiện để được độ kiếp.

**Cập nhật ngày 2026-12-29 (bản 0.146.0), người dùng chốt, thay bảng trên và mọi chỗ ghi 20% cho tu luyện:** số bậc và giá giữ nguyên, mỗi lần tăng gấp đôi (kì 1%, tầng 2%, mốc lớn 4%), tổng 40%. Ba mốc đổi cách chơi: tầng 3 thêm 1 lượt đổi thẻ, tầng 6 vào trận được chọn ngay 1 thẻ, tầng 9 tầm hút Linh Khí +50%.

### Độ kiếp và đột phá

Người dùng nêu ý tưởng và đồng ý thiết kế này ngày 2026-12-26. Các con số chỉ là khởi điểm, chỉnh lại sau khi chơi thử.

**Luồng:** đủ tầng cuối của Ngưng Khí, vào nơi bế quan trong thôn, bấm Độ kiếp, xem cảnh độ kiếp, đánh Tâm ma. Thắng thì có thành tích, là một điều kiện để đột phá. Có thêm linh dược và Trúc Cơ Đan thì bấm Đột phá.

| Phẩm | Số lần trúng đòn của Tâm ma | Linh dược từ boss | Mua ở shop |
| --- | --- | --- | --- |
| Trúc Cơ Phàm Đạo | Chỉ cần thắng | Phàm cấp | Trúc Cơ Đan |
| Trúc Cơ Nhân Đạo | Tối đa 10 | Linh cấp | Trúc Cơ Đan |
| Trúc Cơ Địa Đạo | Tối đa 5 | Thượng cấp | Trúc Cơ Đan |
| Trúc Cơ Thiên Đạo | Tối đa 2 | Tiên cấp | Trúc Cơ Đan |

- Phẩm nhận được là mức thấp nhất trong hai điều kiện: số lần trúng đòn và cấp linh dược. Né hoặc đỡ được thì không tính là trúng.
- Tên phẩm dùng tiếp cho các cảnh giới sau, ví dụ Kết Đan Thiên Đạo.
- Trúc Cơ Đan giá cao, người chơi phải tích Linh Thạch. Giá chốt sau khi đo được mỗi ván kiếm bao nhiêu.
- Tỉ lệ rơi khởi điểm mỗi lần hạ boss: Phàm 57%, Linh 28%, Thượng 10%, Tiên 5% (người dùng chốt Tiên 5% ngày 2026-12-28). Mỗi lần hạ boss được đúng một gốc, ghép 3 thành 1.
- Thua Tâm ma không mất gì. Linh dược và đan chỉ mất khi bấm Đột phá.
- Đột phá rồi vẫn làm lại được để nâng phẩm, nên không ai phải ôm đồ chờ Thiên Đạo.
- Phẩm cao thưởng chủ yếu là hào quang, danh hiệu và lượt đổi thẻ. Phần chỉ số chênh nhau ít và nằm trong trần sức mạnh.
- Gọi vật rơi từ boss là "linh dược", không gọi "linh căn", vì linh căn là hệ của nhân vật trong [Phase 6D](phase-06d-ngu-hanh.md).
- Tâm ma bản đầu có đòn riêng. Bản đánh bằng kỹ năng của người chơi ở [Phase 15](phase-15-tam-ma-chieu-moi.md).
- Người dùng gợi ý ngày 2026-12-26: có thể thêm thiên lôi vào trận Tâm ma. Đề xuất: bản thử đầu chưa có. Thấy trận hay rồi mới thêm từ lúc Tâm ma còn nửa máu, sét có cảnh báo và trúng sét cũng tính là một lần trúng đòn.
- Cảnh giới tách khỏi cốt truyện: truyện mở vùng và ải, còn cảnh giới do người chơi tự lên. Lời thoại không được nói chắc nhân vật đang ở cảnh giới nào.

### Skin

Chốt ngày 2026-12-26: chỉ có một nhân vật chính là Vương Lâm, sau này mở thêm nhiều skin. Skin mang nội tại chỉ số, hình mới và thêm vài thứ đặc thù. Quyết định này thay cho ý cũ "skin chỉ đổi hình".

Đề xuất của Claude, chưa duyệt:

- Nội tại luôn có được và mất, tổng gần bằng không. Nhờ vậy skin là cách chơi khác chứ không phải bậc sức mạnh, không ai bị ép dùng một skin, và không tốn phần nào trong trần sức mạnh.
- Mọi skin dùng chung Bất Khuất Quyền. Nét đặc thù là màu và hiệu ứng của chiêu, vòng sáng dưới chân, vệt lướt, dáng đứng.

| Skin | Nội tại | Mở khi |
| --- | --- | --- |
| Phàm Nhân | Không có, làm mốc cân bằng | Có sẵn |
| Hắc Bào | Sát thương +8%, máu tối đa -8% | Đang mở sẵn, sau này gắn vào một mốc |
| Bạch Bào | Hồi chiêu nhanh hơn 8%, sát thương -5% | Đột phá Trúc Cơ |

### Trần sức mạnh ngoài ván

Mỗi cảnh giới có một ngân sách cho từng chỉ số, và mọi nguồn ngoài ván chia nhau ngân sách đó.

| Nguồn | Phần ở Ngưng Khí | Bắt đầu từ |
| --- | --- | --- |
| Tu luyện | 20% | 9A |
| Trang bị, gồm cả dòng thuộc tính, cường hoá và bộ | 30% | 9B |
| Dành cho cây bị động | 10% | 9C |
| Tổng | 60% | |

- Bảng trên chỉ tính cho Ngưng Khí. Trúc Cơ ở mục "Sức mạnh của Trúc Cơ" bên dưới.
- Nội tại của skin có được có mất nên không nằm trong bảng, và mức chặn của bảng chỉ số phải bỏ nguồn này ra.
- Các số trên là điểm khởi đầu, chốt lại bằng máy chơi thử.
- Ngày 2026-12-30 người dùng cho trang bị mạnh hơn hẳn: phần 30% ở trên không còn đúng, trần mới theo từng chỉ số ở [phase-09b-trang-bi.md](phase-09b-trang-bi.md).
- Thêm hệ thống mới thì lấy phần từ nguồn đã có, không tăng tổng. Ví dụ Phase 13 thêm cường hoá thì hạ khoảng bốc của dòng thuộc tính, hoặc để cường hoá lấp phần trang bị chưa dùng tới.
- Kiểm tra bằng script: cộng mức cao nhất của mỗi nguồn và báo lỗi khi vượt phần được chia. Bảng chỉ số cũng chặn ở mức tổng, để phòng dữ liệu sai.
- Tu vi, Thẻ Nghịch Thiên và đan dược chỉ có tác dụng trong ván nên không tính vào đây.

### Sức mạnh của Trúc Cơ

Người dùng duyệt ngày 2026-12-26, chưa viết code. Bản đầu chỉ cộng sát thương và máu, người dùng yêu cầu đa dạng chỉ số hơn nên làm lại. Phẩm cao hơn vừa cộng nhiều hơn, vừa có thêm loại chỉ số mới.

| Chỉ số | Phàm Đạo | Nhân Đạo | Địa Đạo | Thiên Đạo |
| --- | --- | --- | --- | --- |
| Sát thương | +6% | +7% | +8% | +9% |
| Máu tối đa | +6% | +8% | +10% | +12% |
| Hồi linh lực (lướt và đỡ đòn) | +10% | +15% | +20% | +25% |
| Tỉ lệ chí mạng | | +3% | +4% | +5% |
| Tốc độ chạy | | +3% | +4% | +5% |
| Né tránh | | | +3% | +5% |
| Hồi chiêu | | | -2% | -3% |
| Giảm thời gian bất lợi | | | +10% | +15% |
| Lượt đổi thẻ mỗi ván | | | +1 | +1 |
| Khuếch đại sát thương cuối cùng | | | | +3% |
| Thu nhỏ sát thương cuối cùng | | | | +3% |
| Hình | | Danh hiệu | Danh hiệu, hào quang nhẹ | Danh hiệu, hào quang riêng |

- Số loại chỉ số được cộng: Phàm Đạo 3, Nhân Đạo 5, Địa Đạo 9, Thiên Đạo 11. Nghĩa và trần của từng chỉ số ở [chi-so-nhan-vat.md](chi-so-nhan-vat.md).
- Tính cả 20% của Ngưng Khí, Thiên Đạo hơn Phàm Đạo khoảng 11% sức đánh và 14% sức chịu, chưa kể hồi linh lực và tốc độ chạy. Phàm Đạo không bị kẹt.
- Mỗi cảnh giới có 20% sát thương và máu cho tu luyện, giống Ngưng Khí. Đột phá dùng nhiều nhất 12%, còn ít nhất 8% cho các tầng Trúc Cơ sau này. Các chỉ số khác tính vào sức đánh và sức chịu của trần sức mạnh.
- Đột phá lại thì thay mức cũ, không cộng dồn.
- Ải của Chương 2 cân theo Phàm Đạo, để không ai bị ép cày Thiên Đạo.

## Tiêu chí xong

- Chưa tu luyện gì vẫn thắng được Màn 1, và sau 2 đến 3 ván đầu lên được ít nhất một tầng.
- Đi trọn được một vòng: đủ tầng, độ kiếp, thắng Tâm ma, có linh dược và Trúc Cơ Đan, đột phá, rồi đột phá lại để nâng phẩm.
- Mọi đòn của Tâm ma đều né hoặc đỡ được, nên về lý thuyết không trúng đòn nào cũng thắng được.
- Tải lại trang ở bất kỳ bước nào cũng không mất linh dược, đan hay thành tích, và không nhận hai lần.
- Tiền không bao giờ âm. Bấm nhanh nhiều lần vào nút tu luyện chỉ tính đúng số lần đủ tiền.
- Bản lưu của Phase 5 đến 8B mở được, không mất dữ liệu.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Thiên Nghịch Châu quay lại thế nào | Về vị trí 3 giây trước, máu ít nhất 40%, bất tử 2 giây |
| Nội tại của từng skin | Theo bảng ở mục "Skin", có được có mất |

## Backlog của phase

- Chưa có.

## Ghi chú

- [Phase 9C](phase-09c-cay-bi-dong.md) thêm ba cây bị động. Hai điều liên quan đã chốt: tu luyện không cho chọn hướng, và phần của tu luyện là 20%.
- Người dùng đã đồng ý gộp nâng cấp vĩnh viễn vào cảnh giới, để bớt một lớp chỉ số. Ban đầu mỗi chương ứng với một cảnh giới. Từ ngày 2026-12-26 cảnh giới tách khỏi cốt truyện, vì người dùng thấy gò bó.
- Làm mục 1 và 2 trước mọi thứ khác. Chỉ số và giao dịch nằm rải rác thì về sau rất khó cân bằng.
- Tiền của ván được ghi một lần lúc kết thúc ván. Đóng tab giữa ván thì mất phần của ván đó, giống quyết định không lưu giữa ván ở Phase 5.
