# Phase 13: Rèn và Đổ thạch

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** **bỏ cả phase.** Cường hóa trang bị đã làm theo cách khác (Huyền Tinh, 0.203.0). Giữ file để tra.

**Mục tiêu:** trang bị thừa có ích, và người chơi có một trò may rủi công bằng để tiêu tiền.

**Cần có trước:** Phase 11 (shop), Phase 12 (Chương 1 đã chơi trọn). Không phụ thuộc Phase 14 và 15. **Cỡ:** lớn.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Xác suất và giá của Đổ thạch | Luôn có lời thành máy in tiền, hoặc luôn lỗ nên không ai chơi | Tỉ lệ hoàn tiền trung bình mong muốn, chạy mô phỏng trước khi làm giao diện |
| Cảm giác cờ bạc | Người chơi thấy buộc phải cắt đá | Loại phần thưởng, và mức bảo hiểm |
| Cường hoá thêm một lớp sức mạnh | Phải đo lại mọi map | Lấy phần nào từ trần sức mạnh |


## Checklist theo thứ tự

### 1. Thợ rèn
- ~~Nguyên liệu chung: có từ phân giải trang bị và từ đá vỡ trong Đổ thạch, dùng để cường hoá. Nguyên liệu riêng của từng map là việc của Phase 14.~~ (bỏ ngày 2027-01-02)
- ~~Phân giải trang bị thừa thành nguyên liệu.~~ (bỏ ngày 2027-01-02)
- ~~Cường hoá trang bị bằng tiền và nguyên liệu. Hiện rõ chỉ số trước và sau. Mức tăng nằm trong phần trang bị của trần sức mạnh ở Phase 9A.~~ (bỏ ngày 2027-01-02)
- ~~Bốc lại một dòng thuộc tính.~~ (bỏ ngày 2027-01-02)

### 2. Đổ thạch
- ~~Mua khối đá thô bằng tiền. Có vài loại đá, giá và bảng thưởng khác nhau, khai báo trong dữ liệu.~~ (bỏ ngày 2027-01-02)
- ~~Cắt từng lớp, tối đa 4 lớp. Mỗi lớp lộ dấu hiệu: ánh sáng, vết nứt hoặc linh khí.~~ (bỏ ngày 2027-01-02)
- ~~Sau mỗi lớp, người chơi chọn dừng để lấy đồ, hoặc cắt tiếp để được đồ quý hơn nhưng đá có thể vỡ. Đá vỡ vẫn cho một ít nguyên liệu.~~ (bỏ ngày 2027-01-02)
- ~~Dấu hiệu phải nói thật về tỉ lệ, để người chơi giỏi dần lên. Màn hình ghi rõ tỉ lệ vỡ của lần cắt kế tiếp, lấy từ cùng dữ liệu với tỉ lệ thật.~~ (bỏ ngày 2027-01-02)
- ~~Bảo hiểm: quá số khối nhất định mà chưa được đồ hiếm thì khối kế tiếp chắc chắn có. Hiện số khối còn lại. Thêm phần này vào bộ bốc thưởng của Phase 9B.~~ (bỏ ngày 2027-01-02)
- ~~Kết quả của khối đá chốt lúc mua và ghi vào bản lưu, nên tải lại trang không đổi được.~~ (bỏ ngày 2027-01-02)
- ~~Phần thưởng ưu tiên thứ mở ra cách chơi mới. Không chơi Đổ thạch vẫn qua được cốt truyện.~~ (bỏ ngày 2027-01-02)
- ~~Hiệu ứng cắt bỏ qua được.~~ (bỏ ngày 2027-01-02)

### 3. Cân bằng
- ~~Chạy thử Đổ thạch hàng chục nghìn lần bằng script, so tỉ lệ thật với tỉ lệ hiển thị và kiểm tra bán đồ ra không lời.~~ (bỏ ngày 2027-01-02)

## Tiêu chí xong

- Tải lại trang ở mọi bước cắt đá vẫn ra cùng một kết quả.
- Mua, cường hoá, phân giải rồi bán theo thứ tự nào cũng không lời.
- Cập nhật bảng thu chi của Phase 11 và đo lại các map với trang bị đã cường hoá.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Cường hoá có thất bại không | Không. Người chơi đã phải tốn công kiếm nguyên liệu |
| Ai làm thợ rèn và ai bán đá | Thương nhân, để không phải thêm NPC cho thôn của Chương 1 |

## Backlog của phase

- Chưa có.

## Ghi chú

- Luật chung về gacha nằm trong [backlog.md](backlog.md).
- Hai mục tách được thành hai branch. Làm thợ rèn trước, vì Đổ thạch trả nguyên liệu khi đá vỡ.
