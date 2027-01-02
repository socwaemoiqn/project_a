# Bộ chỉ số nhân vật

**Người dùng duyệt ngày 2026-12-26. Đợt 1 và 2 ở mục "Thứ tự làm" đã code. Đợt 3 (dòng chỉ số mới cho trang bị) bỏ ngày 2027-01-02.** Con số cụ thể vẫn đo lại bằng skill `balance-game` lúc làm. Người dùng đưa danh sách 33 chỉ số để tham khảo và nhờ soát cái nào giữ, cái nào bỏ. Danh sách đó đến từ game nhiều người chơi, nơi hai bên cùng có chí mạng, né tránh và kháng. Ở đây một người đánh cả bầy quái, nên chỉ số nào chỉ để khắc chế chỉ số của đối thủ thì không có tác dụng.

Cách chọn: người chơi phải cảm nhận được khi chỉ số tăng, và không có hai chỉ số cùng làm một việc.

## Bộ chỉ số đề xuất

Bản 0.128.0 đã làm chí mạng, sát thương chí mạng, né tránh, khuếch đại và thu nhỏ cuối. Tỉ lệ chí mạng gốc trong game đang là 0% (bảng dưới ghi 5%): bật gốc 5% làm mọi người chơi mạnh lên, nên chờ người dùng quyết.

Tổng 19: sáu chỉ số đã có trong game, mười ba chỉ số mới.

| Nhóm | Chỉ số | Có chưa | Gốc | Trần | Tác dụng |
| --- | --- | --- | --- | --- | --- |
| Tấn công | Sát thương | Có | 100% | | Mọi đòn |
| Tấn công | Sát thương kỹ năng thường | Mới | 0% | | Chỉ kỹ năng tự đánh |
| Tấn công | Sát thương chiêu và đòn chém | Mới | 0% | | Chỉ đòn bấm tay: chém, Q, E, R |
| Tấn công | Tỉ lệ chí mạng | Mới | 5% | 40% | |
| Tấn công | Sát thương chí mạng | Mới | 150% | 300% | |
| Tấn công | Khuếch đại sát thương cuối cùng | Mới | 0% | 20% | Nhân sau cùng. Hiếm, chỉ đến từ đột phá và đồ quý |
| Tấn công | Hồi chiêu | Có | 100% | Giảm 40% | Kỹ năng thường và chiêu |
| Phòng thủ | Máu tối đa | Có | 100% | | |
| Phòng thủ | Hồi máu | Có | 100% | | Máu tự hồi, thêm cả máu từ vật phẩm |
| Phòng thủ | Né tránh | Mới | 0% | 30% | Tỉ lệ bỏ qua cả đòn |
| Phòng thủ | Thu nhỏ sát thương cuối cùng | Mới | 0% | 50% | Sát thương nhận x 1 / (1 + chỉ số) |
| Phòng thủ | Kháng bất lợi | Mới | 0% | 50% | Tỉ lệ không dính hiệu ứng |
| Phòng thủ | Giảm thời gian bất lợi | Mới | 0% | 100% | Thời gian x 1 / (1 + chỉ số) |
| Linh lực | Linh lực tối đa | Mới | 100 | 150 | Lướt và đỡ được nhiều hơn |
| Linh lực | Hồi linh lực | Mới | 100% | 200% | |
| Tiện ích | Tốc độ chạy | Có | 100% | 150% | |
| Tiện ích | Tầm hút Linh Khí | Có | 100% | | |
| Tiện ích | Thời gian đỡ hoàn hảo | Mới | 0,2 giây | 0,25 giây | |
| Tiện ích | Lượt đổi thẻ | Mới | 3 | 5 | |

Lượt đổi thẻ và thời gian đỡ hoàn hảo không có trong danh sách của người dùng, Claude thêm vì hợp với game này. Các trần là điểm khởi đầu, chốt bằng máy chơi thử.

Thứ tự tính:

- **Gây ra:** gốc x sát thương x sát thương riêng của loại đòn x chí mạng x khắc hệ x khuếch đại cuối cùng.
- **Nhận vào:** né tránh trước, rồi đỡ đòn, rồi thu nhỏ cuối cùng.

## Soát từng chỉ số trong danh sách

### Giữ (14)

| Chỉ số gốc | Thành |
| --- | --- |
| Phát huy lực tấn công kỹ năng | Sát thương kỹ năng thường |
| Phát huy lực tấn công cơ bản | Sát thương chiêu và đòn chém. Đổi nghĩa, vì ở đây kỹ năng không có tấn công cơ bản riêng |
| Chí mạng | Tỉ lệ chí mạng, ghi thẳng bằng phần trăm |
| Sát thương chí mạng | Giữ nguyên, gốc 150% |
| Khuếch đại sát thương | Khuếch đại sát thương cuối cùng |
| Thu nhỏ sát thương | Thu nhỏ sát thương cuối cùng, giữ công thức |
| Né tránh | Tỉ lệ né, ghi thẳng bằng phần trăm |
| Tốc độ di chuyển | Đã có |
| Sinh lực tăng | Đã có: Máu tối đa |
| Hiệu suất hồi phục sinh lực | Đã có: Hồi máu, thêm phần tăng cho vật phẩm |
| Nội lực tăng | Linh lực tối đa |
| Hiệu suất hồi phục nội lực | Hồi linh lực |
| Xác suất bỏ qua trạng thái bất lợi | Kháng bất lợi |
| Giảm thời gian trạng thái bất lợi | Giữ nguyên, giữ công thức |

### Gộp vào chỉ số khác (12)

| Chỉ số gốc | Gộp vào | Vì sao |
| --- | --- | --- |
| Sát thương khi đánh chí mạng (tăng trực tiếp) | Sát thương chí mạng | Chỉ khác nhau khi địch có giảm chí mạng |
| Tốc độ tấn công | Hồi chiêu | Sát thương chính đến từ kỹ năng tự đánh, hồi chiêu đã là tốc độ đánh của chúng |
| Tỉ lệ né tránh nội, tỉ lệ né tránh ngoại (2 dòng) | Né tránh | Quái không chia nội công và ngoại công |
| Tỉ lệ hóa giải tấn công | Né tránh | Cùng là tỉ lệ bỏ qua cả đòn |
| Hóa giải sát thương | Thu nhỏ cuối cùng | Cùng giảm phần sát thương nhận |
| Công tuyệt học | Khuếch đại cuối cùng | Cùng nhân sát thương sau cùng |
| Giảm sát thương ngũ hành phải chịu | Thu nhỏ cuối cùng | Đòn của quái chưa mang hệ. Tách ra khi có |
| Xác suất bỏ qua trạng thái ngũ hành | Kháng bất lợi | Mọi hiệu ứng lên người chơi đều sẽ là ngũ hành |
| Giảm tỉ lệ trạng thái ngũ hành, giảm tỉ lệ trạng thái bất lợi (2 dòng) | Kháng bất lợi | Cùng làm hiệu ứng khó dính hơn, chỉ khác công thức |
| Giảm thời gian trạng thái ngũ hành | Giảm thời gian bất lợi | Như trên |

### Bỏ (6)

| Chỉ số gốc | Vì sao |
| --- | --- |
| Kháng chí mạng, giảm sát thương chí mạng | Quái không đánh chí mạng. Cho quái chí mạng thì người chơi chết bất ngờ, trong khi mọi đòn nặng đều đang có báo trước |
| Chính xác, bỏ qua né tránh, tỉ lệ bỏ qua né tránh kẻ địch | Quái không né. Cho quái né thì đánh trúng mà không ra số, rất khó chịu |
| Thủ tuyệt học | Chỉ để khắc công tuyệt học của địch, quái không có |

### Để sau (1)

| Chỉ số gốc | Khi nào |
| --- | --- |
| Bỏ qua kháng tính | Sau ngũ hành đợt 2, khi quái có hệ. Có thể thành "giảm bất lợi khi đánh hệ khắc mình" |

## Luật để không hỏng cân bằng

- **Trần sức mạnh tính theo tổng, không theo từng chỉ số.** Chí mạng chạm trần 40% và 300% đã là 1,8 lần sát thương, vượt cả trần 60% của mọi nguồn ngoài ván. Vì vậy sát thương, chí mạng, hồi chiêu và khuếch đại quy về một con số "sức đánh". Máu, né và thu nhỏ quy về một con số "sức chịu".
- **Né tránh không áp dụng cho đòn chỉ đỡ hoàn hảo mới thoát** (`crush`), để luật của đòn đó không đổi.
- **Né xong phải có khoảng nghỉ như vừa trúng đòn.** Hiện đòn chạm bị bỏ qua thì con quái thử lại ngay khung hình sau, nên né sẽ gần như vô ích nếu chỉ thêm một lần tung xúc xắc.
- **Chí mạng cần dấu hiệu riêng.** Màu vàng đang dành cho đòn chém và chiêu nặng, nên kỹ năng tự đánh chí mạng phải dùng dấu khác, có giới hạn số lượng để không rối mắt.
- **Độc và Thiêu đốt không chí mạng riêng,** vì chúng đã lấy theo sát thương của đòn gây ra.
- Kháng và giảm thời gian bất lợi chỉ hiện khi đã có hiệu ứng lên người chơi. Trước đó chúng không làm gì.
- Bảng chỉ số chia bốn nhóm như trên, mỗi dòng xem được đến từ nguồn nào.

## Thứ tự làm

1. Kháng bất lợi và giảm thời gian bất lợi: cùng ngũ hành đợt 2, khi người chơi bắt đầu dính hiệu ứng.
2. Chí mạng, né tránh, thu nhỏ, khuếch đại, hồi linh lực, lượt đổi thẻ: ngay trước đột phá Trúc Cơ, vì bốn phẩm dùng tới.
3. Sát thương theo loại đòn, linh lực tối đa, thời gian đỡ hoàn hảo: cùng trang bị ở Phase 9B, làm dòng thuộc tính.
