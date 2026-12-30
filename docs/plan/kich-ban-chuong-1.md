# Kịch bản Chương 1 và ải Linh Mạch Cổ Đàm

Viết ngày 2026-12-26 theo yêu cầu của người dùng: có kịch bản và sân riêng cho Thanh Mộc Giao Long, và mỗi chương có rất nhiều trận đấu.

> **Người dùng duyệt ngày 2026-12-26. Đủ 8 ải đã vào game.** Phim giới thiệu boss có kịch bản riêng và vẫn cần duyệt trước khi làm hình. Con số chốt lại sau khi đo bằng máy chơi thử. Chi tiết về rồng là của riêng game, không lấy từ truyện.

## Danh sách ải của Chương 1

Tám ải dùng bốn sân, để có nhiều trận mà không phải dựng tám sân. Hai ải chung một sân khác nhau ở giờ trong ngày, chỗ đặt vật, loại quái và boss.

**Sửa ngày 2026-12-29 (người dùng duyệt):** ải nhỏ dài 5 phút, cấp tối đa 15; ải 4 có thêm boss người **Triệu Khôi**; ải 3 đổi thành "Khảo hạch sơn môn". Đợt 1 là ải 2, 5, 7 (đã code ở 0.144.0), đợt 2 là ải 3 và 4.

| # | Ải | Sân | Phút | Trùm cuối ải | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| 1 | Rừng gần thôn | Rừng | 5 | Yêu Lang Vương | Đã có |
| 2 | Đường núi trong đêm | Rừng, ban đêm | 5 | Tinh anh Độc Chu Vương | Đã có (0.144.0) |
| 3 | Khảo hạch sơn môn | Sơn môn, ngày | 5 | Đệ tử chấp pháp | Đã có (0.145.0), hình từ 0.145.1 |
| 4 | Ngoại môn dậy sóng | Sơn môn, chiều tối | 5 | **Boss Triệu Khôi** | Đã có (0.145.0), hình từ 0.145.1, giọng phim tạm bằng edge-tts |
| 5 | Lối vào hậu sơn | Hậu sơn, ban đêm | 5 | Tinh anh Thạch Ma Vương | Đã có (0.144.0) |
| 6 | Hậu sơn | Hậu sơn | 8 | Cửu U Yêu Vương | Đã có |
| 7 | Khe Linh Mạch | Cổ Đàm, nước còn lặng | 8 | Tinh anh U Hồn Vương | Đã có (0.144.0) |
| 8 | **Linh Mạch Cổ Đàm** | Cổ Đàm, giông tới | 8 | **Thanh Mộc Giao Long** | Đã có |

- Ải 2, 5, 7 là **trận ngắn** (ải 2, 5 dài 5 phút, ải 7 dài 8 phút): hết giờ thì tinh anh cuối ra, hạ nó là thắng. Không có boss nên không cần phim (`finale` trong `STAGES`).
- Thứ tự mở: Rừng gần thôn, Đường núi, Lối vào hậu sơn, Hậu sơn, Khe Linh Mạch, Cổ Đàm. Ô lưu cũ đã mở Hậu sơn hoặc Cổ Đàm thì vẫn mở.
- Các chương sau theo cùng khuôn: 8 đến 10 ải, 3 đến 4 sân, 2 đến 3 boss, còn lại là trận ngắn.
- Thứ tự làm: ải 8 trước, rồi 2, 5, 7 vì không cần hình mới, cuối cùng là 3 và 4.

## Triệu Khôi (đợt 2)

Sư huynh ngoại môn, lén bóc trấn phù ở hậu sơn để hút linh khí tu luyện. Vì thế phong ấn nứt, Cửu U Yêu Vương thoát ra, rồi yêu khí làm Giao Long tỉnh giấc. Hắn muốn cướp viên châu, thua thì bỏ chạy, để dành cho chương sau. Phim 4 cảnh, cách đánh và lời thoại của ải 3, 4 ở [bản kịch bản đầy đủ](https://claude.ai/artifact/WkbuqGbg2WBiBuaX45L8C8).

### Nâng cấp boss (duyệt ngày 2026-12-29)

- [x] Đợt 1 (0.152.0): máu gốc 12000, sát thương tăng 50%, hình riêng cho đòn kiếm (`art: 'sword'`): phi kiếm, mưa kiếm cắm đất, vệt kiếm khi đâm lao.
- [x] Đợt 2 (0.153.0): ba giai đoạn (66%, 33%), dịch chuyển chém hai nhát có tàn ảnh, Kiếm Trận (0.155.0 thay bằng Thất Tinh Kiếm Trận). Giai đoạn ba tạm thêm toả kiếm, chờ đợt 3.
- [x] Đợt 3 (0.154.0): trấn phù nhập thể dưới 33% máu, Cự Kiếm Khai Sơn ba nhát để khe lửa rồi kiệt sức 2,5 giây, đạp kiếm ra sân và ngự kiếm bỏ chạy.
- [x] Ảnh vẽ cho đợt 3 (0.154.1): 8 dáng nhập thể, phi kiếm, cự kiếm, trấn phù.

## Lời thoại ải ngắn (đợt 1)

Mỗi đoạn chỉ một lần cho mỗi ô lưu. Câu trong trận không dừng trận. Chữ trong game ở `DIALOGUES` và `BATTLE_LINES` của `src/data/story.ts`.

| Ải | Trước trận | Vào ải | Tinh anh cuối ra | Thắng |
| --- | --- | --- | --- | --- |
| 2 | **Đệ tử chấp sự:** Người mới thì đi tuần đường núi. Ba đêm rồi, người đi trước chưa ai dám quay lại đó. | **Vương Lâm:** Tơ nhện giăng kín lối. | **Tư Đồ Nam:** Con nhện kia ăn linh khí rò từ trên núi nên mới to thế. | **Vương Lâm:** Linh khí rò từ đâu? **Tư Đồ Nam:** Phía hậu sơn. Lên được trên đó đã rồi tính. |
| 5 | **Tư Đồ Nam:** Cổng phong ấn mở toang. Kẻ nào đó bóc mất trấn phù rồi. | | **Vương Lâm:** Đá... đang đứng dậy. | **Tư Đồ Nam:** Nó chỉ là kẻ gác cửa. Thứ phá phong ấn còn ở trong. |
| 7 | Đoạn `situ_omen` đã có | **Vương Lâm:** Yêu khí chảy theo khe đá xuống dưới. | **Tư Đồ Nam:** Hồn của đám yêu thú chết theo Yêu Vương. Đừng để chúng xuống tới đầm. | **Vương Lâm:** Muộn rồi. Nước bắt đầu chảy ngược. |

Từ 0.145.0 câu trước trận của ải 5 là "Thằng nhãi kia bóc mất trấn phù rồi". Prompt vẽ ảnh: `.prompt/create-chuong1-dot2.md`.

## Vì sao rồng thức dậy

Dưới hậu sơn có một linh mạch, nơi Thanh Mộc Giao Long ngủ đã nghìn năm. Phong ấn Cửu U dựng trên chính linh mạch đó. Cửu U Yêu Vương phá phong ấn, yêu khí ngấm xuống nước, và rồng tỉnh dậy trong cơn điên. Người chơi hạ Yêu Vương ở ải 6, rồi mới biết chuyện chưa xong.

Rồng không phải kẻ ác. Hạ rồng là giúp nó thoát yêu khí, và nó trao lại một phần sức mạnh: Giáng Long Chưởng.

## Lời thoại

Mỗi câu đủ ngắn để đọc trong lúc đánh. Câu của rồng hiện trong trận, không dừng trận.

| Lúc | Lời thoại |
| --- | --- |
| Trong thôn, sau khi thắng Hậu sơn | **Tư Đồ Nam:** Tiểu tử, ngươi có nghe thấy không? Dưới núi có thứ gì đang thở. |
| | **Vương Lâm:** Yêu Vương đã chết rồi mà. |
| | **Tư Đồ Nam:** Nó chết, nhưng yêu khí của nó đã ngấm xuống linh mạch. Thứ ngủ dưới đó sắp tỉnh. |
| | **Vương Lâm:** Là thứ gì? |
| | **Tư Đồ Nam:** Một con giao long. Lão phu ngày trước gặp nó cũng phải đi đường vòng. |
| Vào ải 8 | **Vương Lâm:** Nước trong đầm đang chảy ngược. |
| Cảnh rồng xuất hiện | **Giao Long:** Nghìn năm yên giấc... kẻ nào mang mùi máu tới đây? |
| Còn nửa máu, nổi giận | **Giao Long:** Đau... Yêu khí trong máu ta... Cút ra, hoặc chết cùng ta! |
| Tung Cửu Thiên Giáng Long | **Giao Long:** Cửu thiên, nghe lệnh ta! |
| Hạ được rồng | **Giao Long:** Phàm nhân... mà không lùi một bước. Cầm lấy, đây là chưởng của tộc ta. |
| Người chơi gục | **Giao Long:** Về đi. Đừng chôn mình ở đây. |
| Về thôn sau khi thắng | **Tư Đồ Nam:** Nó cho ngươi Giáng Long Chưởng? Hừ, lão phu xin nó ba lần nó còn không cho. |
| | **Vương Lâm:** Tiền bối cũng từng thua nó? |
| | **Tư Đồ Nam:** Nói nhiều. Đi luyện công đi. |

## Sân Linh Mạch Cổ Đàm

- **Khung cảnh:** một bệ đá cổ giữa đầm nước xanh ngọc, nằm trong lòng núi nhưng hở lên trời. Phải hở, vì rồng bay từ mây xuống và kéo giông theo.
- **Phía bắc:** thác nước và một đầu rồng đá khổng lồ đã nứt. Vật cao chỉ đặt ở phía này, để không che người chơi.
- **Mặt sàn:** đá xám xanh rêu, có mạch linh khí phát sáng chạy từ mép vào trận đồ hình rồng cuộn ở giữa.
- **Quanh mép:** cột đá mang xích phong ấn đã đứt, tinh thể ngọc và rễ cây cổ.
- **Cỡ:** nửa cạnh 16,5 như hai sân đấu kia. Trong vòng 11 đơn vị quanh tâm, nơi rào trận boss dựng, chỉ để bốn cột thấp, vì rồng cần chỗ cuộn, quật đuôi và lao.
- **Vật trên sân:** ba vũng nước dẫn điện, một linh tuyền, vài chum và cây khô. Không đặt thùng dầu.
- **Ánh sáng:** xanh lạnh, linh khí bay lên từ mặt nước. Ải 7 trời quang, ải 8 tối dần khi rồng tới.

## Số liệu khởi điểm của ải 8

| Mục | Giá trị |
| --- | --- |
| Thời gian, cấp tối đa | 6 phút, cấp 20 |
| Quái | Âm Hồn, Độc Chu, Thạch Ma |
| Tinh anh | Độc Chu Vương ở 35%, U Hồn Vương ở 70% |
| Mở khi | Thắng Hậu sơn |
| Thưởng lần đầu | Giáng Long Chưởng, Định Thân Thuật |

Ải Luyện tập vẫn giữ rồng để tập đánh. Độ khó đo bằng máy chơi thử rồi mới chốt.

## Checklist khi làm ải 8

- [x] Người dùng duyệt danh sách ải, lời thoại và hình sân.
- [x] Dựng sân bằng Blender: `scripts/blender/spring.py`. Vị trí cột và tinh thể ghi ở `LOW`, `TALL`, `CRYSTALS` đầu script.
- [x] Người dùng duyệt ảnh sân, rồi mới xuất vào `public/assets/arenas/linh_mach/` và gắn vào game.
- [x] Khai báo sân, ải, cách mở và phần thưởng. Đổi mốc của Giáng Long Chưởng và Định Thân Thuật sang ải này, ô lưu đã có thì giữ.
- [x] Tranh thật và lồng tiếng cho phim.
- [x] Phim giới thiệu, chiếu khi vào ải lần đầu, theo skill `boss-cutscene`. Kịch bản ở [phim-giao-long.md](phim-giao-long.md).
- [x] Lời của boss hiện trong trận, dùng chung cho mọi boss.
- [x] Hai đoạn thoại với Tư Đồ Nam trong thôn.
- [ ] Đo cân bằng, kiểm tra độ mượt lúc rồng tung tuyệt kỹ.

## Checklist đợt 1 (ải 2, 5, 7)

- [x] Loại ải "trận ngắn" (`finale`): tinh anh cuối ra khi hết giờ, không rương, không linh dược.
- [x] Ba ải, ba bản sân đổi giờ và cách bày (`rung_thon_dem`, `hau_son_dem`, `linh_mach_lang`).
- [x] Thứ tự mở mới, nâng cấp ô lưu cũ.
- [x] Lời thoại vi và en, chân dung tạm của đệ tử chấp sự.
- [ ] Đo cân bằng (chỉ chạy khi người dùng đồng ý).

