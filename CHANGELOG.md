# Nhật ký thay đổi

Số version hiện ở panel bên trái của game, đọc từ `package.json`. Mục mới nhất nằm trên cùng.

## 0.16.2 - 2026-12-24

- Chỉ còn nhân vật Phàm Nhân, và menu bỏ phần chọn nhân vật. Kiếm Tu, Pháp Tu và Bạch Bào tạm ẩn, sau này mở theo tiến trình chơi. Vẫn đổi được trong Debug để thử nghiệm.
- Máy chơi thử đo bằng Phàm Nhân.

## 0.16.1 - 2026-12-23

- Sửa lỗi đứng ép sát tường thì Ma Trảo Xung Kích của boss và cú vồ của Yêu Lang mất tác dụng.
- Sửa lỗi sân đã kín quái mà boss xuất hiện thì hơn 20 con biến mất, thay vì một con.
- Bỏ phím H (thử trúng đòn). Nút tương ứng vẫn còn trong Debug.

## 0.16.0 - 2026-12-23

- Boss Cửu U Yêu Vương giáng lâm khi hết giờ của màn, có chữ cảnh báo trước 3 giây và thanh máu riêng. Hai đòn luân phiên, đều có cảnh báo đỏ trên sàn 1 giây: Ma Trảo Xung Kích (lao thẳng) và Huyết Ma Đạn (hai loạt đạn toả tròn). Né, lướt xuyên qua hoặc đỡ được.
- Diệt boss thì thắng, hết máu thì thua. Bảng tổng kết hiện thời gian, số quái đã diệt và cấp.
- Màn hình bắt đầu để chọn nhân vật và màn: Màn thử 1 phút 30 giây (chọn sẵn) hoặc Màn 1 dài 10 phút. Bảng tạm dừng có thêm Chơi lại và Về màn hình chính.
- HUD có đồng hồ của màn. Các công cụ thử nghiệm gom vào nút Debug, có thêm nút gọi boss ngay và chế độ bất tử.
- Hết máu không còn tự đầy lại, trừ khi bật bất tử.

## 0.15.0 - 2026-12-23

- Chiêu mới Giáng Long Chưởng (phím U hoặc nút đầu rồng), dùng được với mọi nhân vật: đẩy chưởng ra một con rồng bay uốn lượn, xuyên qua quái rồi nổ diện rộng ở cuối đường.
- Rồng bay theo hướng đang đi, đứng yên thì theo hướng mặt. Hồi chiêu 12 giây, riêng với chiêu cũ.
- Máy chơi thử biết dùng chiêu này.

## 0.14.0 - 2026-12-23

- Thử nghiệm ba hiệu ứng pixel art từ thư viện pixelfx (MIT): Sét giáng cho Thiên Lôi Phù, Dậm đất cho Thạch Ma, Hắc bạo để xem trước cho đòn boss.
- Panel Kiểm tra animation có ô bật tắt để so với hiệu ứng cũ, và nút phát thử từng hiệu ứng.

## 0.13.0 - 2026-12-23

- Hai vũ khí tự động mới: Thiên Lôi Phù (sét giáng ngẫu nhiên) và Phong Hoả Luân (bánh xe bay ra rồi quay về). Mỗi ván vẫn chỉ mang được 3 vũ khí.
- Tiến hoá: vũ khí cấp 5 cùng tu vi phù hợp sẽ ra thẻ đổi sang dạng mới, ví dụ Ngự Kiếm Thuật và Kiếm Ý thành Vạn Kiếm Quy Tông. Mỗi thẻ ghi sẵn nó tiến hoá cùng gì.
- Khi lên cấp có 3 lượt đổi thẻ (R) và 3 lượt bỏ qua để hồi 20% máu (X) mỗi ván.
- Số sát thương của vũ khí tự động nhỏ và mờ hơn.
- Mỗi màn khai báo thời lượng và cấp tối đa trong `STAGES`. Độ khó đi theo thời gian của màn, XP cần cho từng cấp tự tính. Màn 1 là 10 phút, cấp tối đa 25.
- Máy chơi thử tự đọc màn đang chơi, và biết tạt qua nhặt Linh Thạch.

## 0.12.0 - 2026-12-23

- Camera mặc định lùi ra xa và nâng điểm nhìn lên mức tối đa, để thấy gần như cả sân.
- Panel Camera có công tắc bật tắt sương mù. Nút "Về mặc định" bật lại sương.
- Bóng đổ phủ rộng hơn cho khớp với tầm nhìn mới.

## 0.11.0 - 2026-12-23

- Tạm dừng bằng phím Esc hoặc nút ở mép trên. Game tự dừng khi bạn chuyển sang cửa sổ hoặc tab khác.
- Quái thỉnh thoảng rơi Đan Dược hồi 25% máu và Tụ Linh Phù hút hết Linh Thạch trên sân. Đi tới gần để nhặt; đang đầy máu thì Đan Dược nằm lại.
- Giữ phím J, chuột trái hoặc nút đánh để chém liên tục.

## 0.10.0 - 2026-12-23

- Yêu Ma mạnh dần theo đợt: máu và sát thương tăng, mỗi đợt đông hơn và ra dồn dập hơn. Trước đây máu giữ nguyên nên về sau game quá dễ.
- Thành phần mỗi đợt, XP và độ khó được tính tự động từ chỉ số của quái, nên quái, boss và màn thêm sau này theo cùng một luật.
- Lên cấp thưa hơn ở những phút đầu.
- Đổi nhân vật thì đợt quái cũng bắt đầu lại từ đợt 1.
- Pháp Tu có 100 máu thay vì 80 và chém 12 thay vì 10.

## 0.9.0 - 2026-12-23

- Ba vũ khí tự động: Ngự Kiếm Thuật bắn phi kiếm vào yêu ma gần nhất, Hộ Thân Kiếm Trận xoay quanh thân, Thanh Liên Trận nở sen theo nhịp. Chém tay, đỡ, lướt và chiêu vẫn dùng như cũ.
- Pháp Tu khởi đầu với Thanh Liên Trận, các nhân vật khác với Ngự Kiếm Thuật. Đổi nhân vật thì tu luyện lại từ cấp 1.
- Quái chết rơi Linh Thạch màu lam, ngọc hoặc kim tuỳ lượng XP, lại gần thì tự hút về.
- Lên cấp thì game dừng để chọn 1 trong 3 công pháp bằng chuột, chạm hoặc phím 1, 2, 3: vũ khí mới, nâng vũ khí, hoặc tu vi bị động.
- HUD có cấp độ, thanh XP và ô vũ khí. Panel Kiểm tra animation có nút lên một cấp để thử.

## 0.8.0 - 2026-12-23

- Lướt né (Khinh Công) bằng Shift, phím I hoặc nút trên màn hình: lướt xuyên qua bầy quái và bất tử trong thoáng chốc.
- Yêu Lang lấy đà rồi lao thẳng tới, Thạch Ma nhảy lên dậm đất. Cả hai đều có cảnh báo đỏ trên sàn và ngắt được chiêu đang niệm.
- Chém trúng Yêu Lang đang lấy đà thì ngắt được đòn lao. Thạch Ma chỉ bị ngắt khi đòn của bầy bị đỡ trúng.
- Hiện chữ báo đợt mới giữa màn hình, mũi tên chỉ hướng quái ngoài khung hình và viền đỏ khi máu từ 30% trở xuống.

## 0.7.0 - 2026-12-23

- Chiêu có hồi chiêu 4 đến 5 giây tuỳ nhân vật, hiện vòng đếm trên nút. Chiêu bị ngắt khi đang niệm thì không phải hồi.
- Đỡ đòn tốn linh lực. Cạn linh lực thì trận hộ thân vỡ, phải chờ hồi mới đỡ tiếp được. HUD có thanh linh lực.
- Đỡ hoàn hảo: dựng trận đúng lúc đòn tới thì không mất máu, không tốn linh lực, hất văng và làm choáng quái mạnh hơn.
- Nhân vật có vòng sáng dưới chân, và hiện bóng xuyên qua quái khi bị che.

## 0.6.1 - 2026-12-23

- Sửa lỗi quái chạm vào người vẫn ngắt được chiêu trong khoảnh khắc ngay trước lúc chiêu nổ.

## 0.6.0 - 2026-12-23

- Thêm bầy Yêu Ma: Âm Hồn, Yêu Lang và Thạch Ma, tràn vào sân theo từng đợt từ ngoài tầm nhìn. Tối đa 220 con cùng lúc.
- Đòn chém, chiêu và đỡ đòn tác động lên cả bầy. Đỡ trúng thì hất văng và làm choáng quái đứng quanh.
- Quái chạm vào người gây sát thương, nhưng không ngắt được chiêu đang niệm.
- Hình nộm được cất đi, bật lại trong panel Kiểm tra animation. Thêm công tắc bầy quái và nút thả thêm 150 con để thử tải.
- HUD hiện đợt quái, số quái và số đã diệt.
- Thêm nền đất ngoài sân.
- Sửa lỗi bấm vào ô bật tắt rồi nhấn Space thì ô đó đổi lại thay vì tung chiêu.

## 0.5.1 - 2026-12-23

- Chuyển ảnh gốc từ `public/assets/raw_sprites` ra `raw_sprites`, để không bị chép vào bản build.

## 0.5.0 - 2026-12-23

- Thêm panel Camera: chỉnh khoảng cách, góc nhìn xuống, góc mở ống kính, độ cao điểm nhìn, tốc độ bám theo và độ rung khi đang chạy.
- Sương mù dời theo khoảng cách camera.
- Số camera mặc định chuyển từ `SandboxEngine.ts` sang `src/data/cameraConfig.ts`.

## 0.4.0 - 2026-12-23

- Thêm nhân vật Bạch Bào, dùng ảnh `vuong_lam_bach_bao`.
- Phàm Nhân dùng lại ảnh áo nâu `vuong_lam_pham_nhan`.
- Xoá thư mục sprite sheet cũ `characters/pham_nhan`.

## 0.3.0 - 2026-12-23

- `build_spritesheet.py` lưu mỗi ảnh vào thư mục riêng theo tên ảnh gốc, không đè lên ảnh trước. Thêm `--preview` và `--clear`.
- Hiện số version trên HUD.
- Thêm skill `add-sprite-character`.

## 0.2.1 - 2026-12-23

- Nhân vật đổi hướng mặt tức thì bằng UV kèm cú nhún ngắn, không còn bị ép mỏng.
- Thêm vùng chết khi đổi hướng mặt.

## 0.2.0 - 2026-12-23

- Hỗ trợ nhân vật dùng sprite sheet 4x4 bên cạnh búp bê giấy.
- Thêm nhân vật Phàm Nhân.

## 0.1.0 - 2026-12-22

- Sandbox nhân vật và chiến đấu 2.5D: Kiếm Tu, Pháp Tu, hình nộm, giao diện Tiên Hiệp.
