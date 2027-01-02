# Phase 16: Co-op 2 người

> **Tình trạng ngày 2027-01-02 (bản 0.247.1):** đã làm xong bản chơi được: phòng và mã, quái và boss, lên cấp chọn thẻ riêng, chiêu Q, E, R, cứu bạn, phần thưởng riêng, bạn rời thì chơi tiếp. Đã thử bằng hai trình duyệt trên một máy, **chưa thử trên hai máy, hai mạng**. Mục "Hiện trạng" đọc từ bản cũ.

**Mục tiêu:** chọn bí cảnh, tạo phòng, gửi mã cho bạn, rồi hai người vào đánh chung một map.

**Cần có trước:** Phase 8 (chọn map), Phase 12 (Chương 1 đã chơi trọn). Ngày 2027-01-02 người dùng bảo làm luôn, không chờ [Phase 18](phase-18-thong-thien-thap.md) (tháp) và [Phase 17](phase-17-ai-vo-tan.md) (vô tận). **Cỡ:** rất lớn, nên chia thành nhiều đợt.

Ý tưởng của người dùng ngày 2026-12-25. Người dùng đã đồng ý hướng làm và luật chơi ở phần "Đã chốt".

## Hiện trạng

Đọc code ngày 2026-12-25, bản 0.38.0. Tới lúc làm phải đọc lại.

- Khoảng 25 file trong `src/engine/` biết tới `player`, và engine chỉ có đúng một `player`. Quái đuổi theo, đòn của quái, đạn, kỹ năng, vật phẩm và camera đều dùng nhân vật đó.
- `RunFlow.isFrozen` dừng cả sân khi chọn thẻ, mở rương hoặc tạm dừng. Mất focus cửa sổ cũng tự tạm dừng.
- Khựng hình khi đánh trúng làm chậm cả sân, không riêng ai.
- Vòng lặp chạy bằng `requestAnimationFrame`, nên trình duyệt ngừng gọi khi tab bị ẩn. Chủ phòng ẩn tab thì sân của cả hai người đứng lại.
- Game chạy trên trình duyệt, chưa có phần mạng cho trận đấu. Từ bản 0.235.0 đã có tài khoản và lưu online qua Supabase.
- Điểm thuận lợi: `CharacterController` nhận mọi `CharacterIntent`, nên người chơi thứ hai có thể điều khiển nhân vật bằng dữ liệu gửi qua mạng.

## Đã chốt

Người dùng đồng ý ngày 2027-01-02. Thay cho bản chốt ngày 2026-12-25 ở những chỗ khác nhau. Người dùng sẽ chơi với bạn ở xa, đôi lúc cùng nhà.

**Cách nối mạng**

- Hai người, vào phòng bằng mã, nối bằng WebRTC. Máy chủ phòng tính toàn bộ trận.
- Supabase giúp hai máy tìm thấy nhau.
- Có máy chuyển tiếp TURN ngay từ bản đầu, dùng [Open Relay](https://metered.ca/tools/openrelay/) của Metered. Theo trang của họ: miễn phí 20 GB mỗi tháng, cần đăng ký lấy khóa.
- Khóa bí mật giữ qua một hàm nhỏ trên Vercel, không nằm trong mã của game.
- Máy người khách di chuyển ngay khi bấm; sát thương và máu do chủ phòng quyết.
- Chủ phòng thoát thì ván kết thúc.

**Luật chơi**

- Kinh nghiệm chung. Lên cấp thì mỗi người chọn thẻ riêng trong 15 giây, **trận tạm dừng trong lúc chọn**.
- Gục thì đồng đội đứng cạnh 3 giây để cứu. Cả hai cùng gục là thua.
- Quái và boss thêm khoảng 60% máu, sát thương giữ nguyên.
- Đồ rơi trong trận nằm chung trên sân, phần thưởng sau trận mỗi người một phần riêng.
- Chỉ áp dụng cho các ải trong chương (cả boss). Không có Luyện tập, xếp hạng, Tâm ma hay cốt truyện.
- Hết 20 GB chuyển tiếp của tháng thì không khoá chơi chung: hai máy nối thẳng được vẫn chơi, còn lại thấy "Hết lượt chơi xa tháng này".

**Ba bước**

1. Phòng, và hai người thấy nhau di chuyển.
2. Đồng bộ quái, sát thương và boss.
3. Thẻ, phần thưởng, mất kết nối.

Xong mỗi bước thì người dùng chơi thử rồi mới làm tiếp.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Code đang giả định chỉ có một nhân vật | Sửa nhiều file, dễ hỏng chế độ một người | Làm riêng mục 1, so vết bằng `npm run trace` trước khi đụng tới mạng |
| Đồng bộ cả bầy quái, đạn và chiêu qua mạng | Giật, quái nhảy vị trí, tốn băng thông | Gửi những gì và bao nhiêu lần mỗi giây, đo ở bản thử |
| Độ trễ của người vào phòng | Né và đỡ đòn không ăn dù bấm đúng lúc | Máy nào quyết định người khách có trúng đòn không |
| Một người đang chọn thẻ làm người kia phải chờ | Trận bị ngắt quãng | Hai người lên cấp cùng lúc nên chờ tối đa 15 giây; báo rõ đang chờ ai |
| Hết 20 GB chuyển tiếp của tháng | Người ở mạng chặn nối thẳng không vào được | Báo lỗi rõ; đổi dịch vụ chỉ cần thay khóa và địa chỉ |
| Chủ phòng ẩn tab hoặc máy yếu | Cả hai người cùng bị đứng hoặc giật | Báo cho người kia biết, hay kết thúc ván sau một lúc |
| Hai máy chạy hai phiên bản khác nhau | Lỗi khó hiểu giữa ván | Khác version thì không cho vào phòng, và nói rõ lý do |

- [x] Đã thảo luận với người dùng, và ghi lại quyết định vào file này (2027-01-02). Rủi ro mới gặp khi làm thì bàn tiếp.

## Checklist theo thứ tự

### 1. Cho engine chứa được hai nhân vật
- [ ] Lưu mốc bằng `npm run trace -- --save` trước khi sửa.
- [ ] Đổi từ một `player` sang danh sách nhân vật. Quái chọn người để đuổi, đòn và đạn của quái trúng được cả hai.
- [ ] Mỗi người có kỹ năng, chỉ số, linh lực và hồi chiêu riêng. Sát thương ghi công theo từng người.
- [ ] Chế độ một người phải cho vết trùng khớp với mốc.

### 2. Bản thử: hai người chạy và đánh chung một sân
- [x] Bước 1 (0.242.0): nối hai máy bằng mã phòng (Supabase tìm nhau, Open Relay chuyển tiếp, hàm Vercel giữ khóa) ngay trong game, từ bảng Chọn Ải. Hai người thấy nhau chạy, lướt, chém. Làm bằng một nhân vật thứ hai riêng, chưa đổi `player` thành danh sách (mục 1 làm ở bước 2).
- [ ] Người dùng chơi thử trên hai máy, hai mạng.
- [ ] Người khách gửi điều muốn làm (`CharacterIntent`), chủ phòng gửi lại trạng thái sân.
- [ ] Nhân vật của người khách phản hồi ngay khi bấm phím. Nhân vật kia và quái di chuyển mượt giữa hai lần nhận dữ liệu.
- [ ] Chỉ có chạy, đòn chém và quái thường. Chưa có thẻ, vật phẩm, chiêu hay boss.
- [ ] Đo độ trễ, băng thông và FPS với bầy quái đông, trên hai máy và hai mạng khác nhau.
- [ ] **Dừng lại cho người dùng chơi thử với một người bạn**, rồi mới quyết định làm tiếp, đổi cách nối mạng hay dừng phase.

### 3. Tạo phòng và vào phòng
- [ ] Từ màn hình chọn map: tạo phòng, hiện mã để gửi, hoặc nhập mã để vào.
- [ ] Phòng chờ hiện map, nhân vật của hai người và nút sẵn sàng.
- [ ] Báo rõ khi sai mã, phòng đầy, khác version hoặc không nối được.

### 4. Luật chơi cho hai người
- [ ] Chọn thẻ thì trận tạm dừng, đếm ngược 15 giây. Hết giờ thì tự chọn.
- [ ] XP dùng chung, hai người lên cấp cùng lúc và mỗi người bốc thẻ riêng.
- [ ] Đồ rơi riêng: mỗi người chỉ thấy và nhặt đồ của mình.
- [ ] Gục và cứu: đồng đội đứng cạnh 3 giây thì người gục dậy lại. Cả hai cùng gục là thua.
- [ ] Mở rương không dừng game.
- [ ] Bỏ dừng sân khi tạm dừng hoặc mất focus. Chế độ một người giữ nguyên cách dừng hiện có.

### 5. Đồng bộ phần còn lại
- [ ] Kỹ năng thường, dạng tối thượng và ba chiêu.
- [ ] Đạn, vùng cảnh báo, tinh anh, boss các giai đoạn và tuyệt kỹ, Thiên Phạt.
- [ ] Hiệu ứng và âm thanh tự chạy ở mỗi máy theo sự kiện, không gửi từng hạt qua mạng.

### 6. Giao diện
- [ ] Máu và trạng thái của đồng đội trên HUD, mũi tên chỉ hướng khi ở ngoài khung hình.
- [ ] Bảng tổng kết có sát thương của từng người.
- [ ] Báo khi mạng yếu hoặc đang mất kết nối.

### 7. Cân bằng và mất kết nối
- [ ] Máu quái và boss thêm khoảng 60% khi hai người, sát thương giữ nguyên; số nằm trong `difficulty.ts`, áp dụng bởi `DifficultySystem`.
- [ ] Máy chơi thử chạy được hai nhân vật, đo lại các map.
- [ ] Người khách rớt mạng thì chủ phòng chơi tiếp. Chủ phòng thoát thì người khách thấy bảng tổng kết.

## Tiêu chí xong

- Hai người ở hai mạng khác nhau chơi trọn một map, từ lúc tạo phòng tới bảng tổng kết.
- Người khách né và đỡ được mọi đòn có cảnh báo ở độ trễ mục tiêu. Con số chốt sau bản thử.
- Lên cấp, mở rương hoặc chuyển tab không làm đứng sân của người kia mà không có thông báo.
- Chế độ một người chơi y như trước, vết trùng khớp với mốc.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Hết 15 giây chọn thẻ thì lấy thẻ nào | Thẻ đầu tiên |
| Dậy lại với bao nhiêu máu | 30%, chỉnh lại sau khi chơi thử |
| Hai người có phải ở gần nhau không | Không ép, vì mỗi máy có camera riêng |
| Thẻ Nghịch Thiên làm Thiên Phạt nặng thêm cho ai | Chỉ người đã lấy thẻ |
| Tiến độ và phần thưởng tính cho ai | Cả hai nhận phần thưởng. Mở map mới chỉ tính cho người đã mở được map đó |
| Kỷ lục co-op | Tách riêng khỏi kỷ lục một người |
| Giới hạn của Open Relay có còn như trên không | Xem lại ngay trước khi làm, vì các dịch vụ này hay đổi |

## Backlog của phase

- Vào lại ván sau khi rớt mạng.
- Chuyển quyền chủ phòng khi chủ phòng thoát.
- Ghép người lạ, phòng 3 đến 4 người. Cần máy chủ và cách chống gian lận.
- Trò chuyện nhanh bằng biểu tượng.
- Bảng xếp hạng co-op.

## Ghi chú

- Không thuê máy chủ game. Chỉ dùng Supabase để tìm nhau và Open Relay để chuyển tiếp khi không nối thẳng được.
- Nối thẳng thì hai máy biết địa chỉ IP của nhau. Hợp để chơi với bạn bè, phải xem lại nếu sau này ghép người lạ.
- Máy chủ phòng quyết định mọi thứ nên chủ phòng gian lận được. Chấp nhận được khi chơi với bạn và chưa có bảng xếp hạng.
- Các phase làm trước không phải viết sẵn cho hai người. Chỉ cần tránh thêm chỗ mới giả định một người chơi khi có cách khác rẻ ngang.
- Các số ở phần gợi ý là ví dụ, chốt lại sau khi chơi thử.

## Đổi cách đồng bộ (2027-01-02)

Người dùng chọn cách B: hai máy cùng tính một trận theo nhịp cố định, chỉ gửi nút bấm, thay cho cách chủ phòng tính trận rồi gửi sang. Bản 0.243.0 đã có quái thường, đòn chém, đỡ và lướt. Còn lại: đòn riêng và đạn của quái, boss, chiêu và kỹ năng, thẻ lên cấp, cứu bạn, phần thưởng, thử trên hai máy thật.

## Đã làm tới 0.247.1

- Theo cách B: hai máy cùng tính một trận, chỉ gửi nút bấm.
- Gục: đứng trong vòng của đồng đội 3 giây để cứu, dậy với 30% máu, bất tử 2 giây.
- Quái và boss thêm 60% máu. Không tính kỷ lục. Mỗi người nhận Linh Thạch, trang bị, nguyên liệu, sao và mốc của mình; sao và mở ải chỉ ghi khi người đó đã mở được ải.
- Một người tạm dừng thì người kia chờ. Bạn chơi rời thì người còn lại chơi tiếp một mình.

## Thêm ở 0.248.0

- Vật phẩm rơi nằm chung, ai chạm trước thì được. Rương: một người mở thì cả hai có thưởng, trận dừng như lúc chọn thẻ.
- Sự kiện chung, thưởng cả hai. Tế đàn chỉ đổi chỉ số người đứng trong vòng.
- Mỗi người tự chọn Cơ Duyên, quái mạnh theo trung bình điểm. Thẻ đếm số quái bị hạ thì tính quái cả đội hạ.
- Thiên Phạt chỉ nhắm người đã lấy Thẻ Nghịch Thiên.
- Tiến hóa chiêu theo ô lưu từng người, gửi trong gói `hello`.

## Chưa có trong trận chung

- Cực Cảnh, thể tu, linh dược dùng trong trận, Ngũ Hành Đại Trận, viên châu của Tư Đồ Nam.
- Đồ trên sân không vỡ và không nổ.
- Cảnh boss xuất hiện bị bỏ qua.
- Bảng tổng kết chưa tách sát thương từng người.
