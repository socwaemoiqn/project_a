# Phase 8: Chọn map, thông tin map và loading

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong. Còn một việc tối ưu: chỉ tạo chỗ vẽ cho quái có trong ải.

**Mục tiêu:** từ một sân cố định thành nhiều map có hình ảnh, quái và boss khác nhau, chọn theo bản đồ lớn rồi bản đồ nhỏ.

**Cần có trước:** Phase 5 (lưu tiến độ mở khoá), Phase 6 (tinh anh và boss nhiều giai đoạn). **Cỡ:** lớn.

## Hiện trạng

- Từ bản 0.53.1, sân là dữ liệu trong `src/data/arenas.ts` và mỗi màn có danh sách quái riêng.
- Từ bản 0.54.0 có hai map: Rừng gần thôn và Hậu sơn, với 4 loại quái và 2 boss. 
- Từ bản 0.55.0 có bản đồ năm chương, thông tin map, màn hình loading và cảnh boss xuất hiện.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Đổi nhiều code nhất: sân, đợt quái, vẽ quái, va chạm | Hỏng phần đang chạy, rò rỉ bộ nhớ GPU khi đổi map | Làm và kiểm tra riêng mục 1 trước khi đi tiếp |
| Sân rộng hơn | Lệch cách boss lao, tầm kỹ năng, mật độ quái và cân bằng | Kích thước sân, có giữ sân hiện tại làm mốc không |
| Mỗi map cần quái mới | Phần hình vẽ tốn công hơn phần code | Số quái mới tối thiểu cho map thứ hai |

- [x] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

### Quyết định ngày 2026-12-25

- Làm ba đợt, mỗi đợt là một bản chơi được: đợt 1 là mục 1 và danh sách quái theo màn, đợt 2 là map rừng, đợt 3 là chọn map, thông tin map, loading và cảnh boss.
- Bản đồ đi theo cốt truyện. Bản đồ lớn là 5 chương, phase này chỉ mở Chương 1, các chương sau hiện ở dạng khoá.
- Chương 1 có hai map: **Rừng gần thôn nhà** rồi **Hậu sơn Hằng Nhạc phái**. Hậu sơn là Màn 1 hiện tại, giữ mã `stage_1`, sân, độ khó và kỷ lục.
- Rừng ngắn và dễ hơn Hậu sơn, có một loại quái mới đánh từ xa. Boss là Lang Vương, nâng từ tinh anh thành boss nhỏ. Hậu sơn tạm giữ Cửu U Yêu Vương tới Phase 12.
- Rừng mở sẵn, thắng Rừng mới mở Hậu sơn. Ai đã thắng Màn 1 thì Hậu sơn vẫn mở. Dùng lại các mốc thắng màn đã lưu.
- Màn thử tách khỏi cốt truyện thành mục Luyện tập, hiện cho mọi người, vì thắng nó mở Tịch Diệt Chỉ và Định Thân Thuật.
- Map rừng cùng cỡ với sân hậu sơn. Hình dựng bằng Blender (`scripts/blender/forest.py`), vì người dùng đã cài Blender; ý định dựng bằng code đã bỏ.

## Checklist theo thứ tự

### 1. Biến sân thành dữ liệu
- [x] Tạo kiểu dữ liệu cho sân: kích thước, vật cản, màu nền, màu sương, ánh sáng, thư mục hình.
- [x] `ArenaBuilder` dựng từ dữ liệu, có hàm `dispose` và dựng lại được khi đổi map.
- [x] Bỏ mọi chỗ dùng thẳng `ARENA_HALF_SIZE`, thay bằng kích thước của sân hiện tại.
- [x] Chuyển sân hiện có sang dữ liệu. Hình ảnh và va chạm phải y như cũ.

### 2. Map và vùng
- [x] Thêm dữ liệu vùng (map lớn) và map nhỏ, mỗi map trỏ tới một sân và một màn.
- [x] `StageDefinition` có danh sách quái riêng. `DifficultySystem` chia đợt và tính XP theo đúng danh sách đó.
- [ ] `EnemyRenderer` chỉ tạo chỗ vẽ cho loại quái có trong map. Chưa làm: mới có 4 loại, mỗi loại chỉ tốn vài chục KB. Làm khi số loại quái nhiều hơn hẳn.
- [x] Điều kiện mở khoá: thắng map trước (`STAGE_UNLOCKS`), dùng lại mốc trong bản lưu.

### 3. Màn hình chọn map
- [x] Bản đồ lớn hiện các vùng. Bấm vào vùng thì hiện các map nhỏ.
- [x] Trạng thái: đã khoá, mới mở, đã thắng, kèm kỷ lục từ Phase 5.
- [x] Dùng được bằng bàn phím, chuột và cảm ứng.

### 4. Thông tin map
- [x] Hiện quái, tinh anh và boss, kèm hình và mô tả ngắn điểm mạnh, điểm yếu.
- [x] Hiện thời lượng, độ khó đề xuất và phần thưởng.
- [x] Chừa chỗ cho lực chiến đề xuất và danh sách đồ rơi. Số thật có ở Phase 9B.
- [x] Phần nào suy ra được từ dữ liệu thì tự tính, không viết tay hai lần.

### 5. Loading
- [x] Màn hình loading khi vào game và khi vào map, có mẹo chơi hoặc câu dẫn truyện.
- [x] Tiến độ là tiến độ thật: tải ảnh, dựng sân, biên dịch shader. Không chờ giả.
- [x] Tải lỗi thì báo rõ và có nút thử lại.

### 6. Cảnh boss xuất hiện
- [x] Camera hướng về boss khoảng 2 giây, hiện tên và danh hiệu, rồi trả lại điều khiển.
- [x] Người chơi không mất máu trong lúc này. Bấm phím bất kỳ để bỏ qua.
- [x] Chừa chỗ cho câu thoại của boss, dùng hệ thống hội thoại của Phase 8B và Phase 10.

### 7. Nội dung để thử
- [x] Một map thứ hai khác hẳn về sân và quái, có ít nhất 1 loại quái mới. Chọn thứ Chương 1 dùng lại được, ví dụ rừng.

### Số đo của Rừng gần thôn (0.54.0)

Máy chơi thử, Phàm Nhân, bộ kỹ năng của người mới, 4 ván mỗi kiểu, cả ba kiểu đạt mục tiêu. Chạy và đánh: chết 11,5 lần mỗi 10 phút (mục tiêu 3 đến 14), hạ boss 53 giây (mục tiêu 35 đến 80), cuối màn ở cấp 12 trên 15.

### Cách làm đợt 3 (0.55.0)

- Vùng trên bản đồ ở `src/data/regions.ts`, mỗi màn ghi `region` trong `STAGES`. Thông tin map suy ra ở `stageInfo.ts`, hình quái cắt từ hình trong trận.
- `LoadingFlow` giữ luồng tải. Mở game chỉ chờ ảnh nhân vật và quái, sân tải ngầm; bấm vào map mà sân chưa xong thì mới hiện loading.
- Trong cảnh boss cả trận đứng yên, nên người chơi không thể mất máu. Phím bấm trong nửa giây đầu không tính là bỏ qua, vì người chơi đang đánh dở.
- Câu thoại của boss để ở `quote` trong `locale.ts`, hiện chưa điền.

### Chỉnh sau đợt 3 (0.56.0)

- Bảng chọn map đổi tên thành Chọn Ải, ít chữ hơn. Bỏ dòng giữ chỗ cho lực chiến và đồ rơi, Phase 9B thêm lại khi có số thật.
- Thắng ải thì có nút sang ải kế. Luyện tập dùng Yêu Lang Vương, để boss Hậu sơn không bị gặp sớm.
- Người dùng quyết định giữ nguyên độ khó Hậu sơn.

## Tiêu chí xong

- Đổi qua lại giữa hai map nhiều lần, bộ nhớ GPU không tăng dần.
- Thêm map mới chỉ cần thêm dữ liệu và chữ, không sửa engine.
- Cả hai map đạt mục tiêu của máy chơi thử. **Chưa đạt ở Hậu sơn:** 3 ván mỗi kiểu, người chạy và đánh chết 34 lần mỗi 10 phút (mục tiêu 3 đến 14), hạ boss 108 giây (mục tiêu 35 đến 80). Bản 0.54.0 cũng vậy (31 lần, 138 giây), nên không phải do đợt 3. Người dùng quyết định giữ nguyên.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Sân giới hạn hay chạy vô tận | Đã chốt: sân giới hạn, cùng cỡ sân hậu sơn |
| Màn thử còn hiện không | Đã chốt: hiện cho mọi người, thành mục Luyện tập |

## Backlog của phase

- Bẫy và vật cản phá được trên map.
- Thời tiết, ngày và đêm.
- Độ khó cao hơn cho map đã thắng.

## Ghi chú

- Đây là phase đổi nhiều code nhất. Làm mục 1 xong thì kiểm tra lại toàn bộ trò chơi trước khi đi tiếp.
- Điểm mạnh yếu theo ngũ hành làm ở [Phase 6D](phase-06d-ngu-hanh.md). Ở phase này chỉ mô tả hành vi, ví dụ "chậm nhưng dậm đất rất đau".
