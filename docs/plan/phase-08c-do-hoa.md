# Phase 8C: Đại tu đồ hoạ

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong.

**Mục tiêu:** cảnh vật có ánh sáng, chất liệu và không khí riêng cho từng sân, mà nhân vật pixel, quái và chiêu vẫn rõ, và máy vẫn chạy mượt.

**Cần có trước:** Phase 8 và 8B. **Cỡ:** lớn, chia ba đợt. Sau mỗi đợt đo thời gian vẽ ở cả hai mức đồ hoạ và cho người dùng xem demo.

### Quyết định ngày 2026-12-25

Người dùng gửi yêu cầu đồ hoạ kiểu HD-2D và đồng ý bảy điểm sửa sau:

1. **Tone mapping Neutral** thay cho ACES, vì ACES làm nhạt màu. Có ảnh so sánh để người dùng chọn.
2. **Giữ `PCFShadowMap`.** Three.js 0.188 đã bỏ `PCFSoftShadowMap`.
3. **Quầng sáng có ngưỡng 1**, nên chỉ vật thật sự phát sáng mới có quầng.
4. **Giữ Meshopt**, không dùng Draco, và giữ đường dẫn `public/assets/arenas/<sân>/props.glb`.
5. **Va chạm và vị trí người vẫn nằm trong dữ liệu** (`arenas.ts`, `story.ts`), không đọc từ file 3D. File 3D chỉ thêm mốc `LIGHT_*` cho đèn lồng.
6. **Giữ bóng tính sẵn** cho vật đứng yên, tính lại theo nắng của từng sân. Nhân vật và quái vẫn đổ bóng động.
7. **Tối đa 4 `PointLight` thật** gần người chơi, các đèn còn lại chỉ có quầng sáng.

Rừng gần thôn giữ tông tối riêng. Đóng gói cho Android và iOS để sau.

### Lệch so với yêu cầu ban đầu

- **Không dùng `EffectComposer` với `OutputPass`.** Cách đó áp tone mapping lên cả khung hình và trộn màu trong không gian tuyến tính, nên màu nhân vật bị đổi và mọi chiêu trong suốt đổi độ sáng. `GraphicsPipeline` vẽ vào một ảnh đệm mang màu sRGB rồi dùng thẳng `UnrealBloomPass`, nên tone mapping chỉ phủ lên cảnh vật.
- **Phản chiếu môi trường chỉ gắn vào vật liệu của sân**, không đặt vào `scene.environment`, vì ở đó nó làm sáng cả nhân vật và quái.

## Checklist

### Đợt 1: ánh sáng (bản 0.58.0)

- [x] Mức đồ hoạ Cao và Cân bằng trong Cài đặt, đổi được giữa ván.
- [x] Tone mapping, quầng sáng, phản chiếu môi trường.
- [x] Nắng chiều cho thôn, tính lại bóng sẵn. Tông ngọc cho Hậu sơn.
- [x] Nhân vật, quái và chiêu giữ nguyên màu, có bài chơi thử canh việc này.
- [x] Dùng Neutral. Người dùng đã xem ảnh so sánh và cho làm tiếp, đổi ở `TONE.curve` nếu muốn thử lại ACES.

### Đợt 2: thôn (bản 0.59.0)

- [x] Vân đá, gỗ, đất, cỏ (màu, nổi, nhám).
- [x] Bờ ao tự nhiên, nước động, đống rơm, dốc hai đầu cầu.
- [x] Đèn lồng nhấp nháy, cây và lau lay gió, đom đóm. Nước giếng tách khỏi nhóm vật phát sáng.

### Thôn ban đêm (bản 0.60.0)

- [x] Bộ ánh sáng đêm (`night` trong `ARENAS`). Trăng cùng hướng với nắng để dùng lại bóng có sẵn.
- [x] Tự tối theo cốt truyện sau khi thắng Rừng gần thôn, và chọn được trong Cài đặt.
- Không làm ngày đêm chuyển dần theo thời gian: bóng đã tính sẵn theo một hướng nắng.
- Sân đấu ban đêm để sau, khi người dùng yêu cầu. Phải thử kỹ vùng cảnh báo đỏ.

### Đợt 3: sân đấu và chỉ đường (bản 0.61.0)

- [x] Vật liệu mới và hạt linh khí cho các sân.
- [x] Mũi tên quanh chân chỉ tới cha, mờ dần khi tới gần. Nói chuyện xong thì chỉ ra cổng thôn.
- [x] Nút tạm dừng ở góc phải trên, nút Debug dời xuống dưới nó.
- [x] Bật vân nổi cho hai sân (`ground` trong `ARENAS`), xuất lại mô hình với loại vân ở kênh alpha.

## Tiêu chí xong

- Hai mức đồ hoạ đều giữ được 60 khung hình một giây ở 1920x1080 trên máy người dùng.
- Vùng cảnh báo của quái và đạn vẫn đọc được ngay trên mọi sân.
- Vào ra sân nhiều lần không tăng bộ nhớ hình.

## Ghi chú

- Mô hình không có UV. Vân chiếu theo toạ độ world, loại vân của từng mặt nằm ở kênh alpha của màu đỉnh, nên cả nhà chỉ tốn một material và một lần vẽ.
- Đường đất là ảnh xám `path.jpg` chụp từ Blender, shader trộn với cỏ theo vân nên mép tự nhiên mà không cần thêm hình.
- Đo đợt 2 trên RX 6600, thôn ở 1920x1080: Cao 4,6 ms, Cân bằng 4,1 ms.
- Đo đợt 1 trên RX 6600, thời gian một lần vẽ trung vị ở 1920x1080: bản cũ 3 ms, Cao 4,7 đến 5,9 ms, Cân bằng 3,4 đến 5 ms. Khung hình 60 lần một giây có 16,7 ms.
- Ảnh đệm khử răng cưa phải tắt `resolveDepthBuffer` và `resolveStencilBuffer`. Để mặc định thì mỗi khung hình trên Windows mất tới 17 ms.
