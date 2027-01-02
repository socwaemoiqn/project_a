# Phase 9C: Ba cây bị động

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong cây Thể Tu với hai cấp Vương Thể và Thần Thể. Còn cây Thần Thông, cây Đạo Tâm và thưởng khi đầy cây. Hai cấp Thánh Thể, Tiên Thể mở ở chương sau.

**Mục tiêu:** người chơi chọn được lối tu của riêng mình. Mỗi cây có một nút lớn đổi cách chơi ở cuối, và đi trọn một cây thì nhìn nhân vật là biết.

**Cần có trước:** Phase 9A (cảnh giới, trần sức mạnh, bảng chỉ số nhiều nguồn). Nên làm sau Phase 9B, để chia phần sức mạnh khi đã biết trang bị mạnh cỡ nào. **Cỡ:** lớn.

**Không làm ở đây:** mạng lưới lớn hàng trăm nút, cây riêng cho từng nhân vật, chiêu mới (6B và 15).

Người dùng đồng ý hướng này ngày 2026-12-24. Các con số trong file là điểm khởi đầu, chốt lại bằng máy chơi thử.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Sức mạnh vĩnh viễn cộng dồn với tu luyện và trang bị | Màn đầu quá dễ, map cũ mất thử thách | Phần của cây trong trần sức mạnh |
| Nút lớn đổi luật chơi không quy ra phần trăm được | Trần sức mạnh không chặn được, một cây mạnh hơn hẳn | Đo riêng từng nút lớn bằng máy chơi thử, và mức chênh chấp nhận được |
| Cây trùng việc với tu luyện (cùng tăng máu, sát thương, hồi chiêu) | Hai màn hình làm cùng một việc, người chơi rối | Đã chốt: tu luyện chỉ tăng đều sát thương và máu. Còn soát nút nào của cây trùng |
| Nút của Thần Thông gắn với chiêu cụ thể | Người chơi không mang chiêu đó thì phí điểm | Viết nút theo tính chất chung của chiêu nhiều nhất có thể |
| Ba hào quang chồng lên hiệu ứng chiến đấu | Che cảnh báo đòn, nhầm với hiệu ứng của quái đang nổi giận | Xem bản phác thảo trên sân đông quái trước khi viết code |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Quyết định ngày 2026-12-30 (đợt 1)

Chỉ làm cây Thể Tu, cấp Vương Thể. Thay cho phần "Ba cây" và "Số điểm" bên dưới ở những chỗ khác nhau.

- Bốn cấp: Vương Thể 24, Thần Thể 60, Thánh Thể 100, Tiên Thể 150 điểm. Ba cấp sau mở ở chương sau.
- Màn hình là tab con "Thể Tu" trong trang Tu luyện; 12 huyệt trải khắp người theo bốn nhánh từ Khí Hải, ảnh thân người ở public/assets/ui/body/.
- Vương Thể: 12 huyệt, tổng 32 điểm (4 huyệt giá 2, 8 huyệt giá 3); Bách Hội cần Trúc Cơ. Có 29 thử thách, tổng điểm tối đa 47. Nút lớn: lướt để lại phân thân hút quái rồi nổ.
- Điểm (tối đa 28): Lối vào hậu sơn 3, Trúc Cơ 7, Hậu sơn (Cửu U Yêu Vương) 4, Cổ Đàm 4, mỗi thử thách 1.
- Nút cộng chỉ số: máu +8%, hồi linh lực +6%, hồi máu +6%. Các huyệt còn lại đổi luật lướt, đỡ và đẩy lùi. Phần này nằm trong 10% của cây ở trần sức mạnh; chưa đo bằng máy cân bằng.

## Quyết định ngày 2027-01-01 (đợt 2: Thần Thể)

Thay cho con số ở đợt 1 bên trên ở những chỗ khác nhau.

- Vương Thể giữ nguyên: 12 huyệt, 32 điểm.
- Điểm Chương 2 (lần thắng đầu, mọi bậc): Hạ Sơn, Đầm Sương, Truy Sát, Thôn Cháy 2 điểm; Nợ Cũ, Đằng Lệ, Quyết Minh 3; Huyết Cừu 4 (tổng 21). Người đã thắng được bù khi mở bản lưu. Thử thách vẫn 1 điểm. Tổng tối đa 81.
- Thần Thể: mở khi đầy Vương Thể. 10 huyệt trên Nhâm mạch, 28 điểm (4 huyệt giá 2, 4 huyệt giá 3, 2 huyệt giá 4), mỗi huyệt +0,3% chí mạng. Máu +4% (2 huyệt), giảm sát thương +2% (2 huyệt), phân thân hồi nhanh hơn 1 giây, phân thân nổ mạnh hơn 30%, nổ rộng hơn 20%, hồi linh lực +5% (2 huyệt), lướt tốn ít linh lực hơn 6%.
- Nút lớn (tiêu đủ 60 điểm): Lướt chấn sóng, bản nâng cấp của cú lướt hiện tại, dùng đúng phím lướt (Shift). Vòng sóng đẩy lùi quái thường, sát thương 1 nhát chém, hồi riêng 3 giây; tinh anh và boss không bị đẩy. Phân thân Vương Thể vẫn chạy cùng. Người dùng thêm cùng ngày: lướt dội sóng thì chạy nhanh hơn 15% trong 2 giây.
- Người dùng duyệt thêm cùng ngày (0.223.0): danh hiệu Thể Tu nằm trên dòng cảnh giới, màu riêng (đỏ cam, đỏ thẫm) và có hiệu ứng mạnh; hào quang riêng của Thần Thể; nền tab Thần Thể dựng bằng code, dữ hơn Vương Thể.
- Chưa đo cân bằng.

## Checklist theo thứ tự

Tình trạng ngày 2026-12-30: đợt 1 (Thể Tu) xong ở 0.171.0 tới 0.174.0, gồm dữ liệu, điểm, tẩy điểm, màn hình, hào quang. Các ô dưới đây tính cho đủ ba cây nên vẫn để trống.

### 1. Dữ liệu và luật của cây
- [ ] Khai báo ba cây trong một file JSON có khuôn, đi qua `loadData`. Mỗi nút có mã ổn định, giá điểm, nút cần có trước và danh sách tác dụng.
- [ ] Kiểm tra lúc nạp: mọi nút đều tới được từ gốc, không có vòng lặp, không trỏ tới nút không tồn tại.
- [ ] Hai loại tác dụng: cộng chỉ số, và đổi luật. Mỗi kiểu đổi luật có một bộ xử lý, thiếu thì TypeScript báo lỗi. Engine chỉ hỏi kiểu, không hỏi mã nút.
- [ ] Bản lưu giữ mã các phần thưởng điểm đã nhận và mã các nút đã mở. Số điểm còn lại luôn tính ra từ hai danh sách này, không lưu riêng.

### 2. Điểm
- [ ] Nhận điểm khi đột phá cảnh giới và khi hạ mỗi boss **lần đầu**. Hạ lại boss cũ hoặc đột phá lại để nâng phẩm không cho thêm, để không phải cày.
- [ ] Phần thưởng điểm và dấu "đã nhận" ghi cùng một lần qua cửa giao dịch của Phase 9A.
- [ ] Người đã đột phá hoặc hạ boss trước phase này được nhận bù điểm khi mở bản lưu, nếu bản lưu có ghi việc đó.
- [ ] Ván dùng công cụ Debug không cho điểm, theo cùng luật với kỷ lục.
- [ ] Tẩy điểm miễn phí, không giới hạn số lần, chỉ làm được ngoài ván. Tẩy từng cây hoặc cả ba.

### 3. Nối tác dụng vào ván
- [ ] Nút cộng chỉ số là một nguồn mới của `StatSheet`, chốt lúc bắt đầu ván.
- [ ] Thêm các chỉ số còn thiếu. `StatSheet` hiện có sát thương, tốc độ, máu, tầm hút và hồi chiêu. Thể Tu cần thêm linh lực, lướt né và trận hộ thân.
- [ ] Lượt đổi thẻ và lượng XP nhận được đọc từ chỉ số thay vì hằng số cố định.
- [ ] Số rồng của Giáng Long Chưởng và số cột sáng của Bát Hoang Lục Hợp nhận được phần cộng thêm, vẫn giữ mức tối đa để không tụt khung hình.
- [ ] Sát thương từ nút lớn (ví dụ phân thân) khai báo `source` riêng, để bảng tổng kết tính đúng công.

### 4. Màn hình cây
- [ ] Ba cây đặt cạnh nhau, theo skill `ui-style`. Rê chuột vào nút thì thấy tác dụng, giá và điều kiện. Nút lớn luôn hiện rõ, kể cả khi còn khoá, để người chơi có đích.
- [ ] Hiện số điểm còn lại, và bấm nhầm thì bỏ được nút vừa chọn.
- [ ] Viết thành component riêng, vì Phase 11 có thể dời nó vào một NPC cùng màn hình tu luyện.

### 5. Thưởng khi đầy cây
- [ ] Hào quang và danh hiệu cho từng cây, theo bảng ở phần thiết kế.
- [ ] Hào quang nằm dưới cảnh báo đòn và hiệu ứng chiến đấu, dùng lại pool sẵn có. Có công tắc tắt trong cài đặt.
- [ ] Đầy nhiều cây thì hiện được cùng lúc, và người chơi chọn danh hiệu muốn đeo.
- [ ] Danh hiệu hiện ở màn hình nhân vật và bảng tổng kết.

### 6. Cân bằng
- [ ] Máy chơi thử nhận bộ nút giả lập. Đo từng map với: không có nút, đầy từng cây, và cách phối mạnh nhất tìm được.
- [ ] Đo riêng từng nút lớn: bật và tắt trên cùng seed.
- [ ] Script của trần sức mạnh ở Phase 9A tính thêm nguồn này.

## Thiết kế

### Hình dạng chung

- Mượn từ Grim Dawn: chia thành vài nhánh có chủ đề rõ, đi sâu dần. Mượn từ Path of Exile: nút lớn đổi luật chơi. Không mượn mạng lưới khổng lồ, vì người mới dễ ngợp và số tổ hợp phải cân bằng quá nhiều.
- Mỗi cây 12 đến 15 nút: phần lớn là nút nhỏ, xen vài nút vừa có tác dụng dễ thấy, và **một nút lớn ở cuối**.
- Nút nhỏ cộng ít nhưng phải cảm nhận được. Không thêm nút chỉ để cho đủ số.

### Ba cây

| | Thể Tu | Thần Thông | Đạo Tâm |
| --- | --- | --- | --- |
| Dành cho | Người thích đứng vững và áp sát | Người thích tung chiêu đặc biệt | Người thích gom đồ và dựng bộ kỹ năng |
| Nút nhỏ và vừa | Máu, linh lực, lướt né, trận hộ thân | Thêm rồng, thêm cột sáng, giảm hồi chiêu | Nhặt XP, lượt đổi thẻ, rương |
| Ví dụ nút lớn | Lướt để lại một phân thân, thu hút quái rồi nổ | Tung một chiêu thì chiêu khác được giảm hồi | Mỗi ván một lần, lấy cả hai thẻ khi lên cấp |
| Hào quang khi đầy | Đỏ vàng quanh người | Tím quanh người | Vòng sáng dưới chân |
| Danh hiệu | Có, tên chốt sau | Có, tên chốt sau | Có, tên chốt sau |

Ví dụ phân thân lấy từ đề xuất đã duyệt. Hai nút lớn còn lại là gợi ý của Claude, chưa chốt.

### Số điểm

Lúc đầu chỉ đủ đầy 1 đến 2 cây, để việc chọn có ý nghĩa. Đến hết Chương 1 chỉ có một lần đột phá và rất ít boss, nên mỗi mốc phải cho nhiều điểm chứ không phải một điểm.

| Mốc | Điểm gợi ý |
| --- | --- |
| Đột phá Trúc Cơ | 7 |
| Hạ Cửu U Yêu Vương lần đầu | 4 |
| Hạ boss Chương 1 lần đầu | 4 |
| Tổng tới hết Chương 1 | 15, đủ đầy một cây |

Các chương sau cho thêm điểm. Có đủ điểm cho cả ba cây hay không là câu hỏi ở mục "Cần chốt".

### Phần trong trần sức mạnh

Theo luật của Phase 9A, hệ thống mới lấy phần từ nguồn đã có, không tăng tổng. Phase 9A đã chừa sẵn phần này ở Ngưng Khí: tu luyện 20%, trang bị 30%, cây bị động 10%, tổng 60%.

- Phần 10% chỉ tính nút cộng chỉ số. Nút đổi luật, thêm rồng, thêm cột sáng, đổi thẻ và rương phải đo bằng máy chơi thử.
- Đầy cây chỉ thưởng hình ảnh và danh hiệu, không cộng thêm sức mạnh lớn.

## Tiêu chí xong

- Không có nút nào vẫn thắng được mọi map ở mức lực chiến đề xuất.
- Màn 1 với một cây đầy vẫn có thể thua khi chơi ẩu, xác nhận bằng máy chơi thử và chơi tay.
- Không cây nào có tỉ lệ thắng vượt hẳn hai cây kia.
- Tẩy điểm rồi cộng lại bao nhiêu lần thì tổng điểm vẫn không đổi. Hạ lại boss cũ không tăng điểm.
- Bản lưu của các phase trước mở được, không mất dữ liệu.
- Hào quang của cả ba cây cùng bật mà vẫn thấy rõ cảnh báo đòn, và không tụt khung hình.
- Thêm một nút cộng chỉ số chỉ bằng dữ liệu.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Chơi hết các chương thì có đầy được cả ba cây không | Không, tối đa khoảng hai cây, để lựa chọn luôn có ý nghĩa. Tẩy điểm miễn phí nên vẫn thử được mọi cách |
| Nút lớn của từng cây là gì | Chốt phân thân cho Thể Tu trước, làm thử một nút rồi mới làm hai nút kia |
| Tên ba danh hiệu | Người dùng chọn theo truyện |
| Điểm dùng chung mọi nhân vật hay riêng từng người | Chung trong một ô lưu, vì hiện chỉ có một nhân vật |

## Backlog của phase

- Nút riêng cho từng skin, nếu nội tại của skin chưa đủ khác biệt.

## Ghi chú

- Đợt đầu nên làm trọn một cây là Thể Tu, gồm cả nút lớn và hào quang, cho người dùng chơi thử rồi mới làm hai cây kia.
- Phase 6B cho mang 2 chiêu đặc biệt. Làm tới đây thì soát lại nút của Thần Thông theo danh sách chiêu lúc đó.
- Phase 15 cũng đổi hiệu ứng quanh nhân vật theo cảnh giới. Hai loại phải dùng chung một chỗ vẽ và một luật ưu tiên, để không chồng lên nhau.
- Đừng nhầm với tu vi bị động trong ván (nguồn `passives` của `StatSheet`). Nguồn của cây cần tên khác.
