# Phase 16: Co-op 2 người

**Mục tiêu:** chọn bí cảnh, tạo phòng, gửi mã cho bạn, rồi hai người vào đánh chung một map.

**Cần có trước:** Phase 8 (chọn map), Phase 12 (Chương 1 đã chơi trọn). Không phụ thuộc Phase 13, 14 và 15. **Cỡ:** rất lớn, nên chia thành nhiều đợt.

Ý tưởng của người dùng ngày 2026-12-25. Người dùng đã đồng ý hướng làm và luật chơi ở phần "Đã chốt".

## Hiện trạng

Đọc code ngày 2026-12-25, bản 0.38.0. Tới lúc làm phải đọc lại.

- Khoảng 25 file trong `src/engine/` biết tới `player`, và engine chỉ có đúng một `player`. Quái đuổi theo, đòn của quái, đạn, kỹ năng, vật phẩm và camera đều dùng nhân vật đó.
- `RunFlow.isFrozen` dừng cả sân khi chọn thẻ, mở rương hoặc tạm dừng. Mất focus cửa sổ cũng tự tạm dừng.
- Khựng hình khi đánh trúng làm chậm cả sân, không riêng ai.
- Vòng lặp chạy bằng `requestAnimationFrame`, nên trình duyệt ngừng gọi khi tab bị ẩn. Chủ phòng ẩn tab thì sân của cả hai người đứng lại.
- Game chạy hoàn toàn trên trình duyệt, chưa có phần mạng nào.
- Điểm thuận lợi: `CharacterController` nhận mọi `CharacterIntent`, nên người chơi thứ hai có thể điều khiển nhân vật bằng dữ liệu gửi qua mạng.

## Đã chốt

Người dùng đồng ý ngày 2026-12-25.

**Cách nối mạng**

- Một người làm chủ phòng. Máy chủ phòng tính quái và sát thương.
- Người kia vào bằng mã phòng. Hai máy nối thẳng bằng WebRTC, chưa thuê máy chủ game.
- Một số mạng chặn nối thẳng thì cần thêm dịch vụ trung chuyển.
- Chủ phòng thoát thì ván kết thúc.

**Luật chơi**

- Lên cấp không dừng game, mỗi người chọn thẻ với đếm ngược.
- XP dùng chung, đồ rơi riêng.
- Gục thì đồng đội đứng cạnh để cứu.
- Số quái và máu boss tăng theo 2 người.

**Thứ tự:** bắt đầu bằng bản thử hai người chạy và đánh chung một sân. Bản thử đạt thì mới làm tiếp.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Code đang giả định chỉ có một nhân vật | Sửa nhiều file, dễ hỏng chế độ một người | Làm riêng mục 1, so vết bằng `npm run trace` trước khi đụng tới mạng |
| Đồng bộ cả bầy quái, đạn và chiêu qua mạng | Giật, quái nhảy vị trí, tốn băng thông | Gửi những gì và bao nhiêu lần mỗi giây, đo ở bản thử |
| Độ trễ của người vào phòng | Né và đỡ đòn không ăn dù bấm đúng lúc | Máy nào quyết định người khách có trúng đòn không |
| Không còn dừng game khi chọn thẻ | Chết trong lúc đọc thẻ | Đếm ngược bao lâu, có che chở trong lúc chọn không |
| Một số mạng chặn nối thẳng | Có người không vào được phòng | Có trả tiền cho dịch vụ trung chuyển không |
| Chủ phòng ẩn tab hoặc máy yếu | Cả hai người cùng bị đứng hoặc giật | Báo cho người kia biết, hay kết thúc ván sau một lúc |
| Hai máy chạy hai phiên bản khác nhau | Lỗi khó hiểu giữa ván | Khác version thì không cho vào phòng, và nói rõ lý do |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Cho engine chứa được hai nhân vật
- [ ] Lưu mốc bằng `npm run trace -- --save` trước khi sửa.
- [ ] Đổi từ một `player` sang danh sách nhân vật. Quái chọn người để đuổi, đòn và đạn của quái trúng được cả hai.
- [ ] Mỗi người có kỹ năng, chỉ số, linh lực và hồi chiêu riêng. Sát thương ghi công theo từng người.
- [ ] Chế độ một người phải cho vết trùng khớp với mốc.

### 2. Bản thử: hai người chạy và đánh chung một sân
- [ ] Nối hai máy bằng mã phòng, ở một trang thử riêng, chưa cần giao diện đẹp.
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
- [ ] Chọn thẻ không dừng game, có đếm ngược. Hết giờ thì tự chọn.
- [ ] XP dùng chung, hai người lên cấp cùng lúc và mỗi người bốc thẻ riêng.
- [ ] Đồ rơi riêng: mỗi người chỉ thấy và nhặt đồ của mình.
- [ ] Gục và cứu: đồng đội đứng cạnh một lúc thì người gục dậy lại. Cả hai cùng gục là thua.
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
- [ ] Số quái và máu boss theo số người nằm trong `difficulty.ts`, áp dụng bởi `DifficultySystem`.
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
| Đếm ngược chọn thẻ bao lâu, hết giờ thì sao | 10 giây, hết giờ thì lấy thẻ đầu tiên. Người đang chọn không nhận sát thương nhưng cũng không đánh được |
| Cứu đồng đội mất bao lâu, dậy lại với bao nhiêu máu | Đứng cạnh 3 giây, dậy với 30% máu, chỉnh lại sau khi chơi thử |
| Hai người có phải ở gần nhau không | Không ép, vì mỗi máy có camera riêng |
| Thẻ Nghịch Thiên làm Thiên Phạt nặng thêm cho ai | Chỉ người đã lấy thẻ |
| Tiến độ và phần thưởng tính cho ai | Cả hai nhận phần thưởng. Mở map mới chỉ tính cho người đã mở được map đó |
| Kỷ lục co-op | Tách riêng khỏi kỷ lục một người |
| Trao đổi mã phòng và trung chuyển dùng dịch vụ nào | So giá và giới hạn miễn phí ngay trước khi làm, vì các dịch vụ này hay đổi |

## Backlog của phase

- Vào lại ván sau khi rớt mạng.
- Chuyển quyền chủ phòng khi chủ phòng thoát.
- Ghép người lạ, phòng 3 đến 4 người. Cần máy chủ và cách chống gian lận.
- Trò chuyện nhanh bằng biểu tượng.
- Bảng xếp hạng.

## Ghi chú

- Nối thẳng vẫn cần một dịch vụ nhỏ để hai máy tìm thấy nhau bằng mã phòng. "Chưa thuê máy chủ game" không có nghĩa là không cần dịch vụ nào.
- Nối thẳng thì hai máy biết địa chỉ IP của nhau. Hợp để chơi với bạn bè, phải xem lại nếu sau này ghép người lạ.
- Máy chủ phòng quyết định mọi thứ nên chủ phòng gian lận được. Chấp nhận được khi chơi với bạn và chưa có bảng xếp hạng.
- Các phase làm trước không phải viết sẵn cho hai người. Chỉ cần tránh thêm chỗ mới giả định một người chơi khi có cách khác rẻ ngang.
- Các số ở phần gợi ý là ví dụ, chốt lại sau khi chơi thử.
