# Phase 18: Thông Thiên Tháp

**Mục tiêu:** một chuỗi thử thách boss thuần, đo xem người chơi mạnh và giỏi tới đâu.

**Cần có trước:** xong Chương 1. **Cỡ:** vừa.

**Người dùng yêu cầu ngày 2027-01-02:** mỗi tầng một boss.

Mọi thứ dưới đây ngoài dòng yêu cầu trên là đề xuất của Claude. Cùng ngày người dùng đồng ý các gợi ý ở phần review và "Cần chốt"; con số cụ thể vẫn bàn lại khi bắt đầu làm.

## Review của Claude

- Ý này tốn ít công mà đáng, vì game đã có bảy boss đủ đòn: Yêu Lang Vương, Triệu Khôi, Cửu U Yêu Vương, Thanh Mộc Giao Long, Đằng Lệ, Thôn Hồn Thú, Đằng Hoá Nguyên.
- Bảy boss không đủ cho tháp nhiều tầng. Nên lặp vòng, mỗi vòng boss mạnh hơn và thêm một đặc tính (ví dụ kháng một hệ, hút máu, hai lần tuyệt kỹ).
- Tầng chỉ có boss thì không có quái để lên cấp, nên **phải quyết người chơi mang gì vào**.
- Nên khác hẳn [ải vô tận](phase-17-ai-vo-tan.md): vô tận thử sức bền của một bộ, tháp thử kỹ năng đánh boss và sức mạnh vĩnh viễn.

## Thiết kế đề xuất

| Phần | Đề xuất |
| --- | --- |
| Số tầng đợt đầu | 30, thêm tầng chỉ bằng dữ liệu |
| Boss | Lặp vòng các boss đã có. Boss Chương 2 chỉ ra ở tầng mà người chơi đã thắng nó trong cốt truyện |
| Mang vào | Chiêu Q, E, R và 4 kỹ năng thường ở cấp cố định theo tầng, thêm 3 thẻ Cơ Duyên chọn trước trận |
| Tiến trình | Giữ vĩnh viễn, qua tầng nào mở tầng kế, không leo lại từ đầu |
| Thưởng | Mỗi tầng một lần. Cứ 10 tầng có thưởng hiếm: danh hiệu, hào quang hoặc skin |
| Xếp hạng | Thêm bảng "tầng cao nhất" |

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Boss được cân cho trận có quái và lên cấp | Đánh tay đôi thì quá dễ hoặc quá lâu | Máu riêng cho tháp, đo khi người dùng đồng ý |
| Boss rồng cần sân và đường bay riêng | Lỗi va chạm khi đặt vào sân khác | Mỗi tầng dùng sân gốc của boss |
| Đặc tính thêm cho boss | Có tổ hợp không né được | Bắt đầu với vài đặc tính, cấm cặp xấu |
| Luật "ải có boss phải có phim lồng tiếng" | Tháp chưa được coi là xong | Một phim ngắn giới thiệu tháp, không làm phim cho từng tầng |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

- [ ] Khai báo tầng (boss, hệ số, đặc tính, thưởng) trong `src/data/`.
- [ ] Màn chọn bộ trước trận tháp.
- [ ] Chế độ trận chỉ có boss, đặc tính boss đi qua dữ liệu, không hỏi mã boss.
- [ ] Bảng tháp, mở bằng một vật trong thôn; lưu tầng đã qua.
- [ ] Phim giới thiệu tháp (skill `boss-cutscene`).
- [ ] Bảng xếp hạng tầng cao nhất.
- [ ] Đo cân bằng khi người dùng đồng ý.

## Tiêu chí xong

- Thêm một tầng chỉ bằng dữ liệu.
- Thưởng mỗi tầng chỉ nhận được một lần, tải lại trang vẫn đúng.

## Cần chốt

| Câu hỏi | Đã đồng ý ngày 2027-01-02 |
| --- | --- |
| Mang gì vào trận | Bộ chọn trước như bảng trên |
| Có giới hạn số lần thử mỗi ngày không | Không |
| Thua thì sao | Đánh lại đúng tầng đó |
