# Phase 9B: Trang bị, đồ rơi và lực chiến

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong, gồm cả bán nhiều món (0.229.0) và cường hóa bằng Huyền Tinh (0.203.0, thay cho phần rèn của Phase 13). Dòng chỉ số mới và khung danh sách dùng chung đã bỏ. Còn đo cân bằng theo lực chiến.

**Mục tiêu:** boss rơi trang bị đáng mong chờ, và mỗi map có mức lực chiến đề xuất.

**Cần có trước:** Phase 6 (tinh anh, rương), Phase 8 (map), Phase 9A (bảng chỉ số, cửa giao dịch, trần sức mạnh). **Cỡ:** lớn.

**Không làm ở đây:** bộ trang bị và nguyên liệu theo map (14), cường hoá và phân giải (13).

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Túi trữ vật là màn hình phức tạp nhất từ trước tới giờ | Khó dùng trên điện thoại màn hình dọc | Xem bản phác thảo cả hai chiều màn hình trước khi viết code |
| Chỉ số ngẫu nhiên cộng với cảnh giới | Số trường hợp phải đo tăng nhanh, thắng thua do đồ chứ không do kỹ năng | Số dòng, khoảng bốc và mức chia trong trần sức mạnh |
| Bản lưu phình ra khi túi đầy | Ghi chậm hoặc hết chỗ lưu | Giới hạn số món, và xử lý khi túi đầy |

- [x] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Đã chốt (2026-12-30)

Chia ba bước. Chỗ nào trái với phần dưới thì theo mục này.

1. **Bước 1 (đã làm, 0.165.0):** 6 ô, 4 phẩm, 12 món có tên, đồ rơi, túi trữ vật.
2. **Bước 2 (đã làm):** kích hoạt bộ ở mốc 2 và 4 món, có hào quang quanh người.
3. **Bước 3 (đã làm):** ghép 3 món cùng ô cùng phẩm và 500, 2.000, 8.000 Linh Thạch thành một món phẩm cao hơn.

Cũng đã làm: trang Trang bị ở bảng Nhân vật, danh sách đồ rơi ở bảng Chọn Ải, lực chiến, mức đề xuất theo ải (`advisedPower` trong `stages.ts`; bậc Thường đo bằng máy chơi thử ngày 2026-12-30, bậc Khó và Hiểm suy theo hệ số, chưa đo) và icon 12 món.

Trị số bộ dưới đây do Claude đề xuất, chưa chốt với người dùng:

| Bộ | 2 món | 4 món |
| --- | --- | --- |
| Liệt Hỏa | Sát thương hệ Hỏa +6% | Quái đang cháy chết thì nổ bán kính 2,2, gây 25% máu tối đa của nó |
| Huyền Thủy | Hồi linh lực +6% | Đỡ hoàn hảo đóng băng quái trong bán kính 3,5 trong 1,5 giây |

| Mục | Quyết định |
| --- | --- |
| Sáu ô | Pháp kiếm (sát thương), hộ uyển (chí mạng), đạo quan (kháng hiệu ứng), đạo bào (máu, giảm sát thương), đạo hài (tốc độ, né), ngọc bội (hồi chiêu, linh lực) |
| Phẩm | Phàm, Linh, Địa, Thiên: 1 tới 4 dòng, đạt 40, 60, 80, 100% mức tối đa. Phẩm càng cao hình càng nổi |
| Bộ | Liệt Hỏa và Huyền Thủy, mốc 2 và 4 món |
| Trần | Theo từng chỉ số, xem mục "Sức mạnh trang bị" bên dưới. `npm run check:gear` kiểm |
| Đồ rơi | Boss và tinh anh cuối chắc chắn một món, tinh anh 10%. Phàm/Linh/Địa/Thiên: Thường 70/25/5/0, Khó 50/35/13/2, Hiểm 30/40/24/6. 20 boss Khó, Hiểm liền không ra Địa trở lên thì món kế là Địa. Ưu tiên món chưa có. Dùng Thiên Nghịch Châu thì tỉ lệ giảm. Thua vẫn giữ; Debug, Luyện tập không rơi |
| Túi | 60 món; xem, so, mặc, tháo, khoá, bán từng món. Đầy thì đổi ở bảng tổng kết, rời bảng thì tự bán |
| Chưa làm | Đổi hình nhân vật, kiếm cho sẵn kỹ năng, đo cân bằng bậc Khó và Hiểm (cập nhật 2027-01-02) |
| Hình | Icon tranh từ 0.166.0; lời nhắc vẽ ở `.prompt/create-gear-icons.md` |

## Checklist theo thứ tự

Đánh dấu lại ngày 2026-12-30 theo mục "Đã chốt": sáu ô thay cho ba ô.

### 1. Trang bị
- [x] Sáu ô trang bị (thay cho ba ô dự tính ban đầu).
- [x] Bốn phẩm chất, có số dòng thuộc tính tăng dần. Dòng thuộc tính bốc ngẫu nhiên trong khoảng cho trước, và món tốt nhất của cả ba ô không vượt phần trang bị trong trần sức mạnh của Phase 9A.
- [x] Mỗi món lưu mã mẫu, phẩm chất, cấp cường hoá và các dòng đã bốc. Cấp cường hoá luôn là 0 cho tới Phase 13, lưu sẵn để khỏi phải nâng cấp bản lưu.
- [x] Công thức giá bán tính từ phẩm chất và chỉ số, nằm một chỗ trong dữ liệu. Phase 11 tính giá mua từ chính công thức này.
- ~~Chỉ số mới làm dòng thuộc tính: sát thương theo loại đòn, linh lực tối đa, thời gian đỡ hoàn hảo, theo [chi-so-nhan-vat.md](chi-so-nhan-vat.md). Chưa làm.~~ (bỏ ngày 2027-01-02)

### 2. Túi trữ vật
- ~~Màn hình dạng danh sách dùng chung, theo thiết kế ở dưới.~~ (bỏ ngày 2027-01-02)
- [x] Túi trữ vật: xem, so với món đang mặc, mặc, khoá, bán hàng loạt. Có giới hạn số món. Bán đi qua cửa giao dịch của Phase 9A. Đã có đủ trừ bán hàng loạt.

### 3. Đồ rơi
- [x] Bộ bốc thưởng dùng chung, theo thiết kế ở dưới.
- [x] Bảng rơi khai báo theo map: boss chắc chắn rơi một món, tinh anh có tỉ lệ.
- [x] Đồ nhặt trong ván được giữ kể cả khi thua.
- [x] Bảng tổng kết hiện đồ nhận được. Màn hình thông tin map hiện danh sách đồ có thể rơi.

### 4. Lực chiến
- [x] Công thức một con số từ chỉ số cuối cùng, chỉ để so sánh và không tham gia tính sát thương.
- [ ] Mức đề xuất của mỗi map lấy từ kết quả máy chơi thử, không đoán. Mới đo bậc Thường, Khó và Hiểm suy theo hệ số.
- [x] Màn hình chọn map đổi màu khi người chơi yếu hơn mức đề xuất.

### 5. Cân bằng
- [ ] Máy chơi thử nhận thêm bộ trang bị giả lập, bên cạnh cảnh giới giả lập của Phase 9A.
- [ ] Đo từng map ở ba mức: dưới, đúng và trên lực chiến đề xuất.

## Thiết kế phần dùng chung

### Màn hình dạng danh sách

Dùng cho: túi trữ vật (9B), shop (11), rèn (13), công thức (14).

- Danh sách bên trái, chi tiết và so sánh bên phải. Màn hình dọc thì chi tiết trượt lên từ dưới.
- Phần chung chỉ lo khung: danh sách, lọc, sắp xếp, món đang chọn, điều hướng bằng chuột, bàn phím và cảm ứng.
- Mỗi màn hình tự đưa vào danh sách món, phần chi tiết và các nút hành động. Khung chung không hỏi đang là túi hay shop.
- Làm túi trước, rồi chỉnh lại khung khi làm shop. Không đoán trước nhu cầu của màn rèn và công thức.

### Bộ bốc thưởng

Dùng cho: rương nhiều tầng (6), đồ rơi (9B), hàng trong shop (11), Đổ thạch (13).

- Phase 6 viết bảng tỉ lệ và hàm bốc cho rương. Phase này là trường hợp thứ hai nên mới tách phần chung ra, và rương chuyển sang dùng nó.
- Bảng thưởng là dữ liệu: danh sách phần thưởng kèm trọng số. Tỉ lệ hiển thị tính ra từ chính trọng số đó, không viết tay.
- Nguồn số ngẫu nhiên truyền từ ngoài vào, để script chạy lại được cùng một kết quả.
- Bảo hiểm chưa làm ở đây, vì chỉ Đổ thạch cần. Phase 13 thêm vào.

## Tiêu chí xong

- Đúng lực chiến đề xuất thì thắng được khi chơi khá, thấp hơn nhiều thì rất khó.
- Bốc hàng chục nghìn lần bằng script, tỉ lệ thật khớp với tỉ lệ hiển thị.
- Bản lưu của Phase 9A mở được, không mất dữ liệu.
- Bản lưu có túi đầy vẫn đọc và ghi nhanh.
- Túi dùng được trên điện thoại ở cả màn hình ngang và dọc.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Số ô trang bị | 3 ô trước, thêm sau khi thấy vui |
| Trang bị có đổi hình nhân vật không | Chưa. Vương Lâm đang dùng sprite sheet nguyên người, nên đổi từng món phải vẽ lại cả bộ ảnh |
| Trang bị pháp kiếm có cho sẵn một kỹ năng thường khi vào trận không | Bàn lại. Từ bản 0.85.0 người chơi vào trận không có kỹ năng thường nào |
| Túi đầy lúc kết thúc ván thì sao | Bảng tổng kết cho đổi lấy món trong túi. Món không lấy thì tự bán, để không mất trắng |

## Backlog của phase

- Chưa có. Pháp bảo có kỹ năng chủ động đã chuyển sang backlog của Phase 14.

## Ghi chú

- Mục 1 đến 3 làm trước, vì lực chiến và cân bằng cần có trang bị thật để đo.

## Lực chiến và đo cân bằng (chốt ngày 2026-12-30)

- Lực chiến chỉ để gợi ý: không khoá ải, không tính vào sát thương.
- Chọn Ải báo khoảng mềm Dễ / Vừa sức / Khó (`POWER_BANDS`), không coi mức đề xuất là ngưỡng chính xác.
- Chỉ số mới phải có trọng số lực chiến, `npm run check:gear` báo lỗi nếu thiếu. Hiệu ứng đặc biệt nhận điểm cố định (`POWER_SET`).
- Đo lại theo đợt, chỉ khi người dùng cho phép. Mỗi lần chỉ đo một mốc (ải Thường, một mức đồ); mức nâng cấp khác và ải khó hơn thì suy ra tương đối, vì phải có người chơi thật mới biết chính xác.

## Dòng chỉ số (chốt ngày 2026-12-30, thay cho cách tính theo mức tối đa)

- Mỗi món có một dòng cố định theo ô (trị số bốc theo khoảng phẩm của món) và các dòng random: Phàm [Phàm], Linh [Phàm, Linh], Địa [Phàm, Linh, Địa], Thiên [Phàm, Linh, Địa, Thiên]. Không trùng chỉ số trên cùng món.
- Trị số là điểm: Phàm 1–3, Linh 3–5, Địa 5–7, Thiên 7–10 (`LINE_POINTS`), quy ra phần trăm bằng `GEAR_POINT`. Phần của món tối đa 14% mỗi chỉ số, mốc bộ thêm tới 6%.
- Ghép phẩm thì bốc lại mọi dòng. Đồ lưu kiểu cũ được quy ra điểm theo phẩm của món.

## Chỉnh cân bằng sau lượt đo ngày 2026-12-30 (người dùng đồng ý, không đo lại)

- Khe Linh Mạch: sát thương tinh anh cuối ×0,75. Lối vào hậu sơn: sát thương ×0,9.
- Máu boss Ngoại môn và Linh Mạch Cổ Đàm giảm 25%.
- Lực chiến đề xuất bậc Khó ×1,3, Hiểm ×1,6.

## Sức mạnh trang bị và độ khó (chốt ngày 2026-12-30, số ước lượng chưa đo, chờ người dùng chơi thử)

Thay cho các con số điểm, trần 14%/20% và hệ số bậc ở các mục trên.

- Điểm mỗi dòng: Phàm 5–15, Linh 15–25, Địa 25–35, Thiên 35–50. Đồ đã lưu được nhân theo.
- Trần phần món trên mỗi chỉ số: sát thương, máu, sát thương chí mạng, hồi máu 40%; tỉ lệ chí mạng 25%; hồi chiêu 20%; né, thu nhỏ cuối, khuếch đại cuối 15%; tốc chạy 28%, tầm hút 40%, kháng và giảm thời gian bất lợi 35%, hồi linh lực 30%. Mốc bộ giữ nguyên, cộng ngoài trần.
- Máu và sát thương quái bậc Thường: Khảo hạch, Ngoại môn +10%; Lối vào hậu sơn, Hậu sơn +15%; Khe Linh Mạch, Cổ Đàm +20%. Khó ×1,8, Hiểm ×2,5 (từ 0.182.0 là ×1,5 và ×2).
- Lực chiến đề xuất Thường theo thứ tự ải: 1000, 1000, 1200, 1300, 1500, 1600, 1800, 1900. Khó ×1,5, Hiểm ×2.
- Túi đầy: tự ghép ba món Phàm hoặc Linh cùng ô cùng phẩm (không đang mặc, không khoá), trả giá ghép như thường. Không ghép được thì món chờ Phàm, Linh tự bán; Địa, Thiên được giữ chờ chỗ. Từ 50/60 món thì báo túi gần đầy.
- Hồi chiêu có sàn 40% thời gian gốc.
