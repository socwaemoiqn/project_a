# Phase 8B: Bản nhỏ của Chương 1

**Mục tiêu:** chơi thử một lát cốt truyện khoảng 15 phút, để biết hướng này có vui không trước khi làm trang bị, nhiệm vụ và shop.

**Cần có trước:** Phase 8 (dựng sân từ dữ liệu, chọn map, loading). **Cỡ:** vừa.

**Phạm vi:** một góc thôn, 1 NPC, 1 map, vài đoạn thoại. Không có shop, nhiệm vụ hay trang bị.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Làm quá tay so với mục đích thử | Mất công cho phần có thể bị bỏ | Phạm vi nhỏ nhất đủ trả lời ba câu hỏi ở cuối phase |
| Chế độ thôn thêm một trạng thái vào vòng chơi | Kỹ năng, đồng hồ hoặc quái vẫn chạy trong thôn | Hệ thống nào dừng, hệ thống nào chạy tiếp |
| Kịch bản viết theo trí nhớ | Sai so với truyện | Người dùng soát kịch bản trước khi viết code |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

- [ ] Người dùng soát phần Chương 1 trong [cot-truyen.md](cot-truyen.md) và duyệt kịch bản ngắn.
- [ ] Một góc thôn nhỏ, đi lại được, không có quái và không có HUD chiến đấu.
- [ ] Một NPC đứng yên. Lại gần thì hiện gợi ý, bấm F hoặc chạm nút để nói chuyện.
- [ ] Khung thoại đơn giản: tên, câu, bấm để qua câu, nút bỏ qua. Thoại nằm trong file dữ liệu, đủ tiếng Việt và tiếng Anh.
- [ ] Cổng thôn dẫn tới map rừng của Phase 8, dùng boss sẵn có.
- [ ] Về thôn sau khi thắng hoặc thua. NPC nói câu khác nhau theo kết quả.
- [ ] Lưu những đoạn đã xem.

## Tiêu chí xong

- Chơi liền một vòng: thôn, nói chuyện, đánh, về thôn, nghe câu mới.
- Người dùng chơi thử và trả lời ba câu dưới đây.

## Quyết định sau khi chơi thử

- [ ] Đi lại trong thôn có vui không, hay chỉ làm chậm việc vào trận?
- [ ] Thoại nên dài hay ngắn?
- [ ] Đi tiếp Phase 9A đến 12 như kế hoạch, thu nhỏ phần thôn, hay đổi hướng?

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| NPC đầu tiên là ai | Người giao nhiệm vụ trong thôn, vì xuất hiện trước khi gặp Tư Đồ Nam |

## Backlog của phase

- Chân dung NPC và chữ chạy, để Phase 10.

## Ghi chú

- Code viết ở đây được Phase 10 mở rộng tiếp, nên giữ đúng kiến trúc. Chỉ nội dung là tạm.
