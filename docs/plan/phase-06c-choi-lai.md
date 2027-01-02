# Phase 6C: Chơi lại nhiều lần

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong sự kiện, nhiệm vụ nhỏ, dị tượng (gồm Mưa Sét, Linh Triều), thử thách và ba bậc độ khó. Liên hoàn sát, bảo vệ dân làng và thử thách hằng ngày đã bỏ; vô tận chuyển sang [Phase 17](phase-17-ai-vo-tan.md). Còn đo cân bằng.

**Mục tiêu:** cùng một ải mà mỗi trận diễn ra một khác, và người chơi luôn có lý do để vào thêm trận nữa.

**Cần có trước:** Cơ Duyên ở [Phase 6B](phase-06b-kho-ky-nang.md), mục 5. **Cỡ:** lớn, chia nhiều đợt.

**Không làm ở đây:** bảng xếp hạng giữa nhiều người chơi, vì cần máy chủ và đăng nhập.

Người dùng yêu cầu ghi cả sáu mục vào kế hoạch ngày 2026-12-26. Cùng ngày, người dùng yêu cầu ghi thêm sự kiện, nhiệm vụ nhỏ và cơ chế chiến đấu. Cách làm và mọi con số trong file là đề xuất, chưa duyệt.

## Thứ tự làm

| Đợt | Nội dung | Vì sao xếp ở đây |
| --- | --- | --- |
| 1 | Khung sự kiện, Linh thú ôm bảo vật, Rương phong ấn | Khung dùng lại được cho nhiệm vụ nhỏ và các ải sau |
| 2 | Tế đàn, Thiên lôi giáng, nhiệm vụ nhỏ, Liên hoàn sát | Thêm nội dung vào khung đã có |
| 3 | Dị tượng mỗi trận | Đổi luật cả trận, dùng chung thiên lôi với đợt 2 |
| 4 | Thử thách và thành tựu | Giữ người chơi lâu dài, dùng lại hệ mở khoá đã có |
| 5 | Ba bậc độ khó của ải (đợt 1 đã làm ở 0.150.0) | Thay cho Thiên Kiếp 5 bậc, không cần chờ dị tượng |
| 6 | Thử thách hằng ngày | Ghép lại từ dị tượng và bộ chiêu cố định |
| 7 | Vô tận | Cần đường độ khó riêng sau khi hết giờ của ải |

Cả phase đứng sau Cơ Duyên trong thứ tự chung ở [README.md](README.md). Đợt 6 và 7 chưa xếp lịch.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Dị tượng, Cơ Duyên, Thẻ Nghịch Thiên và Thiên Kiếp cùng chỉnh độ khó | Cộng dồn thành trận không chơi nổi, hoặc quá dễ | Mọi phần đi qua `DifficultySystem`, có một trần chung |
| Trăng máu thưởng gấp đôi | Lên cấp quá nhanh, lệch cả trận | Thưởng gấp đôi là XP, rương hay thứ khác |
| Sương mù che tầm nhìn | Che cả cảnh báo đòn, chết mà không hiểu vì sao | Cảnh báo đòn và mũi tên chỉ quái luôn nhìn rõ |
| Linh thú ôm bảo vật chạy thoát | Trái với luật hiện tại là không ván nào mất rương | Luật đó chỉ áp dụng cho tinh anh theo lịch của ải |
| Sự kiện dồn vào lúc có tinh anh, bảng chọn thẻ hoặc boss | Rối mắt, người chơi bỏ lỡ hoặc chết oan | Khung sự kiện giữ một lịch chung, mỗi lúc chỉ một sự kiện hoặc nhiệm vụ |
| Né hoàn hảo làm quái chậm quá dễ hoặc quá thường | Lướt liên tục thành cách chơi duy nhất | Cửa sổ thời gian ngắn, có nghỉ giữa hai lần |
| Liên hoàn sát vừa tăng tốc vừa thêm ngọc | Lên cấp nhanh hơn đường XP của ải, người mạnh càng mạnh | Trần tốc độ, trần ngọc thêm, và đo lại nhịp lên cấp |
| Bảo vệ dân làng cần một nhân vật có máu mà quái chịu đánh | Hiện quái chỉ nhắm người chơi | Làm sau hai nhiệm vụ kia, và xét cùng [Phase 10](phase-10-thon-npc-hoi-thoai.md) |
| Thử thách hằng ngày cần mọi người gặp cùng một trận | Code đang gọi `Math.random` ở nhiều nơi, nên mỗi máy ra một kiểu | Chỉ giống nhau bộ chiêu và dị tượng, hay giống cả lượt bốc thẻ và quái |
| Vô tận chạm trần 290 quái và cấp tối đa của ải | Độ khó đứng yên, trận không bao giờ kết thúc | Sau giờ của ải thì tăng máu và sát thương thay cho số quái |

- [x] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

Quyết định cho đợt 1, người dùng đồng ý ngày 2026-12-29:

- Mỗi trận có đúng hai sự kiện (Linh thú và Rương phong ấn), mỗi cái một lần, mỗi lúc một cái, tránh lúc ra tinh anh, Cơ Duyên và boss. Luyện tập và Tâm ma không có.
- Né hoàn hảo bản đầu chỉ tính đòn lao và đạn chạm vào đúng lúc đang lướt, không tính va chạm thường và đòn vùng. Nghỉ 4 giây giữa hai lần.
- Linh thú thưởng một rương thẻ. Rương phong ấn thưởng Linh Thạch, 50 mỗi phút của ải.
- Chưa đo cân bằng, chờ người dùng xác nhận.

Chỉnh sau khi chơi thử, người dùng đồng ý ngày 2026-12-29 (0.140.1):

- Linh thú tồn tại 40 giây. Rương phong ấn tồn tại 90 giây, vòng bán kính 4,8, chỉ ra từ 50% thời gian ải và đủ sớm để hết hạn trước boss. Linh thú luôn ra trước rương.
- Né hoàn hảo tính cả đòn quét qua chỗ vừa đứng trong 0,3 giây sau khi bấm lướt.
- Né hoàn hảo bị bỏ hẳn ngày 2026-12-29 (0.142.0). Hai dòng về né hoàn hảo ở trên chỉ còn là lịch sử.

Quyết định cho đợt 2, người dùng đồng ý ngày 2026-12-29 (0.143.0):

- Tế đàn: đứng trong vòng 3 giây (bị hất ra dưới 1 giây vẫn giữ), đổi 25% máu tối đa lấy 20% sát thương tới hết trận.
- Nhiệm vụ: hạ 20 quái trong 40 giây (từ nửa trận là 35, chỉnh ở 0.143.3), không trúng đòn trong 20 giây. Thưởng 30 Linh Thạch mỗi phút của ải.
- Mỗi trận bốc 2 trong 3 sự kiện và 1 trong 2 nhiệm vụ, mỗi lúc một cái. Mỗi suất chỉ có 35% khả năng xảy ra (30% từ 0.143.2, nâng ở 0.229.4).
- Để lại: Liên hoàn sát (cần đo cân bằng), Bảo vệ dân làng (quái chưa đánh được ai ngoài người chơi), Phản đòn (đỡ hoàn hảo đã làm choáng).

Quyết định cho đợt 3, người dùng đồng ý ngày 2026-12-30 (0.161.0):

- Hai dị tượng: Trăng máu (quái di chuyển nhanh hơn 10%, đau hơn 20%, máu và XP giữ nguyên, Linh Thạch ×1,5) và Sương mù (chỉ rõ một vòng quanh nhân vật, cảnh báo đòn, đạn, mũi tên vẫn thấy, Linh Thạch ×1,25). Mưa sét để lại (làm ở 0.230.0, cùng Linh Triều).
- Chỉnh sau khi chơi thử (0.161.1 tới 0.161.3): bảng báo thu một hàng, sương đục 75%, trong sương mù sát thương hệ Hỏa của người chơi giảm 20% (gồm thiêu đốt).
- Sau review (0.161.4): hệ Thủy trong sương mù tăng 20%; câu luật Trăng máu ghi "di chuyển nhanh hơn" (đường bay của rồng và cú lao không đổi).
- Bấm Chơi lại (tạm dừng hay tổng kết) giữ kết quả bốc của trận trước; về thôn hoặc menu rồi vào lại mới bốc mới (0.161.5).
- Khoảng 35% số trận (mỗi loại chừng 17,5%), bốc lúc vào trận, không hiện ở Chọn Ải. Có ở mọi ải và mọi bậc, kể cả ải chưa thắng (người dùng chốt ngày 2027-01-02, 0.229.4); không có ở Luyện tập, Phòng thử và Tâm ma. Trận đi từ thôn và cốt truyện vẫn có.
- Chưa đo cân bằng, chờ người dùng xác nhận.

Quyết định cho đợt 4, người dùng đồng ý ngày 2026-12-29 (0.156.0):

- Mười thử thách ở `src/data/challenges.ts`. Ba cái trong trận (không lướt; trúng không quá 10 đòn; chỉ học tối đa 2 kỹ năng thường; trước 0.176.0 là chỉ mang 2) chỉ tính từ ải Hậu sơn.
- Bạch Bào mở khi Trúc Cơ, Hắc Bào mở khi thắng Cổ Đàm bậc Hiểm, Bát Hoang Lục Hợp mở khi thắng Cửu U Yêu Vương (Hậu sơn) bậc Hiểm.
- Thử thách còn lại thưởng Linh Thạch một lần: 1500 tới 5000 (chưa đo cân bằng).
- Trận dùng Thiên Nghịch Châu, Debug, Trainer, Luyện tập và Phòng thử không tính. Cái suy được từ bản lưu cũ thì công nhận ngay khi mở ô. Riêng Rừng gần thôn chấm sao theo máu nên bản lưu cũ không suy được bậc đã thắng ở ải đó.
- Trận dùng châu ở bậc Khó, Hiểm chỉ được một sao, kể cả Rừng gần thôn.
- Sửa sau review, người dùng đồng ý ngày 2026-12-30 (0.157.5): Rừng gần thôn bậc Thường dùng châu được tối đa hai sao; thưởng trao lúc mở ô được báo bằng bảng "Đã nhận" ở thôn; đột phá lại không báo thử thách.

## Checklist theo thứ tự

### 1. Khung sự kiện và hai sự kiện đầu
- [x] Khung sự kiện khai báo bằng dữ liệu trong `src/data/`: lúc ra, điều kiện, thời hạn, phần thưởng. Mỗi kiểu có một bộ xử lý, và nhiệm vụ nhỏ dùng chung khung này.
- [x] Mỗi trận bốc ngẫu nhiên 2 đến 3 sự kiện. Lịch tránh lúc ra tinh anh, chọn Cơ Duyên và boss. Người chơi bỏ qua được mà không bị phạt.
- [x] Báo tên và luật lúc sự kiện bắt đầu, có mũi tên chỉ hướng và thời gian còn lại.
- [x] **Linh thú ôm bảo vật:** xuất hiện rồi bỏ chạy, hạ kịp thì được thưởng.
- [x] **Rương phong ấn:** đứng giữ trong vòng đủ 15 giây thì rương mở. Ra khỏi vòng thì ngừng đếm.
- ~~**Né hoàn hảo**~~: đã làm ở 0.140.0 rồi bỏ hẳn ở 0.142.0 theo yêu cầu người dùng.
- [ ] Đo bằng máy chơi thử, so với trận không có sự kiện.

### 2. Thêm sự kiện, nhiệm vụ nhỏ và Liên hoàn sát
- [x] **Tế đàn:** đổi máu lấy sức mạnh, ghi rõ được và mất trước khi chọn.
- ~~**Thiên lôi giáng**~~: đã làm thử rồi bỏ hẳn trước khi phát hành (0.143.1), vì người dùng thấy quá rối.
- [x] Nhiệm vụ nhỏ, không bắt buộc, thưởng Linh Thạch (tiền):
  - [x] Hạ 30 quái trong 40 giây.
  - [x] Không trúng đòn trong 20 giây.
  - ~~Bảo vệ một dân làng.~~ (bỏ ngày 2027-01-02)
- ~~**Liên hoàn sát:** giết liên tiếp thì chạy nhanh hơn và ngọc rơi nhiều hơn, ngắt nhịp thì mất.~~ (bỏ ngày 2027-01-02)
- [x] **Phản đòn:** đỡ đúng lúc thì làm choáng quái. Game đã có phần này (đỡ hoàn hảo làm choáng 1,5 giây), nên chỉ xem lại hình và tiếng cho rõ hơn.

### 3. Dị tượng mỗi trận
- [x] Mỗi trận bốc ngẫu nhiên một luật, hoặc không có. Khai báo trong `src/data/`, mỗi kiểu luật có một bộ xử lý.
- [x] Hai dị tượng đầu: **trăng máu** (quái hung hơn, Linh Thạch ×1,5) và **sương mù** (tầm nhìn hẹp).
- [x] **Mưa sét** và **Linh Triều** (0.230.0, người dùng đồng ý ngày 2027-01-02).
- [x] Báo tên và luật lúc vào trận, có biểu tượng trên HUD để xem lại.
- [ ] Đo từng dị tượng bằng máy chơi thử, so với trận thường.

### 4. Thử thách và thành tựu
- [x] Khai báo điều kiện trong dữ liệu, ví dụ "thắng mà không lướt".
- [x] Thưởng chiêu hoặc skin qua `MILESTONES` trong `unlocks.ts`, không làm hệ thống mở khoá thứ hai.
- [x] Bảng xem thử thách, tiến độ và phần thưởng. Bảng tổng kết báo khi vừa đạt.
- [x] Ván có dùng lệnh Debug không được tính.

### 5. Ba bậc độ khó của ải

Người dùng duyệt ngày 2026-12-29, thay cho "Độ khó Thiên Kiếp" 5 bậc. Số liệu ở `src/data/tiers.ts`.

- [x] Thường, Khó (máu và sát thương ×1,5, tốc độ chạy +5%, Linh Thạch ×1,25, +1 tinh anh), Hiểm (×2, tốc độ chạy +10%, ×1,5, +2 tinh anh). XP và nhịp lên cấp không đổi.
- [x] Thắng Thường mở Khó của ải đó, thắng Khó mở Hiểm. Cốt truyện chỉ cần Thường. Không áp dụng cho Luyện tập và Tâm ma.
- [x] Chọn bậc trên bảng Chọn Ải. Sao tính riêng từng bậc; kỷ lục và thưởng thắng lần đầu chỉ ở Thường.
- [x] Bậc Thường giữ đúng độ khó hiện tại.
- [ ] Đo từng bậc bằng máy chơi thử (chỉ khi người dùng đồng ý).

### 6. Thử thách hằng ngày
- ~~Mỗi ngày một ải, một bộ chiêu và một dị tượng, suy từ ngày nên không cần máy chủ.~~ (bỏ ngày 2027-01-02)
- ~~Kỷ lục trong ngày lưu trên máy. Không có thưởng độc quyền hay chuỗi điểm danh, theo luật "không ép đăng nhập hằng ngày" trong [backlog](backlog.md).~~ (bỏ ngày 2027-01-02)

### 7. Vô tận

Từ ngày 2027-01-02 mục này chuyển sang [Phase 17](phase-17-ai-vo-tan.md), theo kiểu ải đánh số và lưu mốc mỗi 5 ải. Ba dòng dưới chỉ còn để tra.
- ~~Hết giờ của ải thì quái vẫn ra và khó dần không giới hạn, boss quay lại theo chu kỳ.~~ (chuyển sang Phase 17)
- ~~Kỷ lục theo thời gian trụ được. Bảng tổng kết hiện các thẻ Cơ Duyên đã gom.~~ (chuyển sang Phase 17)
- ~~Kiểm tra độ mượt khi sân đầy quái trong thời gian dài.~~ (chuyển sang Phase 17)

## Tiêu chí xong

- Hai trận liền nhau trên cùng một ải khác nhau thấy rõ trong phút đầu.
- Người chơi hiểu luật của dị tượng và sự kiện mà không phải mở trang hướng dẫn.
- Không dị tượng, sự kiện hay bậc nào che cảnh báo đòn.
- Bản lưu cũ mở được và giữ nguyên kỷ lục.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Sức mạnh từ Tế đàn kéo dài bao lâu | Tới hết trận |
| Đợt 1 của phase này làm trước hay sau Cơ Duyên | Sau Cơ Duyên, vì lịch sự kiện phải tránh ba lần chọn thẻ |
| Thẻ Cơ Duyên có ăn theo Né hoàn hảo không | Chưa, để đo riêng từng phần trước |
| Dị tượng ra ở mọi trận hay chỉ một phần | Khoảng 35% số trận, để trận thường vẫn là mốc so sánh. Có cả ở trận đầu tiên của ải và bậc Hiểm (đổi ngày 2027-01-02) |
| Trận đi từ cốt truyện có dị tượng không | Có (chốt ngày 2026-12-30) |
| Ải có mấy bậc độ khó | 3 bậc: Thường, Khó, Hiểm (đã chốt ngày 2026-12-29) |
| Vô tận mở khi nào | Sau khi thắng ải đó lần đầu |

## Backlog của phase

- Bảng xếp hạng giữa nhiều người chơi. Cần máy chủ, đăng nhập và chống gian lận.

## Ghi chú

- Cảnh độ kiếp của [Phase 9A](phase-09a-tien-tu-luyen.md) và mưa sét cùng dùng `SkyStrikes`.
- Rương bị canh giữ và tinh anh mang kho báu của bản đề xuất trước được thay bằng Rương phong ấn và Linh thú ôm bảo vật.
- Mục "Kỳ ngộ giữa ván" và phần thành tựu trong [backlog](backlog.md) đã chuyển vào đây.
