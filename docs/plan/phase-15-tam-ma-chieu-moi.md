# Phase 15: Tâm ma và chiêu mới

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** chiêu đã tách theo dữ liệu và Tâm ma đã dùng chiêu của người chơi. Việc Tâm ma dùng kỹ năng thường đã bỏ. Chiêu mới và hào quang theo cảnh giới gộp vào đợt Kết Đan ([chuong-2-dot.md](chuong-2-dot.md), đợt 4). Phần "Thiết kế" chỉ còn để tra.

**Mục tiêu:** Tâm ma đánh bằng chính kỹ năng của người chơi, và cảnh giới mới cho cách chơi mới chứ không chỉ thêm chỉ số.

**Cần có trước:** Phase 9A (độ kiếp và bản đầu của Tâm ma), Phase 12 (Chương 1). Không phụ thuộc Phase 13 và 14. **Cỡ:** lớn.

> **Đổi ngày 2026-12-26:** bản đầu của Tâm ma, với khoảng 4 đòn riêng, chuyển lên [Phase 9A](phase-09a-tien-tu-luyen.md), mục "Độ kiếp và đột phá". Ở đây chỉ còn phần Tâm ma đánh bằng kỹ năng của người chơi.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Mỗi kiểu kỹ năng cần một bản cho địch | Phần tốn công nhất trong các phase cũ 9 và 11 | Số kiểu làm đợt đầu, kiểu nào thay tạm |
| Tâm ma chặn đường đột phá | Người chơi kẹt hẳn ở một trận | Có giảm độ khó sau vài lần thua không |
| Tách chiêu ra dữ liệu đụng tới nhân vật và animation | Hỏng chiêu đang chạy, đòn đã huỷ vẫn trúng | Làm mục 1 và 2 thành hai đợt riêng |
| Né được từng đòn chưa chắc trận đã hay | Tốn công mà người chơi không thích | Làm bản thử một kiểu đòn cho người dùng chơi trước |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Chiêu theo cảnh giới
- [x] Tách chiêu theo kiểu giống kỹ năng ở Phase 5B, để chiêu mới là dữ liệu và nhân vật đổi được chiêu. Đã chuyển lên [Phase 6B](phase-06b-kho-ky-nang.md), ở đây chỉ làm phần còn thiếu.
- [ ] Đột phá mở chiêu mới. Vùng mới do cốt truyện mở, không do cảnh giới. Đây là một cách mở của kho kỹ năng.
- [ ] Đổi hiệu ứng quanh nhân vật theo cảnh giới.

### 2. Tâm ma
- ~~Nâng trận Tâm ma của Phase 9A: ngoài bốn đòn riêng, Tâm ma dùng thêm bộ kỹ năng của ván thắng gần nhất. Lưu bộ kỹ năng này vào bản lưu. Phần dùng chiêu E, R và chiêu đã mở làm từ 0.120.0; kỹ năng thường chưa làm.~~ (bỏ ngày 2027-01-02)
- ~~Kỹ năng của Tâm ma phải có cảnh báo và né được, nên cần phiên bản dành cho địch chứ không dùng thẳng sát thương của người chơi. Làm theo bốn quy tắc ở phần thiết kế.~~ (bỏ ngày 2027-01-02)
- ~~Chưa thắng ván nào thì Tâm ma chỉ dùng bốn đòn riêng của bản ở Phase 9A. Từ bản 0.85.0 không còn kỹ năng khởi đầu.~~ (bỏ ngày 2027-01-02)
- ~~Máy chơi thử đánh riêng từng kiểu đòn của Tâm ma, báo kiểu nào không né được hoặc quá dễ.~~ (bỏ ngày 2027-01-02)

## Thiết kế: cân Tâm ma theo kiểu đòn

Người dùng duyệt ngày 2026-12-24. Mục đích là thêm nhiều kỹ năng về sau mà không phải cân lại Tâm ma từ đầu.

1. **Không lấy sát thương từ kỹ năng của người chơi.** Mỗi kiểu đòn trừ một phần máu tối đa của người chơi, ví dụ 15%, khai báo trong dữ liệu. Tăng sức mạnh kỹ năng không làm Tâm ma mạnh theo.
2. **Cấp kỹ năng chỉ làm đòn trông dữ hơn trong giới hạn**, ví dụ thêm vài thanh kiếm. Mỗi kiểu có mức tối đa về số lượng và bán kính, và luôn chừa khe để né.
3. **Các đòn thay phiên nhau.** Tâm ma không tung nhiều đòn cùng lúc, nên không phải cân mọi cách ghép kỹ năng.
4. **Máy chơi thử đo từng kiểu đòn**, không đo từng kỹ năng.

Khi thêm kỹ năng mới:

| Trường hợp | Việc cho Tâm ma |
| --- | --- |
| Cùng kiểu đã có | Dùng lại kiểu đòn đó, chỉ đổi màu và hình |
| Kiểu hoàn toàn mới | Viết một bản cho địch, rồi đo bằng máy chơi thử |
| Kiểu mới chưa có bản cho địch | Tạm thay bằng Ngự Kiếm Thuật. Khai báo rõ trong dữ liệu, không để rơi vào nhánh mặc định âm thầm |

## Tiêu chí xong

- Mọi đòn của Tâm ma đều né hoặc đỡ được, với mọi kiểu kỹ năng.
- Tăng gấp ba sát thương của một kỹ năng thì sát thương của Tâm ma không đổi.
- Thua Tâm ma thì thử lại được, không mất gì.
- Thêm một chiêu thuộc kiểu có sẵn chỉ bằng dữ liệu.
- Người đã đột phá Trúc Cơ trước phase này vẫn giữ cảnh giới, không phải đánh lại.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Làm bản cho địch của bao nhiêu kiểu kỹ năng | Mỗi kiểu hoạt động ở Phase 5B một bản, không làm riêng từng kỹ năng. Bắt đầu với ba kiểu của Ngự Kiếm Thuật, Thanh Liên Trận và Thiên Lôi Phù. Hộ Thân Kiếm Trận và Phong Hoả Luân tạm thay bằng Ngự Kiếm Thuật |
| Bản này dùng cho lần độ kiếp nào | Từ lần đột phá sau Trúc Cơ. Trúc Cơ giữ bản bốn đòn của Phase 9A, để phẩm đã đạt vẫn công bằng |

## Backlog của phase

- Đánh lại Tâm ma để thử sức.

## Ghi chú

- Bát Hoang Lục Hợp, Duy Ngã Độc Tôn đã làm ở bản 0.25.0 và đang mở sẵn cho mọi nhân vật. Làm mục 1 thì hỏi người dùng có khoá nó theo cảnh giới không.
- Tâm ma giống người chơi về cách đánh, không mạnh đúng bằng người chơi. Nhờ vậy bộ kỹ năng mạnh không bị phạt.
- Con số 15% là ví dụ, chốt lại bằng máy chơi thử. Trận có hay không thì phải chơi thử bằng tay.
- Đây là phần đắt nhất trong các phase cũ 9 và 11. Làm sau khi có nhiều kỹ năng thì trận này mới hay.
- Mục 1 và 2 tách được thành hai branch.
