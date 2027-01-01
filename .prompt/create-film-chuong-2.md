# Prompt vẽ tranh phim và chân dung Chương 2

Mỗi ảnh một lần tạo. Đính kèm một tranh trong `public/assets/story/` (ví dụ `trieu_khoi_doi_chau.webp`) làm mẫu nét vẽ; cảnh có Đằng Lệ thì đính kèm thêm `public/assets/enemies/dang_le.webp`.
Sáu tranh cảnh đã có bản vẽ thật (2027-01-01, xoá dấu sao bằng `erase-mark.mjs`); hai chân dung cũng đã có bản vẽ thật. Muốn vẽ lại tranh thì vẽ xong chạy `node scripts/build-story-art.mjs scene <ảnh> <tên>` là ghi đè, không phải sửa code.

## Cảnh

Mỗi phim một tranh, ba đoạn lời lia trên cùng tranh đó (trái, phải, toàn cảnh), nên đặt chi tiết chính ở cả hai bên.

### chuong2_mo

```text
Tranh minh hoạ tiên hiệp, cùng nét vẽ, ánh sáng và màu với ảnh mẫu đính kèm, khổ ngang 16:9 (1920x1080), không chữ, không khung. Một phần ba dưới để tối và ít chi tiết vì có phụ đề đè lên. Cảnh: Vương Lâm đứng bên trái trên đường núi lúc trời tờ mờ sáng, ngoái nhìn cổng sơn môn Hằng Nhạc; bên phải, phía xa dưới chân núi là bến chợ tu sĩ sáng đèn. Vương Lâm là thiếu niên gầy, tóc đen buộc cao, áo vải đệ tử ngoại môn.
```

### chuong2_no_cu

```text
Tranh minh hoạ tiên hiệp, cùng nét vẽ, ánh sáng và màu với ảnh mẫu đính kèm, khổ ngang 16:9 (1920x1080), không chữ, không khung. Một phần ba dưới để tối và ít chi tiết vì có phụ đề đè lên. Cảnh: Triệu Khôi bên trái quỳ một gối trước cổng lớn Đằng gia; bên phải một túi Linh Thạch ném xuống đất, miệng túi bung. Triệu Khôi giữ đúng mặt và trang phục như ảnh mẫu.
```

### chuong2_dang_le

```text
Tranh minh hoạ tiên hiệp, cùng nét vẽ, ánh sáng và màu với ảnh mẫu đính kèm, khổ ngang 16:9 (1920x1080), không chữ, không khung. Một phần ba dưới để tối và ít chi tiết vì có phụ đề đè lên. Cảnh: Đằng Lệ ngồi trên ghế bên trái, tay cầm mảnh tin, cười; bên phải là những đốm hồn bị xích; phía sau là thành họ Đằng trên núi. Đằng Lệ là công tử tu tà tóc đen dài, áo tím đen có giáp vai.
```

### chuong2_quyet_minh

```text
Tranh minh hoạ tiên hiệp, cùng nét vẽ, ánh sáng và màu với ảnh mẫu đính kèm, khổ ngang 16:9 (1920x1080), không chữ, không khung. Một phần ba dưới để tối và ít chi tiết vì có phụ đề đè lên. Cảnh: Đáy cốc đá hẹp đầy xương, sương xanh lạnh; những đốm hồn bị hút vào bóng tối, nơi hai con mắt khổng lồ mở ra phía trên Vương Lâm nhỏ bé. Vương Lâm là thiếu niên gầy, tóc đen buộc cao, áo vải đệ tử ngoại môn.
```

### chuong2_huyet_cuu

```text
Tranh minh hoạ tiên hiệp, cùng nét vẽ, ánh sáng và màu với ảnh mẫu đính kèm, khổ ngang 16:9 (1920x1080), không chữ, không khung. Một phần ba dưới để tối và ít chi tiết vì có phụ đề đè lên. Cảnh: Trời đỏ, khói thôn cháy tụ thành hình mặt người; Đằng Hoá Nguyên bên phải mở lá cờ hồn khổng lồ; bên trái Vương Lâm tóc dài bạc trắng nắm chặt miếng mộc bài gỗ. Đằng Hoá Nguyên là lão già cao gầy, tóc râu xám dài, áo bào đen viền tím.
```

### chuong2_ket

```text
Tranh minh hoạ tiên hiệp, cùng nét vẽ, ánh sáng và màu với ảnh mẫu đính kèm, khổ ngang 16:9 (1920x1080), không chữ, không khung. Một phần ba dưới để tối và ít chi tiết vì có phụ đề đè lên. Cảnh: Một viên châu đá nhỏ hút lấy một đốm sáng, miếng mộc bài gỗ rơi bên cạnh; ánh sáng nổ giữa trời đỏ; xa xa là khe nứt không gian đầy xác cổ.
```

## Chân dung

### giao_viec

```text
Chân dung nhân vật tiên hiệp, cùng nét vẽ với ảnh mẫu đính kèm, nửa người, nhìn thẳng hơi nghiêng, nền trắng tinh, không chữ, không khung, ảnh vuông. Nhân vật: tu sĩ trung niên làm nghề buôn tin, đội nón lá, áo vải nâu, ánh mắt tính toán.
```

### hoa_nguyen

```text
Chân dung nhân vật tiên hiệp, cùng nét vẽ với ảnh mẫu đính kèm, nửa người, nhìn thẳng hơi nghiêng, nền trắng tinh, không chữ, không khung, ảnh vuông. Nhân vật: lão tổ cao gầy, tóc và râu xám dài, áo bào đen viền tím, mắt đỏ sẫm, vẻ lạnh và tàn nhẫn.
```

Xử lý chân dung: `node scripts/build-story-art.mjs portrait <ảnh> <tên> <x,y,cạnh>`.
