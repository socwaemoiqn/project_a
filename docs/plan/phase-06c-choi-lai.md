# Phase 6C: Chơi lại nhiều lần

**Mục tiêu:** cùng một ải mà mỗi trận diễn ra một khác, và người chơi luôn có lý do để vào thêm trận nữa.

**Cần có trước:** Cơ Duyên ở [Phase 6B](phase-06b-kho-ky-nang.md), mục 5. **Cỡ:** lớn, chia nhiều đợt.

**Không làm ở đây:** bảng xếp hạng giữa nhiều người chơi, vì cần máy chủ và đăng nhập.

Người dùng yêu cầu ghi cả sáu mục vào kế hoạch ngày 2026-12-26. Cách làm và mọi ví dụ trong file là đề xuất, chưa duyệt.

## Thứ tự làm

| Đợt | Nội dung | Vì sao xếp ở đây |
| --- | --- | --- |
| 1 | Dị tượng mỗi trận | Ít công, thấy khác ngay trong từng trận |
| 2 | Sự kiện giữa trận | Tạo lý do để mạo hiểm |
| 3 | Thử thách và thành tựu | Giữ người chơi lâu dài, dùng lại hệ mở khoá đã có |
| 4 | Độ khó Thiên Kiếp | Cần dị tượng làm luật khó, và cần độ khó gốc đã ổn |
| 5 | Thử thách hằng ngày | Ghép lại từ dị tượng và bộ chiêu cố định |
| 6 | Vô tận | Cần đường độ khó riêng sau khi hết giờ của ải |

Đợt 1 và 2 làm ngay sau Cơ Duyên. Đợt 5 và 6 chưa xếp lịch.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Dị tượng, Cơ Duyên, Thẻ Nghịch Thiên và Thiên Kiếp cùng chỉnh độ khó | Cộng dồn thành trận không chơi nổi, hoặc quá dễ | Mọi phần đi qua `DifficultySystem`, có một trần chung |
| Trăng máu thưởng gấp đôi | Lên cấp quá nhanh, lệch cả trận | Thưởng gấp đôi là XP, rương hay thứ khác |
| Sương mù che tầm nhìn | Che cả cảnh báo đòn, chết mà không hiểu vì sao | Cảnh báo đòn và mũi tên chỉ quái luôn nhìn rõ |
| Tinh anh mang kho báu chạy thoát | Trái với luật hiện tại là không ván nào mất rương | Luật đó chỉ áp dụng cho tinh anh theo lịch của ải |
| Thử thách hằng ngày cần mọi người gặp cùng một trận | Code đang gọi `Math.random` ở nhiều nơi, nên mỗi máy ra một kiểu | Chỉ giống nhau bộ chiêu và dị tượng, hay giống cả lượt bốc thẻ và quái |
| Vô tận chạm trần 290 quái và cấp tối đa của ải | Độ khó đứng yên, trận không bao giờ kết thúc | Sau giờ của ải thì tăng máu và sát thương thay cho số quái |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Dị tượng mỗi trận
- [ ] Mỗi trận bốc ngẫu nhiên một luật, hoặc không có. Khai báo trong `src/data/`, mỗi kiểu luật có một bộ xử lý.
- [ ] Ba dị tượng đầu: **trăng máu** (quái hung hơn, thưởng gấp đôi), **sương mù** (tầm nhìn hẹp), **mưa sét** (thiên lôi đánh xuống sân, dùng lại `SkyStrikes`).
- [ ] Báo tên và luật lúc vào trận, có biểu tượng trên HUD để xem lại.
- [ ] Đo từng dị tượng bằng máy chơi thử, so với trận thường.

### 2. Sự kiện giữa trận
- [ ] Lịch sự kiện không trùng lúc ra tinh anh, chọn Cơ Duyên và boss. Người chơi bỏ qua được.
- [ ] **Rương bị canh giữ:** hạ đám canh thì mở được rương.
- [ ] **Tinh anh mang kho báu bỏ chạy:** hạ trước khi nó thoát thì được rương.
- [ ] **Tế đàn:** đổi máu lấy sức mạnh tới hết trận, ghi rõ được và mất trước khi chọn.
- [ ] Mũi tên chỉ hướng tới sự kiện đang diễn ra.

### 3. Thử thách và thành tựu
- [ ] Khai báo điều kiện trong dữ liệu, ví dụ "thắng mà không lướt".
- [ ] Thưởng chiêu hoặc skin qua `MILESTONES` trong `unlocks.ts`, không làm hệ thống mở khoá thứ hai. Phần skin cần cách mở nhân vật và skin của [Phase 9A](phase-09a-tien-tu-luyen.md).
- [ ] Bảng xem thử thách, tiến độ và phần thưởng. Bảng tổng kết báo khi vừa đạt.
- [ ] Ván có dùng lệnh Debug không được tính.

### 4. Độ khó Thiên Kiếp
- [ ] Thắng ải thì mở bậc kế tiếp của ải đó. Mỗi bậc thêm một luật khó, và thưởng tốt hơn.
- [ ] Chọn bậc trên bảng Chọn Ải. Bậc đã mở lưu trong ô lưu, kỷ lục tách theo bậc.
- [ ] Bậc gốc giữ đúng độ khó hiện tại.
- [ ] Đo từng bậc bằng máy chơi thử.

### 5. Thử thách hằng ngày
- [ ] Mỗi ngày một ải, một bộ chiêu và một dị tượng, suy từ ngày nên không cần máy chủ.
- [ ] Kỷ lục trong ngày lưu trên máy. Không có thưởng độc quyền hay chuỗi điểm danh, theo luật "không ép đăng nhập hằng ngày" trong [backlog](backlog.md).

### 6. Vô tận
- [ ] Hết giờ của ải thì quái vẫn ra và khó dần không giới hạn, boss quay lại theo chu kỳ.
- [ ] Kỷ lục theo thời gian trụ được. Bảng tổng kết hiện các thẻ Cơ Duyên đã gom.
- [ ] Kiểm tra độ mượt khi sân đầy quái trong thời gian dài.

## Tiêu chí xong

- Hai trận liền nhau trên cùng một ải khác nhau thấy rõ trong phút đầu.
- Người chơi hiểu luật của dị tượng và sự kiện mà không phải mở trang hướng dẫn.
- Không dị tượng, sự kiện hay bậc nào che cảnh báo đòn.
- Bản lưu cũ mở được và giữ nguyên kỷ lục.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Dị tượng ra ở mọi trận hay chỉ một phần | Khoảng một nửa số trận, để trận thường vẫn là mốc so sánh. Trận đầu tiên của mỗi ải thì không có |
| Trận đi từ cốt truyện có dị tượng không | Không |
| Thiên Kiếp có mấy bậc | 5 bậc cho mỗi ải |
| Tên "Thiên Kiếp" gần giống "Thiên Phạt" và "độ kiếp" | Giữ nếu người chơi không nhầm, nếu không thì đổi tên bậc khó |
| Vô tận mở khi nào | Sau khi thắng ải đó lần đầu |

## Backlog của phase

- Bảng xếp hạng giữa nhiều người chơi. Cần máy chủ, đăng nhập và chống gian lận.

## Ghi chú

- Trận độ kiếp của [Phase 12](phase-12-chuong-1.md) và mưa sét cùng dùng `SkyStrikes`.
- Mục "Kỳ ngộ giữa ván" và phần thành tựu trong [backlog](backlog.md) đã chuyển vào đây.
