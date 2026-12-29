---
name: stylized-map
description: Nâng đồ hoạ một sân theo kiểu vẽ tay tiên hiệp đã làm ở Rừng gần thôn (nắng và bóng, mặt đất vẽ tay, cỏ rêu, vũng nước, viền sân). Dùng khi người dùng muốn làm đẹp, đổi phong cách hoặc áp đồ hoạ mới cho một sân.
---

# Nâng đồ hoạ một sân

Mẫu chuẩn là `rung_thon` (sân đất) và `hau_son` (sân đá). Mỗi lần chỉ làm một sân, mỗi lần một bước, người dùng chơi thử ưng rồi mới làm bước tiếp.

## Ranh giới

Chỉ đổi phần nhìn. Không đổi `halfSize`, `pillars`, `buildings`, `props`, `pools`, điểm sinh, NPC, UI hay số cân bằng. Cần đổi thì hỏi trước.

## Trước khi làm

- [ ] Đọc mục của sân trong `src/data/arenas.ts`, script `scripts/blender/<sân>.py` và chụp ảnh hiện tại ở giữa sân, bốn mép, một góc.
- [ ] Nêu với người dùng bước nào hợp sân này, bước nào không, và rủi ro. Chờ chốt.

| Sân | Lưu ý |
| --- | --- |
| `hau_son` | Đã làm. Sân lát đá có tường: không `fringe`; rêu, cỏ kẽ đá nằm trong `floor.py`; `look.moss.amount` để 0 |
| `linh_mach` | Đã làm. Bệ đá giữa đầm: mép là nước, không `fringe`; rêu nằm trong `spring.py`; `look.moss.amount` để 0 |
| `thon_que` | Đã làm. Rộng 64x64, giữ đường đất, không `fringe`; nền cỏ dùng ảnh của `rung_thon` làm sáng hơn; xem cả ngày lẫn đêm; đếm tam giác bằng `renderer.info` |

## Năm bước

Mọi công tắc nằm ở `look` và `ground` của sân. Sân không khai báo thì giữ nguyên hình cũ, nên đừng sửa giá trị mặc định dùng chung.

1. **Nắng và bóng** (`look.tint`, `look.shadow`, `look.clouds`): nhuộm vật liệu sân, không sửa đèn vì nhân vật và quái cũng nhận đèn. Bóng ngả lam, nắng ấm. Đêm phải xem lại (`setNight`).
2. **Mặt đất và bóng chân**: ảnh vẽ tay cho `tile.jpg`, `medallion.jpg` qua `scripts/build-ground-art.mjs` (thêm sân vào `MEDALLION_RADIUS` và `GAIN` trong script, `TILE_UNITS` giữ 11). Bỏ `floor`, `medallion` trong `ground` để không chồng vân. Bóng chân: `export_props(..., contact=True)`.
3. **Cỏ và rêu** (`look.grassRoot`, `look.moss`): rêu phủ mặt đá ngửa lên (ô vân `stone`). Cỏ thấp, hoa rải ở mép và chân đá, chừa giữa sân cho dễ đánh (xem cuối `forest.py`).
4. **Vũng nước** (`look.paintedWater`): kiểu vẽ nằm ở `HazardSystem.ts`. Kiểm tra cả lúc dẫn điện.
5. **Viền sân** (`look.fringe` và hàng vật viền trong script Blender): vật cao chỉ lượn **ra ngoài** ô đi lại. Lấn vào trong chỉ dùng cỏ thấp và hoa, vì đi xuyên được.

Sân mới cần hiệu ứng chưa có thì thêm trường tuỳ chọn vào `SceneryLook`, không rẽ nhánh theo mã sân trong engine.

## Ảnh vẽ tay

Đưa người dùng prompt để họ tạo bằng Gemini, kèm một ảnh nhân vật của game: nhìn thẳng từ trên, ánh sáng phẳng, không bóng, không chữ, không vật lớn, độ tương phản vừa thấp. Ảnh thô không commit. Xem lại dấu mờ của công cụ tạo ảnh và độ sáng: nhân vật và vùng cảnh báo đỏ phải nổi hơn nền.

## Dựng lại hình

Lệnh Blender ở bảng lệnh trong `CLAUDE.md`; chép `props.glb`, `shadow.jpg` vào `public/assets/arenas/<sân>/`. `props.glb` phải nén meshopt: nếu bản `bpy` đang dùng không nén được thì nén lại bằng `EXTMeshoptCompression` của gltf-transform. Ghi lại cỡ file trước và sau.

## Lỗi đã gặp

- Không tạo mảng nhiễu lớn bằng băm `sin()` trong shader: trên GPU thật bóng mây từng thành ô vuông, trong khi trình duyệt vẽ bằng phần mềm không lộ. Đọc nhiễu từ ảnh như `cloudNoise` trong `surfaceMaterial.ts`.
- Rêu của shader phủ mọi mặt ô vân `stone` ngửa lên, kể cả mái ngói. Sân có nhà thì tắt (`amount: 0`) và dựng rêu trong script Blender.
- Alpha của màu đỉnh trên mesh sân là số ô vân. Muốn dùng làm độ trong thì bật `fade` của `SurfaceMaterial`.
- Trình duyệt không có GPU không đo được tốc độ và không lộ hết lỗi shader. Luôn để người dùng xem trên máy thật.

## Kiểm tra

Chụp cả một sân không khai `look` (Hậu sơn cũ, thôn) và so với `main`: sửa vật liệu dùng chung từng làm đen đá ở mọi sân khác.

`npx tsc --noEmit`, `npm run build`, `npm run check:docs`, rồi `npm run playtest -- "đồ hoạ"`, `"sân: đổi qua"`, `"sân: nạp"`, `"môi trường"`. Gửi ảnh trước và sau, tăng version và ghi `CHANGELOG.md`.
