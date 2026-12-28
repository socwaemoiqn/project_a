---
name: add-sprite-character
description: Quy trình trọn gói từ một ảnh nhân vật 4x4 nền trắng đến nhân vật chạy được trong game - xoá nền, tạo spritesheet riêng theo tên ảnh, gắn vào nhân vật được yêu cầu, tăng version và kiểm tra. Dùng khi người dùng gửi ảnh sprite 4x4, muốn đổi hình nhân vật bằng ảnh, thêm nhân vật từ ảnh, hoặc xử lý nền trắng còn sót.
---

# Gắn ảnh 4x4 vào nhân vật

Người dùng chỉ cần đưa ảnh và tên nhân vật. Tự làm hết các bước dưới đây, không hỏi lại những gì đã có mặc định.

## 1. Xác định đầu vào

- **Ảnh:** đường dẫn, hoặc file đính kèm. Chép ảnh đính kèm vào `raw_sprites/` với tên có nghĩa, chữ thường, nối bằng `_` (ví dụ `kiem_khach_ao_den.png`), vì tên ảnh là tên thư mục kết quả. Không để ảnh gốc trong `public/`, vì Vite chép cả thư mục đó vào bản build. Không ghi đè ảnh gốc đã có.
- **Nhân vật:** tìm tên người dùng nói trong `presets` của `src/data/locale.ts`.
  - Đã có: chỉ đổi hình, giữ nguyên chỉ số.
  - Chưa có: thêm preset mới theo skill `add-game-content`.
  - Không nói tên nhân vật: hỏi một câu, và vẫn làm bước 2 trong lúc chờ.
- **Thứ tự ô:** mở ảnh ra xem trước khi chạy script. Prompt vẽ ảnh đúng bố cục nằm ở `.prompt/create-image-4x4.md`.

| Hàng | Ô 1 | Ô 2 | Ô 3 | Ô 4 |
| --- | --- | --- | --- | --- |
| 1 | 0 đứng | 1 đứng | 2 đỡ | 3 trúng đòn |
| 2 | 4 chạy, chạm đất | 5 chạy | 6 chạy, chạm đất | 7 chạy |
| 3 | 8 lấy đà | 9 chém | 10 theo đà | 11 thu kiếm |
| 4 | 12 niệm chiêu | 13 tung chiêu | 14 không dùng | 15 không dùng |

Nếu ảnh thiếu ô hoặc sai thứ tự, báo rõ ô nào sai và đề nghị vẽ lại. Không ghép tạm frame khác vào.

## 2. Xoá nền và tạo sheet

```
py build_spritesheet.py raw_sprites/<ten_anh>.png --preview <thư mục tạm>/<ten_anh>.png
```

Máy này dùng `py`, lệnh `python` không chạy. Cần Pillow. Kết quả nằm ở `public/assets/characters/<ten_anh>/`. Script dừng lại nếu thư mục đó thuộc về ảnh gốc khác: dùng `--name`, chỉ dùng `--force` khi người dùng muốn thay hẳn.

Mở ảnh kiểm tra và nhìn từng ô, phóng to nếu cần:

- [ ] Mỗi ô đúng một nhân vật, không bị cắt, không dính phần của ô bên cạnh.
- [ ] Không còn mảng nền trắng ở nách, giữa tay và thân, giữa hai chân, quanh vũ khí.
- [ ] Mắt, răng, vải trắng và ánh kiếm không bị thủng.

Cách sửa:

| Thấy gì | Làm gì |
| --- | --- |
| Còn mảng nền trắng | Script in sẵn từng mảng còn lại dưới dạng `--clear FRAME,X,Y`, và chấm đỏ trên ảnh kiểm tra. Chép những mảng **đúng là nền** vào lệnh rồi chạy lại. Đừng thêm tất cả: nhiều mảng là vải hoặc tóc trắng. |
| Viền trắng mờ quanh hình | Hạ `--threshold` xuống 220-230. |
| Áo trắng bị ăn thủng từ ngoài vào | Tăng `--threshold` lên 240-245. |
| Mắt, răng bị thủng | Tăng `--hole-min-area`. |

Mục `build` trong `spritesheet.json` ghi lại các tuỳ chọn đã dùng. Khi tạo lại một ảnh cũ, đọc mục này và dùng lại, nếu không những chỗ đã sửa tay sẽ mất.

### Động tác vẽ riêng (tuỳ chọn)

Ba ảnh 4 cột x 2 hàng, nền xanh lá, lưu vào `raw_sprites/`:

| Ảnh | Nội dung | Prompt |
| --- | --- | --- |
| `<ten_anh>_chay.png` | 8 khung chạy. Chân phải chạm đất ở ô 1 và 5, vì tiếng bước và bụi chân đi theo hai mốc đó | `.prompt/create-run-8-frames.md` |
| `<ten_anh>_dung_chem.png` | Ô 1 đứng, ô 2-8 chém. Đòn trúng ở ô 4 (`ANIMATION_TIMING.attack.hitFrame`). Có thể thiếu ảnh này | `.prompt/create-idle-slash.md` |
| `<ten_anh>_do_trung_chieu.png` | Ô 1 đỡ, ô 2-3 trúng đòn, ô 4-7 niệm chiêu, ô 8 không dùng. Có thể thiếu ảnh này | `.prompt/create-guard-hit-cast.md` |

Hình có món rời khỏi người (viên châu) hoặc vũ khí lấn sang ô bên thì thêm `--loose`. `--figure` xuất thêm `figure.webp` từ ô đứng. `--run-center`, `--stand-center`, `--guard-center` đổi tâm người khi ảnh không theo mẫu. Các tuỳ chọn đã dùng ghi ở mục `actions`.

Chạy sau bước xoá nền:

```
npm run sprites:actions -- <ten_anh> --run-height 191 --stand-height 210 --guard-height 194
```

Đủ ba ảnh thì sheet mới thay hẳn sheet 4x4; thiếu thì khung mới nối vào dưới và trạng thái còn thiếu dùng hình cũ. Script tự trỏ từng trạng thái tới khung của nó và ghi tâm người vào `anchors`. Dáng đứng và dáng đỡ chỉ cần một hình, 8 khung thở được uốn từ hình đó. Lúc nện chiêu xuống dùng lại khung chém thấp nhất. `build_spritesheet.py` xuất lại sheet 4x4, nên sau khi chạy nó phải chạy lại lệnh này với số trong mục `actions`.

## 3. Gắn vào nhân vật

Trong preset ở `src/data/characterConfig.ts`:

```ts
spriteSheet: {
  image: '/assets/characters/<ten_anh>/spritesheet.png',
  data: '/assets/characters/<ten_anh>/spritesheet.json',
  scale: 2.5, // cao ngang các nhân vật khác
},
```

- Nhân vật mới phải có vòng sáng dưới chân: thêm mục vào `PRESET_FOOT_RINGS` trong `src/data/footRings.ts`, theo mục "Vòng sáng dưới chân" của skill `add-game-content`.
- `flipDefault: true` nếu hình gốc quay mặt sang trái.
- Không đo hay nhập tay toạ độ chân, tâm người, mũi kiếm: `measureFrames` trong `AssetRegistry.ts` tự đo từ ảnh, trừ những ô `sprites:actions` đã ghi sẵn trong `anchors`.
- Nhịp frame theo trạng thái đã có trong `CharacterAnimator.spriteFrame`. Không viết animation riêng cho từng ảnh.
- Giữ lại sheet cũ của nhân vật. Muốn xoá thì hỏi trước.

## 4. Những quy tắc render phải giữ

Chỉ cần đọc khi phải sửa code engine.

- `map` của material và của `customDepthMaterial` là cùng một instance texture, để bóng đổi theo frame.
- Ô được cắt lề `CELL_INSET` để lọc linear không lem sang ô bên cạnh. V của texture đi từ dưới lên.
- Quay mặt bằng UV (`setCellUv`), đổi tức thì. Không lerp `scale.x` qua 0 và không dùng scale âm.
- Trúng đòn, tung chiêu và bụi chân đi theo đồng hồ của animator, không theo `fps` của ATTACK hay CAST_SKILL trong JSON.

## 5. Kiểm tra và báo cáo

- [ ] Tăng version và ghi `CHANGELOG.md` theo quy tắc trong `CLAUDE.md`.
- [ ] `npx tsc --noEmit`, `npm run build`, `npm run check:docs` đạt.
- [ ] Mở game, chọn nhân vật, xem đứng, chạy, đánh, đỡ, trúng đòn và tung chiêu ở 0.1x, quay cả hai hướng. Chân chạm sàn và nằm giữa vòng sáng, người không trượt ngang khi đổi frame, bóng đúng dáng, console không có cảnh báo `AssetRegistry`.
- [ ] Báo cáo ngắn: version mới, nhân vật nào dùng ảnh nào, còn chỗ nào chưa sạch. Đính kèm ảnh chụp trong game. Không commit khi chưa được yêu cầu.
