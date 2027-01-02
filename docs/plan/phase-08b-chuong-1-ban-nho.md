# Phase 8B: Bản nhỏ của Chương 1

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong. Người dùng đã đi tiếp theo kế hoạch nên ba câu hỏi cuối file được khép lại.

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

- [x] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

### Quyết định ngày 2026-12-25

- **NPC đầu tiên là cha của Vương Lâm**, thay cho người giao nhiệm vụ. Thoại có tình cảm hơn và hợp lúc nhân vật rời nhà.
- **Lối vào riêng:** menu thêm nút Cốt truyện. Nút Bắt đầu và bảng Chọn Ải giữ nguyên, nên bỏ phần này đi cũng không hỏng gì.
- **Trong thôn** chỉ đi lại, lướt và nói chuyện. Quái, kỹ năng, XP và đồng hồ đứng yên.
- **Đi ra cổng thôn** thì vào thẳng Rừng gần thôn. Thắng hoặc thua thì nút chính ở bảng tổng kết là Về thôn.
- **Thôn thật to**, 64 x 64 (`halfSize` 32), dựng bằng Blender theo ảnh người dùng gửi, chừa chỗ cho nhiều NPC, nhà cửa và cổng vào bí cảnh. Đợt này chỉ người cha nói chuyện được và chỉ cổng bắc đi được; chợ, lò rèn, tiệm thuốc, cổng đá phong ấn mới có hình.
- **Người cha** tên Vương Thiên Thủy, dùng bảng dáng và chân dung người dùng tạo.
- **Giọng nói:** mỗi lúc một giọng. Thoại cốt truyện ngắt giọng khác, tiếng hô chiêu phải cách giọng trước 2,5 giây và nhường khi có giọng khác. Có thoại thì nhạc nền còn 30%, nói xong trở lại 100%. Cài đặt có thanh Giọng nói riêng.
- **Lồng tiếng phim** bằng edge-tts, giọng `vi-VN-NamMinhNeural`. Bản tiếng Anh nghe giọng Việt với phụ đề Anh. edge-tts chỉ hợp để thử, trước khi phát hành nên thay bằng dịch vụ có giấy phép rõ hoặc giọng thật.

Kịch bản, lời viết mới:

| Lúc | Lời thoại |
| --- | --- |
| Lần đầu | **Cha:** Thiết Trụ, dậy sớm thế con? Tứ thúc đã xin cho con một suất dự tuyển ở Hằng Nhạc phái rồi. |
| | **Vương Lâm:** Con sẽ không để cha mẹ thất vọng. |
| | **Cha:** Đường lên núi phải qua rừng. Mấy đêm nay bầy sói không tru tiếng nào, lạ lắm. |
| | **Vương Lâm:** Để con đi xem thử. |
| | **Cha:** Không qua được thì quay về. Nhà mình không thiếu bát cơm của con. |
| Nói lại trước khi đi | **Cha:** Cổng thôn ở phía trên kia. Cẩn thận nghe con. |
| Về sau khi thua | **Cha:** Về được là tốt rồi. Ngồi xuống, để cha xem vết thương. |
| | **Vương Lâm:** Con chưa chịu thua đâu. |
| | **Cha:** Con đầu đàn hay lao thẳng. Đợi nó lao rồi hãy né sang bên. |
| Về sau khi thắng | **Cha:** Cả thôn nghe tiếng nó gục. Đường lên núi thông rồi. |
| | **Vương Lâm:** Vậy con đi đây, thưa cha. |
| | **Cha:** Đi đi. Nhớ viết thư cho mẹ con. |
| Nói lại sau khi thắng | **Cha:** Nghe nói hậu sơn của môn phái cũng không yên. Giữ mình nhé con. |

**Phim mở đầu** (người dùng yêu cầu ngày 2026-12-25): năm cảnh, mỗi cảnh dài bằng giọng đọc cộng hơn một giây, chạy một lần khi bấm Cốt truyện lần đầu. Bấm để qua cảnh, có nút bỏ qua hẳn và chỗ xem lại ở menu. Mỗi cảnh là một ảnh người dùng tạo, trôi và phóng chậm. Hết cảnh 5 thì tối lại, rồi trời sáng dần trong thôn. Lời dẫn đầy đủ nằm ở `src/data/prologue.json`.

| Cảnh | Hình | Câu dẫn |
| --- | --- | --- |
| 1 | Núi trong biển mây, một bóng người cưỡi kiếm bay ngang | Thế gian có người tu tiên, cưỡi kiếm vượt mây, sống qua ngàn năm. Với phàm nhân, họ chỉ là một vệt sáng cuối trời. |
| 2 | Thôn nhỏ dưới chân núi, khói bếp | Triệu quốc, một ngôi làng nép dưới chân núi. Ở đây, chuyện tiên nhân chỉ để kể bên bếp lửa. |
| 3 | Thiếu niên đọc sách bên đèn dầu | Vương Lâm lớn lên trong thôn ấy, đêm đêm đọc sách bên ngọn đèn dầu. Cha mẹ chỉ mong cậu có ngày bước ra khỏi ngọn núi này. |
| 4 | Ba bóng người bên bàn, cửa mở ra ngoài trời tối | Một tối, Tứ thúc mang về một tin: Hằng Nhạc phái đang tuyển đệ tử. Đêm đó, đèn trong nhà không tắt. |
| 5 | Rừng đêm, những đôi mắt đỏ, xa xa là đỉnh núi có ánh đèn | Đường lên núi phải đi qua khu rừng sau thôn. Và đêm nay, bầy sói không tru. |

Đã đối chiếu được trên mạng: tên gọi ở nhà của Vương Lâm (Tie Zhu, Thiết Trụ), có cha và Tứ thúc trong chương 1. Chưa đối chiếu được: ai xin suất dự tuyển, và việc phải đi qua rừng là chi tiết của riêng game.

## Checklist theo thứ tự

- [x] Người dùng soát phần Chương 1 trong [cot-truyen.md](cot-truyen.md) và duyệt kịch bản ngắn.
- [x] Thôn, đi lại được, không có quái và không có HUD chiến đấu.
- [x] Một NPC đứng yên. Lại gần thì hiện gợi ý, bấm F hoặc chạm nút để nói chuyện.
- [x] Khung thoại đơn giản: tên, câu, bấm để qua câu, nút bỏ qua. Thoại nằm trong file dữ liệu, đủ tiếng Việt và tiếng Anh.
- [x] Cổng thôn dẫn tới map rừng của Phase 8, dùng boss sẵn có.
- [x] Về thôn sau khi thắng hoặc thua. NPC nói câu khác nhau theo kết quả.
- [x] Lưu những đoạn đã xem.
- [x] Phim mở đầu năm cảnh có lồng tiếng, và luật giọng nói cùng nhạc nền.

## Tiêu chí xong

- Chơi liền một vòng: thôn, nói chuyện, đánh, về thôn, nghe câu mới.
- Người dùng chơi thử và trả lời ba câu dưới đây.

## Quyết định sau khi chơi thử

- ~~Đi lại trong thôn có vui không, hay chỉ làm chậm việc vào trận?~~ (đã khép)
- ~~Thoại nên dài hay ngắn?~~ (đã khép)
- ~~Đi tiếp Phase 9A đến 12 như kế hoạch, thu nhỏ phần thôn, hay đổi hướng?~~ (đã khép)

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| NPC đầu tiên là ai | Đã chốt: cha của Vương Lâm |

## Backlog của phase

- Chữ chạy trong khung thoại, để Phase 10.
- Giọng của cha, của boss và tiếng hô chiêu: luật phát đã có sẵn, chưa có file tiếng.
- Truyền tống trận ở giữa thôn để đi các ải sau. Từ bản 0.83.2, thắng Rừng rồi thì cổng thôn khoá hẳn (người dùng quyết ngày 2026-12-26), nên tạm thời lên Hậu sơn bằng bảng Chọn Ải.
- Ảnh phim còn dấu ngôi sao của Gemini ở góc.

## Ghi chú

- Code viết ở đây được Phase 10 mở rộng tiếp, nên giữ đúng kiến trúc. Chỉ nội dung là tạm.
