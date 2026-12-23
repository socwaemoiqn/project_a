# Phase 10: Thôn, NPC và hội thoại

**Mục tiêu:** có một nơi yên bình giữa các ván, nhân vật đi lại được và nói chuyện với NPC.

**Cần có trước:** Phase 8 (dựng sân từ dữ liệu), Phase 8B (bản nhỏ của thôn và hội thoại). **Cỡ:** lớn.

## Hiện trạng

- `SandboxEngine.phase` có `MENU`, `PLAYING`, `VICTORY` và `GAME_OVER`. Thôn cần thêm một phase riêng.
- Hai preset Phàm Nhân và Bạch Bào đang dùng ảnh Vương Lâm (`vuong_lam_pham_nhan`, `vuong_lam_bach_bao`).
- Thứ tự dùng phím và nút cảm ứng hiện chỉ có chiến đấu, chưa có nút tương tác.

Phase 8B đã làm bản đơn giản của phần 1, 3 và 4. Phase này mở rộng, không làm lại. Mục nào đã xong thì đánh dấu.

## Checklist theo thứ tự

### 1. Chế độ thôn trong engine
- [ ] Thêm phase thôn: di chuyển, camera và hiệu ứng chạy như thường, còn quái, vũ khí tự động, XP và đồng hồ thì dừng.
- [ ] HUD chiến đấu ẩn đi, thay bằng HUD thôn: tiền, cảnh giới, nút túi đồ và cài đặt.
- [ ] Đi từ thôn ra map và từ map về thôn qua màn hình loading của Phase 8.
- [ ] Từ Phase 10, thắng, thua hoặc bỏ ván đều về thôn khi chơi cốt truyện.

### 2. Thôn đầu tiên
- [ ] Dựng một thôn nhỏ từ dữ liệu: nhà, đường, cây, hàng rào, có va chạm.
- [ ] Cổng thôn mở màn hình chọn map.
- [ ] Nhạc riêng cho thôn.

### 3. NPC
- [ ] Dữ liệu NPC: tên, hình, chỗ đứng, vai trò, danh sách hội thoại.
- [ ] Lại gần thì hiện tên và gợi ý bấm. Bấm F hoặc chạm nút tương tác để nói chuyện.
- [ ] Dấu trên đầu NPC khi có thoại mới, và sau này khi có nhiệm vụ.
- [ ] Hình NPC theo cùng quy tắc render của nhân vật: `alphaTest`, bóng đổ đúng dáng.

### 4. Hội thoại
- [ ] Dữ liệu thoại: người nói, câu, lựa chọn, điều kiện hiện và việc xảy ra sau đó.
- [ ] Khung thoại có chân dung, tên, chữ chạy, bấm để hiện hết câu, nút bỏ qua.
- [ ] Mọi câu có đủ tiếng Việt và tiếng Anh. Kịch bản kiểm tra báo khi thiếu bản dịch hoặc trỏ tới câu không tồn tại.
- [ ] NPC có thoại mới sau mỗi ván, kể cả khi thua. Chọn theo kết quả ván, boss đã gặp và mốc truyện, hết câu mới thì dùng câu chung.
- [ ] Lưu những đoạn đã xem và cờ cốt truyện.
- [ ] Boss dùng cùng hệ thống này để nói trước trận và khi đổi giai đoạn, không làm dừng trận quá lâu.

## Tiêu chí xong

- Đi một vòng: thôn, chọn map, đánh, về thôn, mà không cần quay lại menu chính.
- Thoại đọc thoải mái trên điện thoại màn hình dọc.
- Đi qua lại giữa thôn và map nhiều lần không rò rỉ bộ nhớ.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Kiếm Tu và Pháp Tu còn vai trò gì | Giữ cho chế độ chơi tự do. Cốt truyện dùng Vương Lâm |
| Có đánh nhau trong thôn không | Không |
| Có lồng tiếng không | Không, chỉ có tiếng chữ chạy |

## Backlog của phase

- NPC đi lại và có giờ giấc.
- Nhà vào bên trong được.

## Ghi chú

- Thoại sẽ nhiều chữ, nên để file riêng trong `src/data/`, không dồn vào `locale.ts`.
- Ba NPC của Chương 1 mô tả ở [cot-truyen.md](cot-truyen.md).
