# Phase 9A: Tiền, tu luyện và Thiên Nghịch Châu

**Mục tiêu:** mỗi ván đều có ích cho ván sau. Người chơi kiếm tiền, tu luyện trong cảnh giới Ngưng Khí và có Thiên Nghịch Châu cứu nguy.

**Cần có trước:** Phase 5 (nơi lưu), Phase 5B (bảng chỉ số, sự kiện trong ván), Phase 8B (biết chắc hướng cốt truyện vui). Phase này gồm cả phần nâng cấp vĩnh viễn, trước đây là Phase 7. **Cỡ:** vừa.

**Không làm ở đây:** trang bị (9B), ba cây bị động (9C), trận độ kiếp (12), chiêu mới và Tâm ma (15), các cảnh giới sau Trúc Cơ (theo từng chương).

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Sức mạnh vĩnh viễn làm game dễ dần | Map cũ mất thử thách, hoặc phải cày mới qua được | Trần sức mạnh, và số ván cần cho mỗi tầng |
| Tiền và giao dịch chạm vào bản lưu | Mất tiền, tiền âm, nhận thưởng hai lần | Thiết kế cửa giao dịch, và cách thử các trường hợp lỗi |
| Thiên Nghịch Châu quay ngược thời gian | Kẹt trong cột, sống lại giữa vùng nổ rồi chết ngay | Quay lại bao nhiêu giây, có bất tử ngắn sau đó không |
| Đổi tên viên XP và tiền | Người đang chơi nhầm lẫn | Chốt tên trước khi sửa chữ |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Một nơi tính chỉ số
- [ ] Dùng bảng chỉ số của Phase 5B, thêm nguồn cảnh giới. Phase 9B thêm nguồn trang bị theo đúng cách này.
- [ ] Màn hình nhân vật hiện chỉ số cuối cùng và từng nguồn.

### 2. Cửa giao dịch dùng chung
- [ ] Một hàm giao dịch duy nhất cho mọi việc thêm hoặc bớt tiền và đồ, theo thiết kế ở dưới.

### 3. Tiền
- [ ] Chốt tên tiền và đổi chữ trong `locale.ts` nếu cần. "Linh Thạch" đang là tên viên XP.
- [ ] Nhận tiền từ quái, tinh anh và boss, cộng thẳng chứ không rơi ra sân. Thua vẫn giữ toàn bộ, thắng thì thưởng thêm.
- [ ] HUD hiện tiền trong ván. Bảng tổng kết hiện tiền nhận được và tổng đang có.
- [ ] Ván dùng công cụ Debug không nhận tiền, theo cùng luật với kỷ lục.

### 4. Tu luyện và cảnh giới (nâng cấp vĩnh viễn)
- [ ] Cảnh giới là dữ liệu. Chỉ khai báo Ngưng Khí đủ các tầng, và Trúc Cơ với một tầng đầu làm đích đột phá. Kết Đan, Nguyên Anh, Hoá Thần thêm khi làm chương tương ứng.
- [ ] Dùng tiền để tu luyện lên từng tầng. Mỗi tầng tăng chỉ số và cho chọn một hướng: sát thương, máu, tốc độ hoặc hồi chiêu.
- [ ] Đột phá đọc một danh sách điều kiện trong dữ liệu: đủ tầng, đã thắng boss nào, đã qua độ kiếp chưa. Qua thì mở vùng mới. Ở phase này thử bằng boss sẵn có và chưa đòi độ kiếp, Phase 12 mới gắn boss chương và trận độ kiếp.
- [ ] Nút tán công: trả lại toàn bộ tiền để chọn hướng khác. Giữ nguyên cảnh giới.
- [ ] Trần sức mạnh ngoài ván, theo thiết kế ở dưới. Tổng lợi ích của mỗi chỉ số từ tu luyện trong một cảnh giới không quá khoảng 30%, để kỹ năng vẫn quan trọng.
- [ ] Viết màn hình tu luyện thành component riêng, vì Phase 11 dời nó vào một NPC.

### 5. Thiên Nghịch Châu
- [ ] Mỗi ván một lần: khi sắp chết, thời gian quay ngược vài giây. Người chơi về vị trí và lượng máu lúc đó, quái quanh đó bị đẩy lùi.
- [ ] Ghi vị trí và máu của người chơi vào một vòng đệm cố định, không cấp phát khi đang chơi. Không tua ngược cả bầy quái.
- [ ] Mở khoá bằng một cờ trong bản lưu. Phase 12 bật cờ này theo cốt truyện, còn ở đây bật khi thắng map đầu tiên. HUD hiện còn hay đã dùng.
- [ ] Máy chơi thử đo cả khi có và không có Thiên Nghịch Châu.

### 6. Skin
Chỉ có một nhân vật chính. Thiết kế ở mục "Skin" bên dưới.

- [x] Xong ở bản 0.84.0. Làm trước cả phase này, cùng đợt với chiêu Q: xoá Kiếm Tu và Pháp Tu khỏi code. Ô lưu đang chọn một trong hai thì về Phàm Nhân, kỷ lục cũ không làm hỏng ô lưu. Giữ lại búp bê ghép từng phần, vì đó là hình dự phòng khi thiếu ảnh.
- [ ] Đổi chữ "nhân vật" thành "skin" ở chỗ chọn trên UI và trong tài liệu.
- [ ] Skin khai báo bằng dữ liệu: hình, nội tại, nét đặc thù, điều kiện mở qua `MILESTONES`. Danh sách này thay cho `SELECTABLE_PRESETS`. Bắt đầu chỉ có Phàm Nhân.
- [ ] Nội tại là một nguồn của `StatSheet`, hiện trong bảng chỉ số.
- [ ] Màn hình chọn hiện cả skin còn khoá kèm nội tại và điều kiện mở, và báo khi vừa mở được.
- [ ] Đo từng skin bằng máy chơi thử.

### 7. Cân bằng
- [ ] Máy chơi thử nhận được cảnh giới giả lập. Đo tầng đầu và tầng cuối của Ngưng Khí trên từng map.

## Thiết kế phần dùng chung

### Cửa giao dịch

Dùng cho: tu luyện, tán công, thưởng cuối ván (9A), bán đồ (9B), nhiệm vụ và shop (11), rèn và Đổ thạch (13), luyện đan (14).

1. Nhận vào những gì phải trả, những gì được nhận, và thay đổi trạng thái đi kèm, ví dụ nhiệm vụ chuyển sang "đã trả".
2. Kiểm tra trước: đủ tiền, đủ đồ, túi còn chỗ, trạng thái còn hợp lệ. Thiếu gì thì trả về lý do để UI hiện, không đổi gì cả.
3. Áp dụng cả gói vào một bản nháp của bản lưu, rồi ghi đúng một lần. Không có lúc nào đã trừ tiền mà chưa có đồ.
4. Kết quả ngẫu nhiên phải bốc trước và nằm trong cùng lần ghi đó, nên tải lại trang không bốc lại được.
5. Không ghi được vào bộ nhớ thì game vẫn chạy tiếp với dữ liệu trong RAM và báo "chưa lưu được", theo quy tắc của Phase 5.

Chống nhận hai lần nhờ bước 2 và 3: phần thưởng và trạng thái "đã trả" luôn đi cùng nhau.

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
| Tu luyện | 30% | 9A |
| Trang bị, gồm cả dòng thuộc tính, cường hoá và bộ | 30% | 9B |
| Tổng | 60% | |

- Các số trên là điểm khởi đầu, chốt lại bằng máy chơi thử.
- Thêm hệ thống mới thì lấy phần từ nguồn đã có, không tăng tổng. Ví dụ Phase 13 thêm cường hoá thì hạ khoảng bốc của dòng thuộc tính, hoặc để cường hoá lấp phần trang bị chưa dùng tới.
- Kiểm tra bằng script: cộng mức cao nhất của mỗi nguồn và báo lỗi khi vượt phần được chia. Bảng chỉ số cũng chặn ở mức tổng, để phòng dữ liệu sai.
- Tu vi, Thẻ Nghịch Thiên và đan dược chỉ có tác dụng trong ván nên không tính vào đây.

## Tiêu chí xong

- Chưa tu luyện gì vẫn thắng được Màn 1, và sau 2 đến 3 ván đầu lên được ít nhất một tầng.
- Đột phá thử được trọn vẹn bằng boss sẵn có.
- Tiền không bao giờ âm. Bấm nhanh nhiều lần vào nút tu luyện chỉ tính đúng số lần đủ tiền.
- Bản lưu của Phase 5 đến 8B mở được, không mất dữ liệu.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Tên tiền | Gọi tiền là Linh Thạch vì hợp truyện tu tiên, và đổi viên XP thành Linh Khí |
| Nội tại của từng skin | Theo bảng ở mục "Skin", có được có mất |
| Ngưng Khí có mấy tầng | Người dùng soát theo truyện. Số tầng là dữ liệu nên đổi được sau |

## Backlog của phase

- Chưa có.

## Ghi chú

- [Phase 9C](phase-09c-cay-bi-dong.md) thêm ba cây bị động. Trước khi làm mục 4, chốt hai điều ở đó: tu luyện còn cho chọn hướng không, và có đặt phần của tu luyện ở 20% thay vì 30% không.
- Người dùng đã đồng ý gộp nâng cấp vĩnh viễn vào cảnh giới, để bớt một lớp chỉ số. Cách này khớp với 5 chương vì mỗi chương ứng với một cảnh giới.
- Làm mục 1 và 2 trước mọi thứ khác. Chỉ số và giao dịch nằm rải rác thì về sau rất khó cân bằng.
- Tiền của ván được ghi một lần lúc kết thúc ván. Đóng tab giữa ván thì mất phần của ván đó, giống quyết định không lưu giữa ván ở Phase 5.
