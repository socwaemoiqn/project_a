# Phase 5B: Nền mở rộng

**Mục tiêu:** thêm vũ khí, quái, đòn, vật phẩm hoặc nguồn chỉ số mới chủ yếu bằng dữ liệu, không phải sửa nhiều nơi trong engine. Người chơi không thấy gì thay đổi sau phase này.

**Cần có trước:** Phase 5. **Phải xong trước:** Phase 6. **Cỡ:** vừa.

## Kết quả rà code (bản 0.16.1)

### Đã mở rộng tốt, giữ nguyên

- Chỉ số nằm trong `src/data/`. Độ khó, số quái mỗi đợt và XP tự tính theo màn.
- Quái đi thẳng tới người chơi rồi đánh khi chạm: thêm loại mới chỉ cần dữ liệu, hình và chữ.
- Hình quái và nhân vật đi qua `AssetRegistry`, đổi sang ảnh thật không phải sửa luật chơi.
- Kiểu TypeScript báo lỗi ngay khi thiếu chữ, biểu tượng hoặc âm thanh cho một mã mới.
- UI và engine tách rời qua `EventBus`.

### Đang viết cứng

| Chỗ | Vấn đề | Phase bị vướng |
| --- | --- | --- |
| `WeaponSystem` | Mỗi vũ khí là một hàm riêng gọi thẳng mã của nó, ví dụ `WEAPONS.ngu_kiem`. Thêm một loại phi kiếm thứ hai phải viết lại gần như cả hàm | 9B, 14, 15 |
| `EnemyAttackSystem`, `Enemy`, `SandboxEngine` | Một kiểu đòn bị rẽ nhánh `if` ở cả ba file. Mỗi đòn chỉ có một vùng cảnh báo | 6 |
| `UpgradeSystem.stats` | Chỉ có 5 hệ số và chỉ tính từ tu vi. Phép nhân sát thương nằm rải ở nhiều nơi | 6, 9A, 9B |
| `SandboxEngine.useItem` | Vật phẩm nào không phải Đan Dược đều được xử lý như Tụ Linh Phù, nên vật phẩm mới sẽ chạy sai mà không báo lỗi | 6 |
| `SandboxEngine` | Hơn 900 dòng. Mỗi hệ thống phải được thêm tay vào cập nhật và đặt lại ván, dễ quên | Mọi phase |
| Sự kiện quái chết | Chỉ có một nơi nhận là `SandboxEngine`. Tiền, nhiệm vụ, đồ rơi và kỷ lục đều cần nghe | 6, 9A, 9B, 11 |
| Chiêu | Mọi nhân vật dùng chung một kiểu chiêu nổ tròn, và Giáng Long Chưởng gắn cứng | 15 |
| `EnemyRenderer` | Tạo sẵn chỗ vẽ 220 con cho mọi loại quái và cập nhật hết mỗi frame, kể cả loại không có trong màn | 8 |
| `ArenaBuilder` | Một sân cố định. Đã có trong checklist của Phase 8 | 8 |

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Viết lại phần lõi đang chạy tốt: vũ khí, đòn quái, chỉ số, `SandboxEngine` | Lỗi hoặc lệch cân bằng ở chỗ người chơi không thấy ngay | Làm hết một lần hay chia nhỏ, và mốc so sánh nào đủ tin |
| Người chơi không thấy gì mới sau phase này | Mất thời gian trước khi có tính năng | Có dời mục 6 ra sau Phase 6 không |
| Dễ làm khung quá tổng quát | Code khó hiểu hơn trước | Danh sách kiểu tối thiểu thật sự cần cho Phase 6 |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 0. Chốt mốc so sánh
- [ ] Chạy bài chơi thử của Phase 5 và ghi kết quả máy chơi thử trước khi sửa.

### 1. Bảng chỉ số có nhiều nguồn
- [ ] Một lớp giữ chỉ số cuối cùng, nhận nhiều nguồn: nhân vật, tu vi, Thẻ Nghịch Thiên, sau này là cảnh giới và trang bị.
- [ ] Mỗi nguồn khai báo dạng dữ liệu: chỉ số nào, cộng hay nhân, bao nhiêu. Ghi rõ thứ tự tính.
- [ ] Chỉ tính lại khi có nguồn thay đổi, không tính theo từng frame.
- [ ] Mọi nơi đang nhân sát thương và hồi chiêu đọc từ đây.

### 2. Vũ khí theo kiểu hoạt động
- [ ] Mỗi vũ khí trong dữ liệu có trường kiểu: bắn thẳng, bay quanh, nổ theo nhịp, sét, bay ra rồi về.
- [ ] `WeaponSystem` có một bộ xử lý cho mỗi kiểu, và trạng thái riêng cho từng vũ khí. Hai vũ khí cùng kiểu chạy được cùng lúc.
- [ ] Âm thanh và hình đạn cũng khai báo trong dữ liệu.
- [ ] Thử bằng một vũ khí tạm chỉ thêm bằng dữ liệu, rồi bỏ đi.

### 3. Đòn của quái theo kiểu
- [ ] Mỗi kiểu đòn là một bộ xử lý riêng, gồm cảnh báo, lúc tung đòn, lúc kết thúc, dáng của quái và âm thanh.
- [ ] Một đòn dùng được nhiều vùng cảnh báo, lấy từ pool chung.
- [ ] Khác biệt giữa boss và quái thường nằm trong dữ liệu, ví dụ có bị khựng không, thay vì hỏi `isBoss`.

### 4. Hiệu ứng của vật phẩm
- [ ] Vật phẩm khai báo hiệu ứng trong dữ liệu: hồi máu, hút linh khí, mở rương.
- [ ] Thiếu bộ xử lý thì TypeScript báo lỗi, không rơi vào nhánh mặc định.

### 5. Sự kiện trong ván
- [ ] Kênh sự kiện nội bộ của engine: quái chết, boss xuất hiện, nhặt đồ, lên cấp, kết thúc ván.
- [ ] Tách khỏi `EventBus` của UI. Không cấp phát object mới khi quái chết, vì có lúc chết hàng chục con một giây.

### 6. Gọn lại SandboxEngine
- [ ] Các hệ thống của ván theo một interface chung có `update`, `reset` và `dispose`, đăng ký vào một danh sách có thứ tự.
- [ ] Tách phần điều khiển ván (bắt đầu, thắng, thua, đặt lại) thành lớp riêng, để Phase 8B thêm chế độ thôn bên cạnh.
- [ ] Giữ một vòng `requestAnimationFrame` duy nhất và quy tắc dispose hiện có.

### 7. Cập nhật tài liệu
- [ ] Sửa `CLAUDE.md`, trang `#/dev` và skill `add-game-content` theo cách làm mới.

### 8. Chuẩn bị cho trang admin
- [ ] Số liệu của vũ khí, quái, boss và đòn đặt trong dữ liệu có khuôn (schema), có kiểm tra lỗi khi nạp. Sai kiểu hoặc thiếu trường thì báo rõ, không chạy với giá trị hỏng.
- [ ] Chuyển dần số liệu từ file code sang file JSON trong `src/data/`, mỗi lần chỉ một nhóm. Làm xong nhóm nào thì nhóm đó đọc được từ JSON.
- [ ] Cấu trúc dữ liệu có số phiên bản, để trang admin và bản lưu không bị lệch khi đổi khuôn.

Mục tiêu của đợt này không phải là trang admin. Chỉ là để sau này trang admin đọc ghi được mà không phải sửa lại mỗi lần đổi cấu trúc. Chi tiết lộ trình ở [README.md](README.md), mục "Trang admin chỉnh số liệu".

## Tiêu chí xong

- Mọi bài chơi thử đạt. Kết quả máy chơi thử không lệch so với mốc ở mục 0, tính cả dao động ngẫu nhiên.
- Thêm vũ khí thuộc kiểu có sẵn mà không sửa file nào trong `src/engine/`.
- Thêm một nguồn chỉ số mà không sửa vũ khí, chiêu hoặc nhân vật.
- FPS lúc sân đông không giảm.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Làm hết một lần hay chia theo phase cần dùng | Làm mục 0 đến 5 trước Phase 6. Mục 6 có thể dời tới trước Phase 8 nếu muốn thấy tính năng mới sớm |

## Backlog của phase

- Chiêu của nhân vật theo kiểu, làm khi Phase 15 mở chiêu mới.
- Chỉ tạo chỗ vẽ cho loại quái có trong map, làm cùng Phase 8.
- Nạp dữ liệu từ file JSON để chỉnh không cần build lại. Chưa cần khi chỉ có một người làm.

## Ghi chú

- Không làm khung tổng quát cho những thứ mới có một trường hợp. Chỉ tách ra khi đã có, hoặc phase kế tiếp chắc chắn cần, trường hợp thứ hai.
- Cách chơi thật sự mới vẫn phải viết code, ví dụ quái bắn xa rồi bỏ chạy. Mục tiêu là phần code đó nằm gọn một chỗ.
