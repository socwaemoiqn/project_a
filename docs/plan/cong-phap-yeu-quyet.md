# Mảnh công pháp và Yếu quyết

**Trạng thái:** đã vào kế hoạch ngày 2026-12-30, chưa làm. Chỉ bắt đầu khi người dùng bảo.

**Mục tiêu:** thêm mục tiêu cày dài hạn, và cho người chơi lý do nâng nhiều hệ khi quái Chương 2 có kháng hệ.

**Làm sau:** đợt cường hóa đồ ([chuong-2-dot.md](chuong-2-dot.md), đợt 2). Trong file này, mảnh công pháp làm trước, yếu quyết làm sau.

## Người dùng đã chốt

- Đánh quái rơi mảnh công pháp, dùng để tiến hóa các chiêu ngũ hành căn bản.
- **Tiến hóa giữ vĩnh viễn,** không chỉ trong một trận.
- Chiêu được gắn yếu quyết: chiêu phụ có tỉ lệ phần trăm tung ra khi dùng chiêu ở phím E hoặc R.

## Đợt A: mảnh công pháp

Số liệu là ước lượng, chưa đo.

- Mảnh chia theo năm hệ. Tinh anh rơi ít, boss rơi chắc chắn, bảng treo thưởng ở Phường thị cũng cho.
- Mỗi chiêu tiến hóa hai bậc: 30 mảnh rồi 80 mảnh.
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

- [ ] Thảo luận rủi ro và chốt mục "Cần chốt".
- [ ] Vật phẩm mảnh theo hệ: rơi, nhặt, lưu vào ô lưu (thêm bước nâng cấp bản lưu), ghi qua `SaveStore.transact`.
- [ ] Màn hình xem số mảnh và tiến hóa chiêu.
- [ ] Hai bậc tiến hóa cho từng chiêu, mỗi bậc có hình và cách đánh riêng. Có thể chia nhỏ: làm thử một chiêu trước.
- [ ] Tình huống Phòng thử, mục Trainer để thêm mảnh.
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
