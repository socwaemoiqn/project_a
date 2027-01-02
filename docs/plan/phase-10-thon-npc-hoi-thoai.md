# Phase 10: Thôn, NPC và hội thoại

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** thôn, truyền tống trận, khung thoại và lời boss giữa trận đã có; Chương 2 có Phường thị. Còn nhạc thôn, thoại mới sau mỗi ván và tự về thôn sau trận. Hệ NPC theo dữ liệu, thoại có lựa chọn và HUD thôn đã bỏ.

**Mục tiêu:** có một nơi yên bình giữa các ván, nhân vật đi lại được và nói chuyện với NPC.

**Cần có trước:** Phase 8 (dựng sân từ dữ liệu), Phase 8B (bản nhỏ của thôn và hội thoại), Phase 9A và 9B (HUD thôn hiện tiền, cảnh giới và túi đồ). **Cỡ:** lớn.

## Hiện trạng

- `RunFlow.phase` có `MENU`, `PLAYING`, `VICTORY` và `GAME_OVER`. Thôn cần thêm một phase riêng.
- Đang mở Phàm Nhân và skin Hắc Bào (cùng chỉ số). Phàm Nhân, Hắc Bào và Bạch Bào (đang ẩn) dùng ảnh Vương Lâm (`vuong_lam_pham_nhan`, `vuong_lam_hac_bao`, `vuong_lam_bach_bao`).
- Thứ tự dùng phím và nút cảm ứng hiện chỉ có chiến đấu, chưa có nút tương tác.

Phase 8B đã làm bản đơn giản của phần 1, 3 và 4. Phase 9A thêm phím C, nút Về thôn, truyền tống trận, nơi bế quan và Thương Các. Phase này mở rộng, không làm lại. Mục nào đã xong thì đánh dấu.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Đi lại trong thôn có thể làm chậm việc vào trận | Người chơi thấy phiền sau vài ván | Kết quả chơi thử của Phase 8B, có lối vào trận nhanh không |
| Khối lượng chữ lớn, hai ngôn ngữ | Thiếu bản dịch, điều kiện thoại chồng chéo | Số câu cho mỗi NPC, ai duyệt lời thoại |
| Chuyển qua lại giữa thôn và map | Rò rỉ bộ nhớ, hệ thống chiến đấu chưa được đặt lại | Cách kiểm tra khi đổi qua lại nhiều lần |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Chế độ thôn trong engine
- [x] Thêm phase thôn: di chuyển, camera và hiệu ứng chạy như thường, còn quái, kỹ năng thường, XP và đồng hồ thì dừng.
- ~~HUD chiến đấu ẩn đi, thay bằng HUD thôn: tiền, cảnh giới, nút túi đồ và cài đặt.~~ (bỏ ngày 2027-01-02)
- [x] Đi từ thôn ra map và từ map về thôn qua màn hình loading của Phase 8.
- [ ] Từ Phase 10, thắng, thua hoặc bỏ ván đều về thôn khi chơi cốt truyện.

### 2. Thôn đầu tiên
- [x] Dựng một thôn nhỏ từ dữ liệu: nhà, đường, cây, hàng rào, có va chạm.
- [x] Truyền tống trận mở màn hình chọn map (làm từ Phase 9A). Cổng thôn chỉ dẫn tới Rừng gần thôn và khoá sau khi thắng.
- [ ] Nhạc riêng cho thôn. Chưa có file nhạc thôn.

### 3. NPC
- ~~Dữ liệu NPC: tên, hình, chỗ đứng, vai trò, danh sách hội thoại.~~ (bỏ ngày 2027-01-02)
- ~~Lại gần thì hiện tên và gợi ý bấm. Bấm F hoặc chạm nút tương tác để nói chuyện.~~ (bỏ ngày 2027-01-02)
- ~~Dấu trên đầu NPC khi có thoại mới, và sau này khi có nhiệm vụ.~~ (bỏ ngày 2027-01-02)
- ~~Hình NPC theo cùng quy tắc render của nhân vật: `alphaTest`, bóng đổ đúng dáng.~~ (bỏ ngày 2027-01-02)

### 4. Hội thoại
- ~~Dữ liệu thoại: người nói, câu, lựa chọn, điều kiện hiện và việc xảy ra sau đó.~~ (bỏ ngày 2027-01-02)
- [x] Khung thoại có chân dung, tên, vai trò, chữ chạy, bấm để hiện hết câu, nút bỏ qua. Làm trước ở 0.89.0.
- ~~Mọi câu có đủ tiếng Việt và tiếng Anh. Kịch bản kiểm tra báo khi thiếu bản dịch hoặc trỏ tới câu không tồn tại.~~ (bỏ ngày 2027-01-02)
- [ ] NPC có thoại mới sau mỗi ván, kể cả khi thua. Chọn theo kết quả ván, boss đã gặp và mốc truyện, hết câu mới thì dùng câu chung.
- [x] Lưu những đoạn đã xem và cờ cốt truyện.
- [x] Boss dùng cùng hệ thống này để nói trước trận và khi đổi giai đoạn, không làm dừng trận quá lâu.

## Tiêu chí xong

- Đi một vòng: thôn, chọn map, đánh, về thôn, mà không cần quay lại menu chính.
- Thoại đọc thoải mái trên điện thoại màn hình dọc.
- Đi qua lại giữa thôn và map nhiều lần không rò rỉ bộ nhớ.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Có đánh nhau trong thôn không | Không |
| Có lồng tiếng không | Không, chỉ có tiếng chữ chạy |

## Backlog của phase

- NPC đi lại và có giờ giấc.
- Nhà vào bên trong được.

## Ghi chú

- Thoại sẽ nhiều chữ, nên để file riêng trong `src/data/`, không dồn vào `locale.ts`.
- Ba NPC của Chương 1 mô tả ở [cot-truyen.md](cot-truyen.md).
