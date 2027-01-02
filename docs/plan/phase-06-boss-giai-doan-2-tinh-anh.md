# Phase 6: Boss giai đoạn 2, tinh anh và Thẻ Nghịch Thiên

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong.

**Mục tiêu:** trận boss có cao trào, và Màn 1 (8 phút từ bản 0.50.0) có các mốc đáng chờ thay vì chỉ là đợt quái đông dần.

**Cần có trước:** Phase 5B, vì đòn nhiều vùng cảnh báo, Thẻ Nghịch Thiên và rương đều dùng phần nền ở đó. **Cỡ:** lớn.

## Hiện trạng

- Đợt 1 xong ở bản 0.32.0: boss giai đoạn 2 và Phản đạn. Đợt 2 xong ở bản 0.33.0: tinh anh và rương. Đợt 3 xong ở bản 0.35.0: Thẻ Nghịch Thiên. Cả phase đã xong.
- Hạng `elite` đang dùng cho Thạch Ma, là quái thường ra theo đợt. Tinh anh giữa màn cần tên khác trong code, ví dụ `champion`, để không lẫn.
- `ItemSystem` không rơi thêm khi sân đã có 8 vật phẩm. Rương không được mất vì giới hạn này.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Năm hệ thống mới trong một phase | Phase kéo dài, khó biết phần nào gây lỗi hoặc lệch cân bằng | Thứ tự làm, có tách thành hai đợt không |
| Đòn nhiều vòng, thiên lôi và đạn của boss có thể xuất hiện cùng lúc | Có lúc không còn chỗ để né | Đòn nào không được chồng lên nhau |
| Thẻ Nghịch Thiên có thể quá mạnh hoặc thành bẫy | Người chơi luôn lấy, hoặc không bao giờ lấy | Mức được và mất của từng thẻ |
| Hình boss bằng công cụ bên thứ ba | Giới hạn miễn phí, phong cách không khớp | Khi nào thì dừng và giữ hình cũ |
| Rương cho thêm nâng cấp ngoài thẻ lên cấp (rà lại ở 0.27.2): 3 tinh anh ở Màn 1 cho thêm 3 đến 9 cấp | Kỹ năng đầy cấp sớm, nửa sau màn quá dễ và thẻ lên cấp mất giá | Bù bằng quái mạnh hơn hay lên cấp chậm hơn |
| Phản đạn ngắt được đòn của boss, trong khi đỡ hoàn hảo đã choáng 1,5 giây | Đỡ giỏi thì boss gần như không ra được đòn | Đạn phản chỉ gây sát thương, hay có cả ngắt đòn |
| Kỹ năng mạnh đánh một phát qua mốc 50% máu | Boss chết trước khi kịp đổi giai đoạn | Có chặn sát thương tại mốc 50% không |
| Mở rương trùng lúc lên cấp hoặc lúc thắng, thua | Hai bảng chồng nhau, hoặc mất thưởng | Thứ tự hiện bảng |

Người dùng đồng ý ngày 2026-12-24: chia ba đợt, mỗi đợt một bản và cân bằng riêng. Đợt 1: boss giai đoạn 2 và Phản đạn. Đợt 2: tinh anh và rương. Đợt 3: Thẻ Nghịch Thiên. Hình boss làm riêng, vì cần khoá API của người dùng.

Cách xử lý rủi ro đã đồng ý:

- Máu boss dừng ở mốc 50% tới khi gầm xong.
- Đạn phản chỉ gây sát thương, không ngắt đòn của boss.
- Huyết Trận, đạn toả tròn và sét không ra cùng lúc.
- Rương làm nửa sau màn dễ đi thì tăng sức quái để bù, và đo bằng máy chơi thử.
- Đo riêng ván lấy hết và ván không lấy Thẻ Nghịch Thiên.

- [x] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Boss giai đoạn 2
- [x] Thêm dữ liệu giai đoạn vào `EnemyDefinition` (mảng `phases`, từ bản 0.32.1 nhận nhiều giai đoạn và dùng chung cho mọi boss): ngưỡng máu, danh sách đòn mới, hệ số thời gian nghỉ và tốc độ.
- [x] Xuống dưới 50% máu: boss ngắt đòn đang ra, gầm lên, đẩy lùi người chơi và miễn sát thương khoảng 1 giây.
- [x] Đánh dấu mốc 50% trên thanh máu, đổi màu thanh khi nổi giận.
- [x] Rút ngắn thời gian nghỉ giữa các đòn. Giữ cảnh báo 1 giây lúc đầu, chỉ rút khi chơi thử thấy quá dễ.
- [x] Đòn thứ ba, Cửu U Huyết Trận (`barrage`): 5 vòng đỏ hiện lần lượt quanh người chơi rồi nổ.
- [x] Đỡ hoàn hảo vẫn ngắt được đòn như hiện tại, trừ lúc tung tuyệt kỹ.
- [x] Bản 0.38.0, theo yêu cầu của người dùng: nổi giận thì nhanh hơn 50%, và còn 25% máu thì tung Cửu U Diệt Thế trong 3 giây rồi kiệt sức 2 giây.
- [x] Bản 0.41.0, theo yêu cầu của người dùng: Cửu U Diệt Thế ra hai lần, ở 50% và 25% máu, mỗi lần 5 giây, lao tối đa hai lần mỗi lượt. Kiệt sức vẫn 2 giây.

### 2. Tinh anh
- [x] Thêm lịch tinh anh vào `STAGES`, tính theo phần thời gian của màn. Màn 1 ở 25%, 50% và 75%, Màn thử ở 50%, nên đổi thời lượng màn thì lịch tự dời theo.
- [x] Tinh anh là quái sẵn có được phóng to, có viền sáng, nhiều máu và thêm một đòn riêng.
- [x] Có thông báo ngắn khi xuất hiện, thanh máu nhỏ trên đầu và mũi tên riêng khi ở ngoài khung hình.
- [x] Chỉ số đi qua `DifficultySystem`, không viết cứng.

### 3. Rương thưởng
- [x] Tinh anh chết thì chắc chắn rơi một rương. Rương không bị giới hạn vật phẩm chặn và không biến mất.
- [x] Mở rương: nhận 1 đến 3 nâng cấp cho những gì đang có (từ 0.176.0 thêm mọi tu vi chưa tối đa), ưu tiên lên tối thượng nếu đã đủ điều kiện.
- [x] Rương nhiều tầng: rương đổi màu dần khi mở, thỉnh thoảng nhảy lên hẳn một bậc và cho nhiều nâng cấp hơn. Bậc và tỉ lệ khai báo trong `src/data/`, xem được tỉ lệ ngay trên bảng mở rương.
- [x] Kết quả chốt trước khi chạy hiệu ứng, nên bấm bỏ qua không làm đổi phần thưởng.
- [x] Bảng mở rương dừng game giống lúc lên cấp. Có âm thanh và hiệu ứng riêng.

### 4. Phản đạn
- [x] Đỡ hoàn hảo một viên đạn thì nó bay ngược về con đã bắn, đổi màu theo khiên của người chơi. Đỡ thường thì đạn biến mất như hiện tại.
- [x] Đạn phản gây sát thương qua `CombatSystem.hurt` và được tính là một nguồn riêng trong bảng tổng kết.
- [x] Đạn phản trúng boss chỉ gây sát thương, theo quyết định ở trên.

### 5. Thẻ Nghịch Thiên
- [x] Loại thẻ mới khi lên cấp: rất mạnh nhưng có giá. Ví dụ thêm 50% sát thương và mất 20% máu tối đa.
- [x] Bắt đầu với 5 thẻ, khai báo trong `src/data/upgrades.ts`. Mỗi lần lên cấp có tối đa một thẻ loại này, và luôn còn thẻ thường để chọn.
- [x] Mỗi thẻ đã lấy cộng một bậc Thiên Phạt. Bậc càng cao thì thiên lôi càng hay đánh xuống chỗ người chơi, luôn có cảnh báo trên sàn và né được.
- [x] Thẻ có khung và màu riêng, ghi rõ cả phần được và phần mất. HUD hiện bậc Thiên Phạt.
- [x] Đặt lại trong `reset` của hệ thống giữ chúng. Bảng tổng kết hiện số thẻ đã lấy.

### 6. Hình Yêu Vương bằng nb3
- [x] Không dùng nb3 vì cần khoá API. Người dùng tạo ảnh bằng ứng dụng Gemini theo `.prompt/create-boss-cuu-u-yeu-vuong.md`.
- [x] Tạo hai dáng: bình thường và nổi giận.
- [x] Đặt cạnh hình vẽ bằng code hiện tại để người dùng so và chọn. Đang dùng hình mới. Giữ hình cũ làm phương án dự phòng khi thiếu ảnh.

### 7. Cân bằng
- [x] Dạy máy chơi thử né vòng nổ.
- [x] Dạy máy chơi thử nhặt rương và đánh tinh anh.
- [x] Dạy máy chơi thử né thiên lôi.
- [x] Đo riêng hai cách chơi: không lấy và lấy hết Thẻ Nghịch Thiên. Lấy hết phải mạnh hơn nhưng chết nhiều hơn.
- [x] Chạy lại cả hai màn với nhiều ván hơn. Lần đo ở 0.16.1 chỉ có 2 ván mỗi màn.

## Tiêu chí xong

- Người chơi mới nhận ra ngay lúc boss đổi giai đoạn mà không cần đọc chữ.
- Mọi đòn mới đều né hoặc đỡ được.
- Thời gian hạ boss vẫn trong khoảng 35 đến 80 giây.
- Không có ván nào mất rương.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Đòn thứ ba là gì | Vòng nổ quanh người chơi, vì hai đòn cũ là lao thẳng và đạn toả tròn |
| Rương cho gì | Nâng cấp cho kỹ năng và tu vi đang có. Phase 9A thêm tiền, Phase 9B thêm trang bị |

## Backlog của phase

- Tính chất ngẫu nhiên cho tinh anh: nhanh, có khiên, tách đôi khi chết.
- Boss gọi thêm quái nhỏ ở giai đoạn 2.
- Chế độ chỉ đánh boss.

## Ghi chú

- Boss không bị khựng khi trúng đòn, vì kỹ năng thường đánh dày sẽ làm nó đứng im cả trận. Tinh anh cần cân nhắc điều tương tự.
- Bảng tỉ lệ của rương sẽ được Phase 9B tách thành bộ bốc thưởng dùng chung. Ở đây chỉ cần tỉ lệ nằm trong dữ liệu và hàm bốc đứng riêng.
- Thiên lôi của Thiên Phạt được Phase 12 dùng lại cho trận độ kiếp, nên phần đánh sét không gắn chặt với Thẻ Nghịch Thiên.
- Công cụ nb3 là bên thứ ba. Kiểm tra lại giới hạn miễn phí và điều khoản lúc làm. Khoá API do người dùng tự nhập, không đưa vào repo.
