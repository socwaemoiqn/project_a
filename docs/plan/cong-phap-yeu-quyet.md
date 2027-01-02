# Mảnh công pháp và Yếu quyết

**Trạng thái:** đợt thử đã làm ở 0.231.0 (2027-01-02): mảnh rơi và Hoả Xà bậc Trúc Cơ; từ 0.232.0 tiến hóa ở tab Tiến hóa của trang Kỹ năng (phím G), không còn đài. Từ 0.233.0 cả năm chiêu đã có bậc Trúc Cơ. Yếu quyết chưa làm. Chưa đo cân bằng.

**Mục tiêu:** thêm mục tiêu cày dài hạn, và cho người chơi lý do nâng nhiều hệ khi quái Chương 2 có kháng hệ.

**Làm sau:** đợt cường hóa đồ ([chuong-2-dot.md](chuong-2-dot.md), đợt 2). Trong file này, mảnh công pháp làm trước, yếu quyết làm sau.

## Người dùng đã chốt

- Đánh quái rơi mảnh công pháp, dùng để tiến hóa các chiêu ngũ hành căn bản.
- **Tiến hóa giữ vĩnh viễn,** không chỉ trong một trận.
- Bốn bậc ứng với Trúc Cơ, Kết Đan, Nguyên Anh, Hóa Thần; trước mắt chỉ làm bậc Trúc Cơ (chốt ngày 2027-01-02). Giá bậc Trúc Cơ là 40 mảnh, chừng 5 đến 7 trận thắng bậc Thường; Khó, Hiểm nhanh hơn. Sức mạnh giữa các bậc không chênh nhiều.
- Chiêu được gắn yếu quyết: chiêu phụ có tỉ lệ phần trăm tung ra khi dùng chiêu ở phím E hoặc R.

## Đợt A: mảnh công pháp

Số liệu là ước lượng, chưa đo.

- Mảnh chia theo năm hệ. Tinh anh rơi ít, boss rơi chắc chắn, bảng treo thưởng ở Phường thị cũng cho.
- Mỗi chiêu có bốn bậc theo cảnh giới (xem mục đã chốt); giá các bậc sau chưa định.
- Mỗi bậc đổi cả hình và cách đánh, không chỉ tăng sát thương.

Claude hiểu "chiêu ngũ hành căn bản" là năm chiêu E, R dưới đây. Cần người dùng xác nhận trước khi làm.

| Hệ | Chiêu |
| --- | --- |
| Kim | Nhất Kiếm Trảm (`sword`) |
| Mộc | Thanh Đằng Thuật (`vines`) |
| Thủy | Băng Trùy Thuật (`iceSpikes`) |
| Hỏa | Hoả Xà Thuật (`fireSnake`) |
| Thổ | Trấn Sơn Ấn (`mountainSeal`) |

Checklist:

- [x] Thảo luận rủi ro và chốt mục "Cần chốt".
- [x] Vật phẩm mảnh theo hệ: rơi, nhặt, lưu vào ô lưu (thêm bước nâng cấp bản lưu), ghi qua `SaveStore.transact`.
- [x] Màn hình xem số mảnh và tiến hóa chiêu.
- [x] Bậc Trúc Cơ cho cả năm chiêu, mỗi chiêu có hình và cách đánh riêng.
- [ ] Ba bậc sau (Kết Đan, Nguyên Anh, Hóa Thần).
- [x] Tình huống Phòng thử, mục Trainer để thêm mảnh.
- [ ] Đo cân bằng khi người dùng đồng ý.

## Đợt B: yếu quyết

Số liệu là ước lượng, chưa đo.

- Chiêu E và chiêu R mỗi chiêu gắn một yếu quyết, chọn trước khi vào ải.
- Khi dùng chiêu có 30% tung thêm chiêu phụ, sát thương khoảng 40% chiêu chính, giãn cách ít nhất 8 giây.
- Yếu quyết mang hệ riêng, nên bù được hệ bị quái kháng.
- Lấy từ lần đầu hạ boss và từ việc treo thưởng khó.

Checklist:

- [ ] Thảo luận rủi ro và chốt mục "Cần chốt".
- [ ] Dữ liệu yếu quyết (hệ, tỉ lệ, sát thương, giãn cách) và nguồn sát thương trong `DamageSource`.
- [ ] Chỗ gắn yếu quyết cho E, R và lưu vào ô lưu.
- [ ] Vài yếu quyết đầu tiên, mỗi cái có hình riêng.
- [ ] Đo cân bằng khi người dùng đồng ý.

## Thảo luận trước khi sửa code

| Rủi ro | Ảnh hưởng nếu làm sai | Cách giảm |
| --- | --- | --- |
| Cộng thêm cường hóa đồ và Trúc Cơ | Sức mạnh vượt độ khó | Xếp vào trần sức mạnh ở [Phase 9A](phase-09a-tien-tu-luyen.md), đo lại trước khi chốt số |
| Chiêu phụ chồng lên hiệu ứng sẵn có | Rối mắt, không thấy vùng cảnh báo | Hình chiêu phụ nhỏ, có giãn cách |
| Chiêu phụ kích hoạt dây chuyền | Sát thương cộng dồn không giới hạn | Chiêu phụ không tung được chiêu phụ khác và không kích hoạt thẻ Cơ Duyên |
| Mỗi bậc đổi hình và cách đánh là nhiều việc (mười bản cho năm chiêu) | Đợt A kéo dài | Làm thử một chiêu cho người dùng duyệt trước |

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Năm chiêu tiến hóa có đúng bảng trên không? | Đúng, vì mỗi hệ một chiêu |
| Đợt này chen vào đâu so với luyện đan và Kết Đan? | Ngay sau cường hóa đồ |
| Chiêu Q của skin có gắn yếu quyết không? | Không, chỉ E và R |
