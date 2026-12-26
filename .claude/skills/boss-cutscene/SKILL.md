---
name: boss-cutscene
description: Quy tắc và các bước làm phim giới thiệu có lồng tiếng cho ải có boss, chiếu một lần khi người chơi vào ải đó lần đầu. Dùng mỗi khi thêm ải có boss, thêm hoặc đổi boss của một ải, viết kịch bản boss, hoặc sửa phim, giọng đọc, phụ đề của boss.
---

# Phim giới thiệu của ải có boss

Người dùng chốt ngày 2026-12-26: **lần đầu vào một ải có boss phải có cutscene kèm lồng tiếng giới thiệu kịch bản.** Ải có boss mà thiếu phim thì chưa được báo là xong.

## Áp dụng cho đâu

- Mọi ải thật có boss, ở mọi chương. Ải Luyện tập và trận ngắn chỉ có tinh anh thì không cần.
- Phim này khác cảnh boss xuất hiện (`BossIntro`, camera lia sang boss lúc boss ra). Phim kể vì sao có trận này, chiếu trước khi vào trận. Ải có boss dùng cả hai.
- Hai ải dùng chung một boss vẫn cần hai phim, vì phim kể chuyện của ải.

## Hiện trạng

Kiểm tra lại trước khi làm, vì mục này có thể đã cũ.

- Mọi phim dùng chung `FilmPlayer.tsx`, dữ liệu ở `films.json` và `films.ts`. Thêm phim cho ải: một mục trong `films.json`, một dòng trong `FILM_FLAGS` và `STAGE_FILMS`, mã đánh dấu trong `STORY_FLAGS`, tên phim ở `films` trong `locale.ts`. Luật chiếu đã có sẵn ở `StoryFlow.startStage`.
- Đã có: Linh Mạch Cổ Đàm (Thanh Mộc Giao Long), đủ tranh và tiếng. Người hoặc vật nằm sát đáy tranh thì dùng `lift` để phụ đề không che. Còn thiếu: Rừng gần thôn (Yêu Lang Vương), Hậu sơn (Cửu U Yêu Vương).

## Luật chiếu

- [ ] Chiếu khi vào ải lần đầu của ô lưu, dù vào từ thôn hay từ bảng Chọn Ải. Thua, chơi lại hay thắng rồi vào lại đều không chiếu nữa.
- [ ] Đánh dấu đã xem khi phim hết hoặc bị bỏ qua, lưu trong ô lưu qua `SaveStore`. Tải lại trang giữa phim thì lần sau chiếu lại.
- [ ] Trong lúc chiếu, ván chưa chạy: đồng hồ, quái và máu đều đứng yên. Tận dụng thời gian này để tải sân.
- [ ] Bấm chuột hoặc Space sang cảnh kế, Esc hoặc nút Bỏ qua để vào trận ngay. Đổi tab thì phim dừng.
- [ ] Xem lại được, cùng chỗ với nút xem lại phim mở đầu.
- [ ] Thiếu ảnh hoặc thiếu tiếng thì phim vẫn chạy với phần còn lại và vẫn vào được trận.

## Nội dung

- 3 tới 5 cảnh, cả phim 20 tới 40 giây. Mỗi cảnh một ảnh và 1 tới 2 câu.
- Trả lời đủ ba câu hỏi: nơi này là đâu, boss là ai và muốn gì, vì sao Vương Lâm phải đánh. Cảnh cuối dẫn thẳng vào trận.
- Không lộ giai đoạn hai, tuyệt kỹ hay phần thưởng của boss.
- Khớp với `docs/plan/cot-truyen.md` và file kịch bản của chương. Trái nhau thì hỏi người dùng.
- Phụ đề đủ `vi` và `en`. Giọng đọc tiếng Việt, đọc đúng từng chữ phụ đề `vi`.

## Các bước

1. Viết kịch bản theo bảng: cảnh, hình thấy gì, lời đọc, hướng trôi của hình. **Đưa người dùng duyệt trước khi làm ảnh và tiếng.**
2. Viết prompt vẽ từng cảnh vào `.prompt/`, khổ 16:9, cùng nét với các ảnh trong `public/assets/story/`, chừa một phần ba dưới cho phụ đề. Người dùng tạo ảnh. Trong lúc chờ thì dùng ảnh có sẵn và nói rõ đó là ảnh tạm.
3. Xử lý ảnh bằng `node scripts/build-story-art.mjs scene …`, ra webp trong `public/assets/story/`.
4. Khai báo cảnh trong `films.json` theo khuôn `FilmScene`, rồi gắn với mã của ải ở `STAGE_FILMS`.
5. Tạo giọng đọc bằng `scripts/voice/generate_film_voices.py <mã phim>`, script tự ghi `seconds`. Giọng edge-tts chỉ hợp để thử, trước khi phát hành phải thay bằng giọng có giấy phép hoặc giọng thu thật.
6. Phát tiếng qua `AudioSFX.playVoice` loại `story`, để nhạc tự hạ và không có hai giọng cùng lúc.

## Kiểm tra

- [ ] Ô lưu mới: vào ải lần đầu có phim, vào lần hai không có. Tải lại trang rồi vào lại vẫn không có.
- [ ] Bỏ qua ở cảnh đầu và cảnh cuối đều vào trận bình thường, giọng tắt ngay, đồng hồ bắt đầu từ 0.
- [ ] Mỗi cảnh đủ dài để đọc xong, chữ và tiếng khớp nhau, đúng cả VI và EN.
- [ ] Xoá tạm một file tiếng: phim vẫn chạy hết.
- [ ] `npx tsc --noEmit`, `npm run build`, rồi mở game cho người dùng xem phim.
