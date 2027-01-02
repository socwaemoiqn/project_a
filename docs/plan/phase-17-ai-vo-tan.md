# Phase 17: Ải vô tận

**Mục tiêu:** một đường leo không có điểm cuối, để người đã thắng hết cốt truyện vẫn có mốc mới để vượt.

**Cần có trước:** xong Chương 1. **Cỡ:** lớn.

**Người dùng yêu cầu ngày 2027-01-02:** ải càng lớn quái càng mạnh, cứ 5 ải lưu mốc một lần.

Phase này thay cho mục 7 "Vô tận" của [Phase 6C](phase-06c-choi-lai.md) (trụ theo thời gian trong một ải). Mọi thứ dưới đây ngoài hai dòng yêu cầu trên là đề xuất của Claude. Cùng ngày người dùng đồng ý các gợi ý ở phần review và "Cần chốt"; con số cụ thể vẫn bàn lại khi bắt đầu làm.

## Review của Claude

- Chia thành từng ải đánh số hợp hơn kiểu trụ theo thời gian: người chơi có đích gần, và mốc 5 ải cho chỗ nghỉ tự nhiên.
- Chỗ khó nhất là **mốc lưu giữ cái gì**. Nếu chỉ lưu số ải thì vào lại ở ải 26 với cấp 1 là chết ngay. Nên lưu cả bộ đang có (cấp, kỹ năng, thẻ).
- Ải nên ngắn (khoảng 90 đến 120 giây), để một chặng 5 ải mất chừng 8 đến 10 phút.
- Quái mạnh lên bằng máu và sát thương, không bằng số con, vì sân đã có trần 290 quái.

## Thiết kế đề xuất

| Phần | Đề xuất |
| --- | --- |
| Một ải | 90 đến 120 giây quái thường. Ải thứ 5, 15, 25 kết bằng tinh anh; ải 10, 20, 30 kết bằng boss |
| Trong chặng | Giữ nguyên cấp, kỹ năng và thẻ từ ải này sang ải kế, hồi một phần máu |
| Mốc | Sau ải 5, 10, 15: lưu số ải và bộ đang có. Chọn đi tiếp hoặc về thôn |
| Thua | Quay về mốc gần nhất với đúng bộ lúc lưu, thử lại không giới hạn |
| Khi bộ đã đầy | Bảng lên cấp đổi sang thẻ cộng chỉ số nhỏ |
| Thưởng | Lần đầu tới mỗi mốc thưởng lớn, các lần sau thưởng nhỏ |
| Xếp hạng | Thêm bảng "ải cao nhất" vào bảng xếp hạng đã có |
| Sân | Đổi luân phiên các sân đã có, cứ 5 ải một sân |

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Lưu bộ đang có ở mốc | Tải lại ra bộ khác, hoặc mạnh hơn lúc lưu | Lưu đủ cấp, kỹ năng, dạng tối thượng, thẻ Cơ Duyên, thẻ Nghịch Thiên |
| Cày lại ải thấp lấy tiền | Vỡ kinh tế | Thưởng lớn chỉ một lần cho mỗi mốc |
| Đường độ khó không có trần | Vài mốc đầu quá dễ hoặc tường chắn đột ngột | Đo bằng máy chơi thử khi người dùng đồng ý |
| Bảng xếp hạng | Số do trình duyệt gửi, máy chủ chưa kiểm gian lận | Chấp nhận, hay thêm kiểm tra ở máy chủ |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

- [ ] Khai báo chặng, đường độ khó và thưởng trong `src/data/`, đi qua `DifficultySystem`.
- [ ] Chế độ mới trong `RunFlow`: nối ải, hồi máu, đổi sân qua `LoadingFlow`.
- [ ] Lưu và khôi phục bộ ở mốc, thêm bước nâng cấp bản lưu.
- [ ] Lối vào ở truyền tống trận, bảng chọn mốc, HUD hiện số ải.
- [ ] Bảng xếp hạng ải cao nhất.
- [ ] Đo cân bằng khi người dùng đồng ý, và kiểm tra độ mượt khi chơi lâu.

## Tiêu chí xong

- Thua hoặc tải lại trang ở bất kỳ ải nào đều quay về đúng mốc gần nhất với đúng bộ.
- Thưởng mốc lần đầu không nhận được hai lần.

## Cần chốt

| Câu hỏi | Đã đồng ý ngày 2027-01-02 |
| --- | --- |
| Mốc lưu số ải thôi, hay cả bộ đang có | Cả bộ đang có |
| Thua thì có mất gì không | Không, chỉ quay về mốc |
| Mở khi nào | Sau khi thắng Linh Mạch Cổ Đàm |

## Ghi chú

- Giữ lại ý của 6C: bảng tổng kết hiện các thẻ Cơ Duyên đã gom.
