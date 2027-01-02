# Nhật ký thay đổi

Số version hiện ở nút góc trên bên trái của game, đọc từ `package.json`. Mục mới nhất nằm trên cùng.

Mỗi mục ghi `## <version> - <ngày> <giờ> - <tiêu đề>`, giờ Việt Nam (GMT+07:00). Mỗi gạch đầu dòng bắt đầu bằng một thẻ: [Tính năng], [Sửa lỗi], [Cân bằng], [Save], [Giao diện], [Công cụ dev] hoặc [Tài liệu]. Giờ của các bản đến 0.16.2 lấy theo commit, nên những bản commit chung có giờ giống nhau.

## 0.250.0 - 2027-01-03 00:16 - Chơi 2 người trên nhánh thử

- [Tính năng] Chơi 2 người có lại trên nhánh `feat/co-op-2-nguoi`, để thử cho ổn trước khi đưa vào bản chính.

## 0.249.0 - 2027-01-03 00:14 - Tạm gỡ chơi 2 người

- [Tính năng] Chơi 2 người tạm được gỡ để thử thêm cho ổn định, sẽ mở lại sau.

## 0.248.0 - 2027-01-02 23:53 - Chơi 2 người: đủ tính năng như chơi một mình

- [Tính năng] Trận chơi chung có vật phẩm rơi (ai chạm trước thì được) và rương tinh anh (một người mở, cả hai cùng có thưởng).
- [Tính năng] Sự kiện và nhiệm vụ giữa trận là của chung: ai làm cũng tính.
- [Tính năng] Mỗi người tự chọn thẻ Cơ Duyên. Quái mạnh thêm theo trung bình điểm thẻ của hai người.
- [Tính năng] Thẻ Nghịch Thiên xuất hiện trong trận chung, Thiên Phạt chỉ nhắm người đã lấy thẻ.
- [Tính năng] Chiêu đã tiến hóa dùng được trong trận chung, theo ô lưu của từng người.
- [Giao diện] Nhãn đếm giờ chọn thẻ dời lên mép trên, không đè lên bảng thẻ và bảng rương.

## 0.247.1 - 2027-01-02 22:48 - Chơi 2 người: hết lệch vì đồ vỡ

- [Sửa lỗi] Chơi chung không còn bị dừng trận vì đồ vỡ trên sân rơi Linh Khí khác nhau giữa hai máy. Trong trận chung, đồ trên sân chỉ để ngắm.

## 0.247.0 - 2027-01-02 22:22 - Chơi 2 người: cứu bạn và phần thưởng

- [Tính năng] Một người gục thì đồng đội đứng trong vòng 3 giây để cứu, đứng dậy với 30% máu. Cả hai cùng gục là thua.
- [Tính năng] Mỗi người nhận Linh Thạch, trang bị và nguyên liệu của riêng mình; quái và boss thêm 60% máu.
- [Tính năng] Bạn chơi mất kết nối thì người còn lại chơi tiếp một mình.
- [Tính năng] Thấy máu đồng đội, mũi tên chỉ hướng đồng đội, và màn hình đi theo đồng đội khi mình đang gục.

## 0.246.0 - 2027-01-02 22:17 - Chơi 2 người: chiêu Q, E, R

- [Tính năng] Trận chung dùng được chiêu Q của skin và hai chiêu mang theo ở E, R, mỗi người theo bộ của mình.

## 0.245.0 - 2027-01-02 22:03 - Chơi 2 người: lên cấp, mỗi người chọn thẻ

- [Tính năng] Trận chung dùng chung XP, cùng lên cấp và mỗi người tự chọn thẻ của mình trong 15 giây; kỹ năng thường chạy cho cả hai.

## 0.244.0 - 2027-01-02 21:30 - Chơi 2 người: đòn riêng, đạn và boss

- [Tính năng] Trận chung có đủ đòn riêng, đạn, vũng độc của quái và có boss cuối ải; đòn nhắm vào người gần hơn.

## 0.243.0 - 2027-01-02 21:00 - Chơi 2 người: cùng đánh quái thường

- [Tính năng] Bản thử: hai người cùng đánh quái bằng đòn chém, đỡ và lướt. Quái đuổi người gần nhất, cả hai gục thì thua.
- [Tính năng] Hai máy cùng tính một trận và chỉ gửi nút bấm; máy này chờ máy kia thì báo lên màn hình, hai máy lệch nhau thì dừng trận.

## 0.242.1 - 2027-01-02 20:36 - Chơi 2 người: thử được bằng hai trình duyệt trên máy

- [Công cụ dev] Khi chạy dev server, hai trình duyệt khác nhau (kể cả cửa sổ ẩn danh) tìm được phòng của nhau.

## 0.242.0 - 2027-01-02 20:22 - Chơi 2 người: phòng và thấy nhau di chuyển

- [Tính năng] Bản thử đầu của chơi 2 người ở các ải trong chương: bấm Chơi 2 người trong bảng Chọn Ải, tạo phòng và gửi mã cho bạn, hai người vào cùng sân và thấy nhau chạy, lướt, chém. Chưa có quái, chưa dùng được chiêu, không có thưởng.

## 0.241.0 - 2027-01-02 19:55 - Cẩm Nang theo kịp game

- [Tính năng] Cẩm Nang, mục Ải và yêu ma: chọn được bậc Thường, Khó, Hiểm; mỗi ải có lực chiến đề xuất, kháng và né, giờ tinh anh ra, đồ rơi; mỗi quái, tinh anh, boss có máu, sát thương và hệ nào đánh đau hơn hay yếu đi, lấy thẳng từ số trong game.
- [Tính năng] Cẩm Nang thêm mục Thôn và chế tạo (trang bị, cường hóa, luyện đan, tiến hóa chiêu, Thể Tu, treo thưởng, xếp hạng) và phần Cực Cảnh, sự kiện giữa trận.
- [Sửa lỗi] Cẩm Nang và tab Phím bấm thêm các phím G, X và 1 tới 3; sửa lời về lưu tiến trình và chỗ rơi Huyền Tinh.
- [Tài liệu] Mục lục kế hoạch ghi thêm những gì đã làm tới bản 0.240.0.

## 0.240.0 - 2027-01-02 16:35 - Bảng xếp hạng

- [Tính năng] Bảng xếp hạng Cảnh giới và Lực chiến, xem được từ menu, trong thôn (phím X) và ở bảng tạm dừng.

## 0.239.0 - 2027-01-02 15:45 - Đăng nhập mới chơi, tạm khoá ô lưu

- [Save] Phải đăng nhập mới vào chơi được. Đăng ký mới thì tiến trình đang có trên máy được chép sang tài khoản.
- [Giao diện] Tạm ẩn bảng ô lưu.

## 0.238.0 - 2027-01-02 15:35 - Ô tài khoản không nhập được file

- [Save] Đã đăng nhập thì không nhập file vào ô của tài khoản được nữa, để không quay lại tiến trình cũ. Xuất file vẫn dùng được, ô khách vẫn nhập như trước.

## 0.236.0 - 2027-01-02 14:45 - Đăng nhập thì dùng ô lưu của tài khoản

- [Save] Đã đăng nhập thì game chỉ hiện ô lưu của tài khoản, đăng xuất thì về ô khách. Đăng ký mới được chép ô khách sang, ô khách vẫn còn.
- [Giao diện] Bảng ô lưu ghi rõ đang xem ô của ai, và nút xoá báo là xoá cả trên tài khoản.

## 0.235.1 - 2027-01-02 14:25 - Hộp Tài khoản hết giữ lỗi cũ

- [Sửa lỗi] Báo lỗi đăng ký, đăng nhập được xoá khi sửa ô, đổi thẻ hoặc mở lại hộp thoại. Mật khẩu chưa đủ 8 ký tự thì dòng nhắc chuyển đỏ.

## 0.235.0 - 2027-01-02 13:02 - Tài khoản và lưu game online

- [Tính năng] Menu chính có nút Tài khoản: đăng ký và đăng nhập bằng tên với mật khẩu, ba ô lưu được đồng bộ giữa các máy. Không đăng nhập thì chơi như cũ.
- [Save] Máy và tài khoản khác nhau thì game hiện hai bản để chọn, bản còn lại được cất một bản sao trên máy.

## 0.234.3 - 2027-01-02 06:09 - Long Châu dẫn sét quay chậm lại

- [Cân bằng] Boss rồng Thanh Mộc Giao Long: trong chiêu Long Châu Dẫn Lôi, rồng bay chậm hơn (12 xuống 8) nên hai tia sét quay chậm đi khoảng một phần ba.

## 0.234.2 - 2027-01-02 12:23 - Trang Kỹ năng hết nhảy khi rê chuột

- [Sửa lỗi] Tab Bộ kỹ năng không còn trồi lên trụt xuống khi rê chuột qua các kỹ năng có mô tả dài ngắn khác nhau.

## 0.234.1 - 2027-01-02 12:17 - Icon vẽ tay cho chiêu đã tiến hóa

- [Giao diện] Thay năm icon ghép tạm của chiêu tiến hóa bằng tranh vẽ riêng.

## 0.234.0 - 2027-01-02 12:01 - Icon mới cho chiêu đã tiến hóa

- [Giao diện] Năm chiêu đã tiến hóa có icon riêng viền vàng, hiện ở HUD, trang Kỹ năng và các bảng chọn chiêu. Tab Tiến hóa xem trước icon mới.

## 0.233.1 - 2027-01-02 11:58 - Cửu Đằng Tỏa rộng hơn

- [Cân bằng] Cửu Đằng Tỏa: bán kính dây từ 3,1 lên 4,2, dây dày hơn và chùm đại đằng ở giữa to hơn.

## 0.233.0 - 2027-01-02 11:47 - Tiến hóa Trúc Cơ cho đủ năm chiêu ngũ hành

- [Tính năng] Băng Trùy thành Băng Liên Trận: vùng rộng hơn, cuối chiêu thêm một đợt gai lớn.
- [Tính năng] Thanh Đằng thành Cửu Đằng Tỏa: vùng rộng hơn, cuối chiêu đại đằng trồi ở giữa.
- [Tính năng] Trấn Sơn Ấn thành Tam Sơn Ấn: thêm hai ấn nhỏ giáng hai bên.
- [Tính năng] Nhất Kiếm Trảm thành Kiếm Khí Tam Phân: thêm hai đường kiếm nhỏ chém chéo.
- [Công cụ dev] Phòng thử thêm #thu/bang-lien, #thu/cuu-dang, #thu/tam-son, #thu/kiem-tam-phan.

## 0.232.0 - 2027-01-02 11:35 - Trang Kỹ năng (phím G)

- [Tính năng] Ở thôn và Phường thị bấm G để mở trang Kỹ năng, ba tab: Bộ kỹ năng, Tiến hóa, Yếu quyết (sắp có).
- [Giao diện] Bỏ Đài Công pháp ở Phường thị, việc tiến hóa chiêu chuyển vào tab Tiến hóa.

## 0.231.0 - 2027-01-02 11:01 - Mảnh công pháp và bản tiến hóa đầu tiên của Hoả Xà

- [Tính năng] Ải Chương 2 rơi Mảnh công pháp theo hệ: tinh anh 1 mảnh, thắng ải thêm 6 (Khó 9, Hiểm 12). Lệnh săn tinh anh ở bảng treo thưởng cho thêm 10 mảnh hệ tự chọn.
- [Tính năng] Đài Công pháp ở Phường thị: dùng 40 mảnh Hỏa và cần Trúc Cơ để tiến hóa Hoả Xà Thuật thành Tam Xà Bạo, giữ vĩnh viễn. Quạt lửa rộng hơn và ba đầu rắn nổ ở cuối đường.
- [Save] Ô lưu có thêm số mảnh và bậc tiến hóa; ô cũ bắt đầu từ 0.
- [Công cụ dev] Trainer thêm mảnh, Phòng thử có tình huống `#thu/tam-xa`.

## 0.230.1 - 2027-01-02 12:05 - Icon vẽ cho thẻ và tu vi mới

- [Giao diện] Icon vẽ cho Phá Địch, Hộ Thể Cương Khí, Ngũ Hành Cộng Minh, Lôi Dẫn, Kiếm Vực, Sát Tâm Quyết và Linh Hải Quyết.
- [Sửa lỗi] Linh Hải Quyết giờ tăng linh lực tối đa đúng như mô tả, thay vì tăng tốc độ hồi.

## 0.230.0 - 2027-01-02 11:30 - Cơ Duyên, dị tượng và tu vi mới

- [Tính năng] Thẻ Cơ Duyên mới: Phá Địch, Hộ Thể Cương Khí, Ngũ Hành Cộng Minh, Lôi Dẫn và Kiếm Vực.
- [Tính năng] Dị tượng mới: Mưa Sét (sét đánh cả bạn lẫn yêu ma) và Linh Triều (thêm XP, hồi chiêu nhanh hơn).
- [Tính năng] Tu vi mới khi lên cấp: Sát Tâm Quyết (chí mạng) và Linh Hải Quyết (linh lực tối đa).
- [Cân bằng] Tật Phong giờ còn gây 25 sát thương.
- [Cân bằng] Bỏ thẻ Phản Chấn, Dư Chấn và Linh Bạo.

## 0.229.4 - 2027-01-02 11:05 - Cơ Duyên, dị tượng và sự kiện gặp thường hơn

- [Cân bằng] Khả năng gặp thẻ Cơ Duyên ở mỗi mốc, dị tượng mỗi trận, sự kiện và nhiệm vụ giữa trận tăng từ 30% lên 35%.
- [Cân bằng] Dị tượng có thể xuất hiện ở cả ải chưa thắng và bậc Hiểm.

## 0.229.3 - 2027-01-02 02:05 - Bậc Khó và Hiểm nặng đòn hơn

- [Cân bằng] Bậc Khó: máu và sát thương của quái, tinh anh, boss từ ×1,3 lên ×1,4.
- [Cân bằng] Bậc Hiểm: máu và sát thương từ ×1,6 lên ×1,7.

## 0.229.2 - 2027-01-02 02:01 - Cường hóa tốn điểm hơn, đại trận nhẹ hơn

- [Cân bằng] Điểm cần để cường hóa tăng 20% ở mọi cấp, mọi bậc đồ. Đồ đã cường hóa giữ nguyên cấp.
- [Cân bằng] Sát thương mỗi cánh của Ngũ Hành Đại Trận giảm 10%.

## 0.229.1 - 2027-01-02 01:52 - Nút Bán nhiều đứng cạnh nút Bán

- [Giao diện] Nút Bán nhiều chuyển sang khung bên phải của Túi đồ, ngay cạnh nút Bán.

## 0.229.0 - 2027-01-02 01:45 - Bán nhiều trang bị, túi đầy hết vỡ bố cục, giá bán cao hơn

- [Tính năng] Túi đồ có nút Bán nhiều: tích từng món hoặc chọn nhanh đồ Phàm, Linh, xem tổng tiền rồi bán một lượt. Đồ đang mặc, đã khoá, đã cường hóa không bán được.
- [Sửa lỗi] Túi đồ gần đầy hoặc có món đang chờ không còn bóp lưới trang bị xuống một dải hẹp.
- [Cân bằng] Giá bán trang bị tăng 30%, gồm cả đồ đang có trong túi.

## 0.228.1 - 2027-01-02 01:12 - Bảng Tab gọn lại

- [Giao diện] Thẻ ở bảng Tab chỉ còn số liệu, không còn mô tả kỹ năng.
- [Sửa lỗi] Tab Kỹ năng trong trận chỉ hiện kỹ năng bạn đã chọn, kể cả ở Luyện tập.

## 0.228.0 - 2027-01-02 00:55 - Bảng Tab hiện đủ thông số kỹ năng

- [Giao diện] Bảng Tab rộng hơn, có hai trang Trận này và Chỉ số, đổi trang bằng phím ← →. Tiêu đề ghi tên ải và cấp nhân vật.
- [Tính năng] Trang Trận này: mỗi chiêu và kỹ năng mang vào trận là một thẻ ghi đủ thông số của cấp hiện tại, số gốc và số sau buff; kèm Ngũ Hành Đại Trận, dòng kích hoạt bộ trang bị, tu vi và thẻ.
- [Giao diện] Trang Chỉ số chia ba cột Tấn công, Phòng thủ, Tiện ích.

## 0.227.1 - 2027-01-02 00:42 - Tinh anh cuối mạnh hơn

- [Cân bằng] Tinh anh cuối của mọi trận ngắn thêm 25% máu, 10% sát thương, đi nhanh hơn 5%, hồi đòn riêng nhanh hơn 10%.
- [Cân bằng] Tinh anh cuối có thêm 5% kháng chí mạng và 5% né tránh gốc; chỉ số Chính xác trừ được phần né này.

## 0.227.0 - 2027-01-02 00:29 - Chương 1 rơi đan phương

- [Tính năng] Ải Chương 1 rơi hiếm đan phương Hồi Xuân Đan và Tĩnh Tâm Đan; linh dược vẫn chỉ rơi ở Chương 2.

## 0.226.0 - 2027-01-01 22:12 - Bảng tổng kết hai cột

- [Giao diện] Bảng thắng, thua rộng ra và chia hai cột: chiến lợi phẩm, mục tiêu kế tiếp bên trái, sát thương bên phải. Đầu bảng và hàng nút đứng yên, ô chiến lợi phẩm gọn hơn.
- [Giao diện] Nguồn sát thương dưới 1% ghi "<1%". Máy cảm ứng không còn nhắc bấm phím C.

## 0.225.2 - 2027-01-01 21:55 - Sửa chữ tràn thẻ lên cấp

- [Sửa lỗi] Dòng chỉ số dài trên thẻ lên cấp (thẻ Nghịch Thiên Phệ Linh) xuống hàng trong thẻ, không còn tràn ra ngoài.

## 0.225.1 - 2027-01-01 21:29 - Ngưng Khí chạy nhanh hơn

- [Cân bằng] Tốc độ chạy cơ bản lúc Ngưng Khí tăng từ 4,0 lên 4,2. Trúc Cơ vẫn chạy 4,5.

## 0.225.0 - 2027-01-01 21:26 - Mã hoá ô lưu

- [Save] Ô lưu trong trình duyệt được mã hoá và có chữ ký. Bị sửa hoặc hỏng thì game tự lấy lại bản sao tốt gần nhất. Bản lưu cũ được chuyển sang dạng mới, không mất tiến độ.

## 0.224.0 - 2027-01-01 21:08 - Phường thị sống động hơn

- [Tính năng] Nam tu sĩ, nữ tu hái thuốc, phu khuân vác và đứa trẻ cầm kẹo hồ lô đi lại trong chợ; gặp người chơi chắn đường thì đứng lại chờ.
- [Tính năng] Bà bán trà và ông bán bánh bao đứng bên quầy, đưa tay mời khi có khách tới gần.
- [Tính năng] Phường thị có bồ câu mổ thóc (chạy tới thì bay lên), mèo, chó, vịt bơi, hạc đậu bến và cá nhảy trên sông.
- [Giao diện] Thêm dây đèn lồng, cờ phướn, quán trà, lò bánh bao, xe hàng, sọt linh thảo và liễu rủ. Thuyền ở bến bập bềnh, thỉnh thoảng có tu sĩ ngự kiếm bay ngang.

## 0.223.1 - 2027-01-01 20:44 - Rà lại Thần Thể

- [Giao diện] Đầy Vương Thể thì tab Thể Tu mở thẳng vào Thần Thể, kể cả khi đã đầy Thần Thể. Nền Thần Thể chạy mượt hơn.

## 0.223.0 - 2027-01-01 20:32 - Danh hiệu, hào quang và nền Thần Thể

- [Tính năng] Đầy Vương Thể hoặc Thần Thể thì có danh hiệu rực lửa trên đầu nhân vật, nằm trên dòng cảnh giới.
- [Tính năng] Hào quang Thần Thể: cột khí lam sau lưng, đốm sáng dày hơn và tia điện. Tắt được trong Cài đặt.
- [Giao diện] Tab Thần Thể có nền riêng: trời đêm, pháp tướng khổng lồ, trận đồ bát quái, sét và linh khí cuộn lên.

## 0.222.1 - 2027-01-01 20:24 - Lướt chấn sóng cho chạy nhanh

- [Cân bằng] Lướt dội được sóng thì chạy nhanh hơn 15% trong 2 giây, có vệt ngọc dưới chân. Không cộng dồn.

## 0.222.0 - 2027-01-01 20:18 - Thần Thể và Lướt chấn sóng

- [Tính năng] Cây Thể Tu mở cấp Thần Thể khi đã đầy Vương Thể: 10 huyệt trên Nhâm mạch, tổng 28 điểm.
- [Tính năng] Đủ 60 điểm thì cú lướt (phím Shift) thành Lướt chấn sóng: dội một vòng sóng hất lùi quái thường và gây sát thương nhỏ, hồi 3 giây. Tinh anh và boss không bị đẩy.
- [Cân bằng] Thắng lần đầu các ải Chương 2 cho điểm Thể Tu (tổng 21 điểm). Ải đã thắng trước đó được nhận bù.
- [Tài liệu] docs/plan/phase-09c ghi lại đợt Thần Thể.

## 0.221.2 - 2027-01-01 20:01 - Hình ba người ở Phường thị, hàng tab Túi đồ đứng yên

- [Giao diện] Chưởng quầy, người giao việc và lão thuyết thư có hình vẽ chính thức.
- [Sửa lỗi] Hàng tab ở Túi đồ không còn dịch chuyển hay co giãn khi đổi tab.

## 0.221.1 - 2027-01-01 19:49 - Icon Yêu Hạch

- [Giao diện] Yêu Hạch có icon vẽ chính thức.

## 0.221.0 - 2027-01-01 19:47 - Người ở Phường thị và Sổ ký ức

- [Tính năng] Phường thị có chưởng quầy, người giao việc và lão thuyết thư. Lại gần thì họ chào theo tiến độ của bạn, bấm F mở cửa hàng, bảng treo thưởng hoặc sổ ký ức. Còn thưởng chưa lĩnh thì người giao việc có dấu vàng.
- [Tính năng] Sổ ký ức: xem lại phim và đọc lại lời thoại đã qua.
- [Tài liệu] Lời nhắc vẽ ba người ở .prompt/create-npc-phuong-thi.md, trong lúc chờ dùng hình tạm.

## 0.220.0 - 2027-01-01 19:18 - Yêu Hạch

- [Tính năng] Vật phẩm Yêu Hạch: thắng ải có boss ở Chương 2 chắc chắn nhận một viên. Xem trong Túi đồ, để dành cho độ kiếp Kết Đan.
- [Tài liệu] Lời nhắc vẽ icon Yêu Hạch ở .prompt/create-yeu-hach.md.

## 0.219.7 - 2027-01-01 19:03 - Tinh anh cuối không xoá Truy nã

- [Cân bằng] Toán truy sát chỉ rút lui khi boss ra. Tinh anh cuối của ải ngắn xuất hiện thì chúng vẫn ở lại và vẫn có thưởng.

## 0.219.6 - 2027-01-01 19:01 - Truy nã theo số quái đã hạ

- [Cân bằng] Thanh Truy nã đầy theo phần quái bạn đã hạ: đánh hăng thì bị săn sớm, hạ dưới một nửa số quái thì thoát.
- [Cân bằng] Boss ra thì toán truy sát rút lui, không còn thưởng.

## 0.219.5 - 2027-01-01 18:52 - Hình Bạch phát chính thức

- [Giao diện] Vương Lâm tóc bạc có hình vẽ riêng: áo tro viền đỏ huyết, hai tay không, niệm ấn và ra chưởng.
- [Giao diện] Khung thoại dùng chân dung tóc bạc khi đã Bạch phát.

## 0.219.4 - 2027-01-01 18:42 - Bạch phát đánh bằng chỉ, chưởng và ấn

- [Tính năng] Vương Lâm tóc bạc không chém kiếm nữa: đòn đánh thường lần lượt là điểm chỉ, chưởng và đại ấn. Tầm đánh và sát thương giữ nguyên.

## 0.219.3 - 2027-01-01 16:19 - Icon vẽ mới cho luyện đan, Truy nã, thử thách

- [Giao diện] Linh dược, đan, đan phương, ấn Truy nã và ấn thử thách dùng tranh vẽ.

## 0.219.2 - 2027-01-01 16:16 - Ấn Cực Cảnh vẽ mới

- [Giao diện] Ấn Cực Cảnh dùng tranh vẽ: vành sắt, huyết nhãn mở dần theo sát ý, vành lửa; chữ "Tử" thư pháp mới.

## 0.219.1 - 2027-01-01 16:05 - Toán truy sát đông gấp đôi

- [Cân bằng] Truy nã gọi 2 thủ lĩnh và 6 gia tướng; sét "Tử" và cú nổ Cực Cảnh không đụng tới họ.

## 0.219.0 - 2027-01-01 16:03 - Bạch phát

- [Tính năng] Thắng ải 7 thì tóc Vương Lâm bạc trắng. Trang Nhân vật đổi lại tóc đen được; không đổi chỉ số.

## 0.218.0 - 2027-01-01 15:58 - Truy nã

- [Tính năng] Ải 5 tới 7 có thanh Truy nã: đầy thì thủ lĩnh truy sát Đằng gia và 3 gia tướng kéo tới.
- [Tính năng] Hạ thủ lĩnh được Linh Thạch, Huyền Tinh, linh dược, có khi cả đan phương.

## 0.217.0 - 2027-01-01 15:51 - Thêm lượt Cực Cảnh, Trúc Cơ chạy nhanh hơn

- [Cân bằng] Đánh quái được bật Cực Cảnh 2 lần; boss cuối ra vẫn thêm 2 lần.
- [Cân bằng] Đột phá Trúc Cơ thì tốc độ chạy cơ bản tăng từ 4 lên 4,5.

## 0.216.2 - 2027-01-01 15:46 - Bảng Thử thách không còn trồi lên xuống

- [Sửa lỗi] Đổi bộ lọc không còn làm thanh tiến độ và các thẻ dời lên xuống.

## 0.216.1 - 2027-01-01 15:42 - Chỉ số trang bị chia theo cột

- [Giao diện] Chỉ số từ trang bị chia cột Tấn công, Phòng thủ, Tiện ích; màn rộng thì Kích hoạt bộ là cột thứ tư.

## 0.216.0 - 2027-01-01 15:33 - Tab Thử thách mới, Phím bấm trong Cài đặt

- [Giao diện] Tab Thử thách rộng hết màn, lọc theo nhóm và trạng thái, thẻ ba cột có thanh tiến độ; khung phải có hình, tiến độ và nút đi tới nơi làm.
- [Tính năng] Cài đặt có tab Phím bấm: bàn phím, chuột bấm thử được và danh sách nút tay cầm.
- [Tính năng] Chuyển qua lại giữa Nhân vật, Trang bị và Chế tạo bằng nút hoặc phím C, H.
- [Giao diện] Bỏ nút số version trong trận; bảng Debug chỉ có khi chạy trên máy.
- [Sửa lỗi] Ấn sát ý không còn bị huy hiệu cấp che.

## 0.215.4 - 2027-01-01 15:17 - Khối chỉ số trang bị không cuộn

- [Giao diện] Khối chỉ số và Kích hoạt bộ hiện đủ mọi dòng, không cuộn; sáu ô và nhân vật nằm cao hơn và đứng yên.
- [Giao diện] Các bộ đang mặc xếp ngang bên dưới bảng chỉ số.

## 0.215.3 - 2027-01-01 15:14 - Màn Trang bị không còn xê lên xuống

- [Sửa lỗi] Khối chỉ số trang bị cao cố định, nên nhân vật và sáu ô đứng yên khi bảng thêm hay bớt dòng.

## 0.215.2 - 2027-01-01 15:08 - Chỉnh màn Trang bị

- [Giao diện] Sáu ô đang mặc hiện cấp cường hóa, bậc NK hoặc TC và tên bộ có màu riêng.
- [Giao diện] Khối Kích hoạt bộ cuộn trong khung, không còn cắt chữ ở mép dưới; bảng chỉ số thoáng hơn.
- [Giao diện] Ô đan đang chọn sáng vàng rõ hơn; danh sách đan có nhãn ô cạnh số viên và câu gợi ý mới.

## 0.215.1 - 2027-01-01 15:04 - Sửa lưới đồ ở Nhân vật bị đè lên nhau

- [Sửa lỗi] Ở Nhân vật, tab Trang bị, khi có nhiều món cùng ô thì các hình không còn đè lên nhau; lưới cuộn để xem hết.

## 0.215.0 - 2027-01-01 14:56 - Túi đồ chi tiết hơn và thử thách chế tạo, luyện đan

- [Giao diện] Khung phải Túi đồ có câu tả món, công dụng, đan phương dùng linh dược và nguồn thu thập dạng thẻ.
- [Giao diện] Lưới Túi đồ có vạch màu ở đáy ô, số loại và nút Sắp xếp theo phẩm, số lượng hoặc tên.
- [Tính năng] Thêm 13 thử thách về luyện đan, dùng đan, cường hóa, chuyển, tách và Huyền Tinh.

## 0.214.0 - 2027-01-01 14:29 - Ba ô đan và bảng tác dụng

- [Tính năng] Ba ô đan ở bảng Nhân vật, tab Trang bị; số ô là phím 1, 2, 3 trong trận và đứng yên khi tháo ô khác.
- [Tính năng] Trong trận có thẻ ở góc trên bên trái cho từng đan đang tác dụng, kèm số giây và vạch thời gian.
- [Save] Đan mang theo được lưu thành ba ô cố định; ô lưu cũ được chuyển sang.

## 0.213.2 - 2027-01-01 14:25 - Bảng báo và nút của trang Luyện đan

- [Sửa lỗi] Bảng Đan thành, Nổ lò nằm giữa thân lò, không còn che thẻ linh dược; dây linh khí chạm khít thẻ.
- [Giao diện] Nút luyện ghi lý do bị khoá; chưa có viên nào thì không bấm Mang vào trận được; khay linh dược và chỗ rơi có khung nền.

## 0.213.1 - 2027-01-01 14:21 - Ảnh lò đan vẽ tay

- [Giao diện] Trang Luyện đan dùng lò đan đồng xanh vẽ tay thay cho lò tạm.

## 0.213.0 - 2027-01-01 14:14 - Lò đan và cây công thức

- [Giao diện] Trang Luyện đan làm lại: danh sách đan phương có bộ lọc bên trái, lò đan với cây linh dược nối lên đan dược bên phải.
- [Giao diện] Khi luyện có luồng sáng chạy theo dây vào lò, lò rực lên, rồi bảng báo đan thành hoặc nổ lò kèm âm thanh; bấm để bỏ qua.

## 0.212.0 - 2027-01-01 13:32 - Tụ Tinh Trận và Túi đồ gọn gàng

- [Giao diện] Trang Ghép tinh có hai khung lưới viên theo bậc, Tụ Tinh Trận hiện công thức, nút chuyển Ghép hoặc Tách, chọn ×1, ×10, Tối đa.
- [Giao diện] Ghép, tách có chớp sáng, viên nhận được nảy lên, số đếm chạy và tiếng chuông pha lê.
- [Giao diện] Túi đồ chỉ bày món đang có, tab trống có lời chỉ chỗ kiếm; khung phải có nguồn thu thập.
- [Tính năng] Đan luyện được và bốn linh dược mới đã nằm trong Túi đồ; ghép, luyện được dẫn thẳng sang Chế tạo.

## 0.211.0 - 2027-01-01 13:25 - Luyện đan

- [Tính năng] Luyện đan ở màn Chế tạo: bốn linh dược, sáu đan phương Phàm phẩm, 80% thành công, thất bại chỉ mất Linh Thạch.
- [Tính năng] Mang tối đa ba loại đan vào trận, uống bằng phím 1, 2, 3, mỗi loại một viên.
- [Tính năng] Quái, tinh anh và boss Chương 2 rơi linh dược và đan phương.
- [Giao diện] Thương Các thêm trang Đan phương và Thu mua linh dược.
- [Save] Ô lưu thêm linh dược, đan phương, đan và đan mang theo.
- [Công cụ dev] Trainer thêm mục Luyện đan; Phòng thử thêm tình huống dan-duoc.

## 0.210.0 - 2027-01-01 13:05 - Chương 1 rơi Huyền Tinh Ngưng Khí

- [Tính năng] Các ải Chương 1 rơi Huyền Tinh Ngưng Khí, dùng để cường hóa đồ Ngưng Khí.
- [Sửa lỗi] Tách trả đúng bậc Huyền Tinh đã bỏ vào; khay tinh tự mở bậc đang có viên.

## 0.209.1 - 2027-01-01 12:50 - Cường hóa cần nhiều điểm hơn

- [Cân bằng] Điểm cần để lên mỗi cấp cường hóa tăng 1,5 lần.

## 0.209.0 - 2027-01-01 12:45 - Hình riêng cho trang bị Trúc Cơ

- [Giao diện] Bộ Phượng Diệm và Thương Hải có 12 hình mới, không còn dùng chung hình với đồ Ngưng Khí.

## 0.208.0 - 2027-01-01 12:50 - Màn Tách Huyền Tinh gọn và an toàn hơn

- [Giao diện] Huyền Tinh nhận lại bày trong ô vuông riêng, không còn bị cắt; tab Tách rộng hơn, túi trống thu một dòng, thanh cuộn mảnh.
- [Tính năng] Tách món đang mặc hoặc từ +5 có cảnh báo đỏ; tách xong có tiếng và viên nhận lại loé lên.

## 0.207.1 - 2027-01-01 12:40 - Lời nhắc vẽ icon trang bị Trúc Cơ

- [Công cụ dev] Thêm lời nhắc vẽ 12 icon cho bộ Phượng Diệm và Thương Hải; script cắt icon nhận tên bộ.

## 0.207.0 - 2027-01-01 12:45 - Màn Chuyển cường hóa mới

- [Giao diện] Tab Chuyển chia hai cột "Chọn món nguồn", "Chọn món đích"; khung phải so sánh hai món cạnh nhau, ghi rõ món nguồn mất gì.
- [Tính năng] Chuyển cường hóa hỏi xác nhận trước, có hiệu ứng truyền năng lượng và tiếng chuông.

## 0.206.0 - 2027-01-01 12:15 - Màn Cường hóa hai cột và mức hoàn theo tỉ lệ

- [Cân bằng] Thất bại hoàn theo bậc tỉ lệ, từ 10% tới 80%; bỏ phần +5% sau mỗi lần thất bại. Tỉ lệ thấp hơn phần điểm đã bỏ nên đập nhiều lần ở mức thấp không còn lời.
- [Giao diện] Tab Cường hóa chia hai cột: đồ bên trái, lò luyện và Huyền Tinh (lưới 5x2) bên phải; thêm nút +25%, 100%, Xóa hết.
- [Giao diện] Thanh tỉ lệ đổi màu, biển báo thành công hoặc thất bại, viên vào lò nảy lên, món đang chọn viền vàng, nhãn bậc ghi "TC".

## 0.205.0 - 2027-01-01 11:55 - Ghép và tách Huyền Tinh

- [Tính năng] Tab Huyền Tinh của Túi đồ bấm vào viên để ghép lên hoặc tách xuống một cấp, mỗi lần 1, 10 hoặc tối đa. Màn Chế tạo dùng cùng các nút này.

## 0.204.0 - 2027-01-01 11:45 - Sao cường hóa và dòng kích hoạt

- [Tính năng] Mỗi món có ba dòng kích hoạt mở ở +4, +8, +10: kiếm và ngọc bội thiên công, đạo quan và đạo bào thiên thủ, hộ uyển và đạo hài tiện ích. Cộng ngoài trần của trang bị. Số liệu chưa đo bằng máy cân bằng.
- [Sửa lỗi] Lò luyện cao hơn, viên Huyền Tinh trong lò không còn bị cắt.
- [Giao diện] Mười sao lóng lánh dưới tên trang bị, đổi màu theo mốc +1, +3, +6, +9.

## 0.203.4 - 2027-01-01 11:35 - Icon Huyền Tinh vẽ tay

- [Giao diện] Mười cấp Huyền Tinh dùng icon vẽ riêng, cấp càng cao càng to và hoành tráng.

## 0.203.3 - 2027-01-01 11:29 - Icon trang bị to hơn

- [Giao diện] Icon trang bị trong ô lớn hơn, nhãn "Trúc" nhỏ lại để không che hình.

## 0.203.2 - 2027-01-01 11:27 - Lọc bậc trong túi

- [Giao diện] Khối "Trong túi" ở màn Chế tạo lọc được theo Tất cả, Ngưng Khí, Trúc Cơ.

## 0.203.1 - 2027-01-01 11:35 - Chỉnh màn Chế tạo

- [Giao diện] Danh sách đồ chia hai hàng "Đang mặc" và "Trong túi", có nhãn "Mặc" và bộ lọc theo ô.
- [Sửa lỗi] Icon không còn đè lên nhau; hàng tab và lò luyện đứng yên khi đổi món.
- [Giao diện] Bỏ Huyền Tinh dư điểm thì hỏi xác nhận; món đã +10 vẫn xem được chỉ số.
- [Cân bằng] Điểm cần để cường hóa tăng: đồ Trúc Cơ từ 10 (+1) tới 28.000 (+10), đồ Ngưng Khí bằng một nửa.

## 0.203.0 - 2027-01-01 12:10 - Huyền Tinh và cường hóa trang bị

- [Tính năng] Màn Chế tạo mới (phím H ở thôn và Phường thị, hoặc nút Cường hóa trong Túi đồ). Cường hóa đồ tới +10: bỏ Huyền Tinh vào lò để tăng tỉ lệ thành công. Thất bại giữ nguyên cấp, hoàn 70% Linh Thạch và Huyền Tinh, lần sau thêm 5%.
- [Tính năng] Huyền Tinh mười cấp, ghép 3 viên thành 1 viên cấp kế. Rơi ở các ải Chương 2 từ quái con, tinh anh và boss; Thương Các bán thêm cho người đã Trúc Cơ.
- [Tính năng] Chuyển cường hóa sang món cùng ô (lên bậc cao hơn thì còn một nửa cấp) và tách lấy lại 70% Huyền Tinh đã tiêu.
- [Cân bằng] Mỗi cấp cường hóa cộng 4% (+1 tới +4), 6% (+5 tới +7), 10% (+8 tới +10) chỉ số của món, tổng 64% ở +10. Trần chỉ số giữ nguyên. Số liệu chưa đo bằng máy cân bằng.
- [Giao diện] Món đã cường hóa hiện số cấp trên icon, phải tách Huyền Tinh trước khi bán hoặc ghép.
- [Save] Ô lưu có thêm Huyền Tinh; món cũ bắt đầu từ +0.

## 0.202.0 - 2027-01-01 10:30 - Phim và thoại Chương 2

- [Tính năng] Đoạn cầu nối trong thôn sau khi hạ Thanh Mộc Giao Long, thoại trước trận, trong trận và sau khi thắng cho các ải Chương 2.
- [Tính năng] Sáu phim có lồng tiếng và tranh riêng: mở chương, bốn ải có boss và kết chương.
- [Sửa lỗi] Ải vừa có phim vừa có thoại trước trận không còn bỏ qua phim.

## 0.201.2 - 2027-01-01 01:59 - Đường bay sét Tử

- [Giao diện] Mỗi tia sét "Tử" quấn quanh người vài vòng, lượn khắp sân rồi mới lao vào quái; tia đã phóng bay nốt cả khi Cực Cảnh hết.

## 0.201.1 - 2027-01-01 01:54 - Nhịp sét Tử

- [Cân bằng] Sét "Tử" bay tới từng con, dừng một chút rồi mới sang con kế; mỗi lần bật tối đa 3 tia, cách nhau 3 giây. Chữ "Tử" chỉ hiện một lần.

## 0.201.0 - 2027-01-01 01:51 - Sét Tử

- [Tính năng] Đang Cực Cảnh, sét đỏ tự nhảy qua tối đa 10 quái con mỗi đợt và giết chúng, kèm chữ "Tử" và tiếng hô. Boss và tinh anh không bị.

## 0.200.2 - 2027-01-01 01:46 - Giới hạn lượt Cực Cảnh

- [Cân bằng] Mỗi trận bật Cực Cảnh được 1 lần; boss cuối ra thì thêm 2 lần. Ấn sát ý ghi số lượt còn lại.

## 0.200.1 - 2027-01-01 01:27 - Cực Cảnh mạnh hơn và có giao diện mới

- [Cân bằng] Đỡ hoàn hảo nạp 50% thanh sát ý, lướt xuyên đòn 20%; đánh trúng boss cũng nạp.
- [Cân bằng] Cực Cảnh kéo dài 10 giây: sát thương tăng 60%, nhanh hơn 50%, hồi lại chiêu, không bị đánh khựng.
- [Tính năng] Lúc bật, sát ý nổ quanh người: xoá đạn, hất và choáng quái, boss khựng 3 giây.
- [Giao diện] Ấn sát ý hình huyết nhãn, chữ Cực Cảnh lớn, viền màn hình nổi sét, hào quang và bóng mờ đỏ.

## 0.200.0 - 2027-01-01 01:13 - Cực Cảnh

- [Tính năng] Thanh sát ý: hạ quái, đỡ hoàn hảo và lướt xuyên đòn để tích, đầy thì bấm V (tay cầm: R3) để vào Cực Cảnh 6 giây.
- [Tính năng] Cực Cảnh chạy, chém và hồi chiêu nhanh hơn 30%, đòn đầu trúng boss làm nó khựng. Mở sau khi hạ ải Thôn cháy.

## 0.199.0 - 2027-01-01 01:17 - Xem trước chỉ số của thẻ

- [Tính năng] Rê chuột (hoặc chọn bằng bàn phím, tay cầm) vào thẻ lên cấp, thẻ Cơ Duyên hay thẻ thưởng trong rương để xem chỉ số hiện tại và sau khi nhận, tính cả các thẻ đang có.
- [Công cụ dev] Phòng thử có tình huống `#thu/xem-truoc-the`.

## 0.198.2 - 2027-01-01 00:57 - Thôn ở ải 7 và 8 dễ đi hơn

- [Sửa lỗi] Bỏ trận trụ giữa sân ở ải 7 và 8 Chương 2, không còn bị kẹt khi đang đánh.
- [Giao diện] Trời ải 8 bớt đỏ.

## 0.198.1 - 2027-01-01 00:51 - Đằng Hoá Nguyên dễ đọc và né hơn

- [Cân bằng] Trụ hồn của Vạn Hồn Thiên La đứng gần giữa sân hơn, ít máu hơn, và lâu hơn mới nổ (13 giây), nên phá kịp cả ba.
- [Tính năng] Cú nổ Vạn Hồn Thiên La báo bằng vòng vàng: đỡ đúng lúc vòng khép thì không mất máu.
- [Cân bằng] Sóng của Cửu U Chưởng bắt đầu chậm một nhịp và lan chậm bằng nửa trước.

## 0.198.0 - 2027-01-01 00:29 - Đằng Hoá Nguyên có hình và bộ đòn riêng

- [Tính năng] Đằng Hoá Nguyên hiện bằng hình vẽ riêng, có âm khí, khói và đầu hồn bay quanh người.
- [Tính năng] Bốn đòn mới: Cửu U Chưởng (bàn tay đập xuống, sóng lan, để lại hố làm chậm), Hồn Phiên quét (nửa này rồi nửa kia, để lại khói độc), xích hồn toả tia làm chậm, và vòng hồn khép.
- [Tính năng] Còn 1:20 lão tung Che Trời (bàn tay khổng lồ đổ theo ô), còn 0:40 là Vạn Hồn Thiên La (phá trụ hồn để mở vòng an toàn).

## 0.197.0 - 2026-12-31 23:30 - Thôn cháy và trận trụ đủ giờ

- [Tính năng] Ải 7 và 8 Chương 2 đánh ngay trong thôn của Chương 1: ải 7 đang cháy, ải 8 còn tro và trời đỏ.
- [Tính năng] Ải 7 kết bằng Hồn Nô Đầu Đàn, phóng xích làm chậm và gọi hồn rơi.
- [Tính năng] Đằng Hoá Nguyên ở ải 8 không hạ được: trụ đủ 2 phút là thắng, càng về sau lão càng dữ. Đòn riêng của lão sẽ làm ở đợt sau.

## 0.196.1 - 2026-12-31 22:25 - Icon Ngũ Hành Đại Trận không còn bị che

- [Sửa lỗi] Trong trận, hoa văn cạnh số cấp không còn đè lên icon Ngũ Hành Đại Trận.

## 0.196.0 - 2026-12-31 22:16 - Linh lực tăng theo tu luyện

- [Tính năng] Linh lực tối đa gốc 100, tăng theo tu luyện: Ngưng Khí tầng 9 là 140, tu trọn Trúc Cơ là 185. Lướt và đỡ tốn lượng điểm như cũ nên tu càng cao càng dùng được nhiều lần.
- [Giao diện] Cầu linh lực hiện số điểm, giá lướt và đỡ ghi theo phần trăm, trang Tu luyện hiện linh lực tối đa.

## 0.195.1 - 2026-12-31 22:10 - Cửu Thiên Giáng Long khoá làn sớm hơn

- [Cân bằng] Làn đỏ của Cửu Thiên Giáng Long đuổi theo người chơi ngắn hơn và khoá sớm hơn, nên có thêm thời gian né.

## 0.195.0 - 2026-12-31 21:52 - Ngũ Hành Đại Trận mới và cân bằng phần thưởng

- [Tính năng] Ngũ Hành Đại Trận hồi nhanh dần theo hệ thấp nhất: cấp 1 đến 5 là 6, 5, 4, 3, 2 giây, tối thượng 2 giây.
- [Cân bằng] Trận rộng thêm 30% và gây thêm 20% sát thương.
- [Cân bằng] Linh Thạch kiếm trong trận tăng 20% ở mọi ải.
- [Cân bằng] Tinh anh giữa trận rơi trang bị với tỉ lệ 50%, tinh anh cuối rơi 1 đến 2 món, boss rơi 1 đến 3 món.
- [Cân bằng] Máu và sát thương quái ở bậc Khó là ×1,3 (trước ×1,5), bậc Hiểm ×1,6 (trước ×2).
- [Giao diện] Bảng chọn kỹ năng có icon Ngũ Hành Đại Trận và nút "!" xem thông tin. Trong trận, icon kèm hồi chiêu nằm bên trái số cấp.

## 0.194.2 - 2026-12-31 22:15 - Hình mới cho quái con Chương 2

- [Giao diện] Mười một quái con Chương 2 có hình vẽ riêng, mỗi con có dáng ra đòn riêng, thay cho hình tạm nhuộm màu.

## 0.194.1 - 2026-12-31 16:50 - Máu Đằng Lệ và Thôn Hồn Thú

- [Cân bằng] Đằng Lệ và Thôn Hồn Thú có khoảng 30.000 máu khi ra trận ở bậc Thường, thay cho mức quá trâu trước đó.

## 0.194.0 - 2026-12-31 13:37 - Vạn Hồn Phiên

- [Tính năng] Đằng Lệ còn 30% máu thì cắm Vạn Hồn Phiên giữa sân: xích hồn quay quanh cờ, quỷ thủ chộp từ đất, rồi Hồn Diệt nổ toàn sân. Phá ba trụ hồn để mở vòng an toàn và làm hắn choáng.

## 0.193.0 - 2026-12-31 13:12 - Thôn Hồn Thú hung dữ hơn, hai boss Chương 2 trâu hơn

- [Tính năng] Thôn Hồn Thú có Tia Phệ Hồn: gầm, tụ cầu năng lượng rồi bắn tia suốt 3 giây quét theo bạn. Chạy vòng, lướt hoặc giữ đỡ tới hết.
- [Tính năng] Thêm cọc đá trồi năm hướng, và từ nửa máu là miệng khổng lồ giữa sân hút bạn trong lúc đá rơi.
- [Tính năng] Há miệng hút xong có thêm sóng chấn động chừa khe; vòng hồn ra ba lượt, khe xoay dần.
- [Cân bằng] Đằng Lệ và Thôn Hồn Thú được chỉnh lại máu và ra chiêu nhanh hơn 25%; sát thương giữ nguyên.
- [Giao diện] Thôn Hồn Thú toả âm khí màu ngọc, đá vỡ và hồn bay quanh người.

## 0.192.1 - 2026-12-31 12:53 - Thôn Hồn Thú có hình riêng

- [Giao diện] Thôn Hồn Thú thôi mượn hình Yêu Vương: con thú đá có hàm há phát sáng, đủ dáng hút, nhả hồn, đào đất và vọt lên.

## 0.192.0 - 2026-12-31 12:44 - Đằng Lệ u ám và khó hơn

- [Giao diện] Quanh Đằng Lệ có âm khí: khói đen, lửa hồn, đầu hồn bay vòng, trời tối đi. Nửa máu thêm xích hồn, và đầu lâu khổng lồ hiện sau lưng lúc tung tuyệt kỹ.
- [Tính năng] Đòn mới Câu Hồn Xích kéo người chơi lại gần (lướt để tránh). Roi quét xong còn bổ dọc, để lại hồn hoả cháy trên sàn.
- [Tính năng] Cờ hồn thành trận năm lá nối xích: chạm xích mất máu, đánh vỡ cờ để mở đường.
- [Tính năng] Nửa máu có tuyệt kỹ Vạn Hồn Phệ Thiên: trời hồn dội từng mảng ô, ô an toàn đổi mỗi đợt.
- [Cân bằng] Đằng Lệ ra đòn nhanh hơn và đau hơn khoảng 15%.

## 0.191.1 - 2026-12-31 12:38 - Đằng Lệ có hình riêng

- [Giao diện] Đằng Lệ thôi mượn hình Triệu Khôi: có hình vẽ riêng với roi xương, dáng quất roi, nuốt hồn, gầm và quỳ gục.

## 0.191.0 - 2026-12-31 11:06 - Thôn Hồn Thú có đòn riêng

- [Tính năng] Thôn Hồn Thú (Chương 2, ải 6) thôi dùng đòn của Cửu U Yêu Vương: há miệng hút người và quái vào rồi táp, nhả hồn thành vòng khép có khe, và lao cắn.
- [Tính năng] Còn nửa máu, nó lặn xuống đất, đuổi theo rồi trồi lên dưới chân hai lần.
- [Giao diện] Thôn Hồn Thú tạm dùng hình Yêu Vương nhuộm xanh, chờ hình riêng.
- [Công cụ dev] Tình huống #thu/thon-hon và #thu/thon-hon-2.

## 0.189.1 - 2026-12-31 16:53 - Sửa bài chơi thử độc Độc Chu

- [Công cụ dev] Bài chơi thử độc của Độc Chu chờ đúng trần kháng 60% (đã nâng từ bản 0.170.0).

## 0.189.0 - 2026-12-31 16:40 - Quái con Chương 2 có bộ mặt riêng

- [Tính năng] Chương 2 có 11 quái con mới thay quái mượn của Chương 1: Hồn Nô, Tán tu cướp, Gia tướng họ Đằng, Phù sư họ Đằng, Nỏ thủ họ Đằng, Thiết Khôi, Huyết Lang, Chướng Thiềm, Vụ Xà, Oán Hỏa, Cốt Ma.
- [Tính năng] Đòn mới: quăng xiềng làm chậm, đao bay đi rồi quay về, đâm thương và quăng lưới giữ chân, trận ba lá bùa gọi sét, ba mũi tên liền, chuỳ xích, vồ để lại vệt máu cháy, nhảy toả vũng độc, lặn vào sương, oán hỏa bổ nhào, gai xương mọc thành hàng.
- [Giao diện] 11 con tạm dùng hình cũ nhuộm màu, chờ hình riêng.
- [Công cụ dev] Tình huống #thu/quai-c2.

## 0.183.1 - 2026-12-31 09:36 - Khoá nội dung Trúc Cơ, thêm Linh Thạch Chương 1

- [Sửa lỗi] Còn Ngưng Khí thì không còn vào được ải Chương 2 và Phường thị. Nút ở bảng Chọn Ải ghi rõ cần đột phá Trúc Cơ.
- [Sửa lỗi] Đồ Trúc Cơ phải đột phá rồi mới mặc được. Bản lưu đang mặc đồ Trúc Cơ khi còn Ngưng Khí thì đồ được tháo về túi.
- [Cân bằng] Linh Thạch nhặt được và thưởng thắng lần đầu ở các ải Chương 1 tăng 10%.

## 0.183.0 - 2026-12-31 01:36 - Hai bộ trang bị Trúc Cơ

- [Tính năng] Đồ Trúc Cơ có hai bộ riêng: Phượng Diệm (công) và Thương Hải (thủ), mỗi bộ sáu món.
- [Tính năng] Phượng Diệm 4 món: Thiên Hỏa, hạ 25 quái thì cầu lửa rơi xuống chỗ đông. Thương Hải 4 món: Thủy Thuẫn, khiên định kỳ, vỡ thì đóng băng quanh người.
- [Giao diện] Đồ Trúc Cơ có huy hiệu riêng ở góc ô.
- [Save] Đồ Trúc Cơ đã nhặt được chuyển sang bộ mới cùng hệ.
- [Công cụ dev] Trainer phát được đồ Trúc Cơ; thêm tình huống #thu/trang-bi-truc-co.

## 0.182.0 - 2026-12-31 01:17 - Xem trước mọi cảnh giới, Khó và Hiểm nhẹ hơn

- [Tính năng] Trang Cảnh giới chuyển được giữa Ngưng Khí và Trúc Cơ; cảnh giới chưa đạt thì chỉ xem trước.
- [Cân bằng] Máu và sát thương quái bậc Khó còn ×1,5 (trước ×1,8), bậc Hiểm còn ×2 (trước ×2,5).
- [Sửa lỗi] Lần đầu thắng Linh Mạch Cổ Đàm không còn bị giảm Linh Thạch khi đã Trúc Cơ.
- [Sửa lỗi] Chính xác được tính vào lực chiến.

## 0.181.4 - 2026-12-31 01:00 - Tách dòng chính và dòng phụ của trang bị

- [Giao diện] Thẻ món đồ tách Dòng chính (khung vàng, số to) khỏi Dòng phụ.

## 0.181.3 - 2026-12-31 00:57 - Đại Trận hồi nhanh hơn, nhấp đúp để mặc đồ

- [Cân bằng] Ngũ Hành Đại Trận bày lại sau 8 giây thay vì 12 giây.
- [Tính năng] Nhấp đúp vào một món trang bị là mặc luôn, ở Túi đồ và ở bảng Nhân vật.

## 0.181.2 - 2026-12-31 00:54 - Diệt yêu cần nhiều hơn, tranh ở khung chi tiết

- [Cân bằng] Diệt yêu: lệnh đầu cần 2.000 yêu ma, mỗi lệnh sau thêm 1.000.
- [Giao diện] Khung chi tiết của Bảng treo thưởng hiện tranh của việc đang chọn.

## 0.181.1 - 2026-12-31 00:51 - Tranh cho ba tấm bia treo thưởng

- [Giao diện] Ba việc săn trên Bảng treo thưởng có tranh riêng: bầy yêu lang, ma tướng và cờ trấn sơn.

## 0.181.0 - 2026-12-31 00:35 - Treo thưởng khó dần, Trainer gọn lại

- [Cân bằng] Mỗi lần lĩnh, lệnh săn kế cần nhiều hơn và thưởng cao hơn. Từ lệnh thứ 4 chỉ tính bậc Khó, từ lệnh thứ 7 chỉ tính bậc Hiểm.
- [Công cụ dev] Trainer chia ba trang, có nút cho từng cấp Trúc Cơ và cho bảng treo thưởng.
- [Tài liệu] Lời nhắc vẽ tranh thẻ cho ba loại nhiệm vụ treo thưởng.

## 0.180.0 - 2026-12-31 00:26 - Bảng treo thưởng theo phong cách tiên hiệp

- [Giao diện] Ba lệnh săn thành ba tấm bia treo có icon riêng, thanh tiến độ, phần thưởng và nhãn "Nhận ngay" khi xong.
- [Giao diện] Khung bên phải có trận đồ bát quái xoay, trạng thái, số lần đã lĩnh và nhãn phím Esc.
- [Tính năng] Lĩnh thưởng: Linh Thạch bay lên số dư, số chạy tăng, có tiếng chuông và thẻ lật thành lệnh mới.
- [Save] Ô lưu nhớ số lần đã lĩnh từng việc săn.

## 0.179.0 - 2026-12-30 23:45 - Phường thị, nơi nghỉ của Chương 2

- [Tính năng] Phường thị: chợ tu sĩ trên bến đá, nhỏ hơn thôn. Sang bằng truyền tống trận sau khi Chương 2 mở, có Thương Các, viên châu của Tư Đồ Nam và đường vào ải.
- [Tính năng] Bảng treo thưởng: ba việc săn ở các ải Chương 2, đủ số thì lĩnh Linh Thạch, lĩnh xong lại treo tiếp.
- [Save] Ô lưu có thêm tiến độ bảng treo thưởng; ô cũ bắt đầu từ 0.

## 0.178.0 - 2026-12-30 23:38 - Sân Đằng gia, Quyết Minh Cốc và tranh Chương 2

- [Tính năng] Ải 4 và 5 đánh ở ngoại thành Đằng gia, ải 6 ở Quyết Minh Cốc.
- [Giao diện] Chương 2 trên bản đồ có tranh riêng.

## 0.177.4 - 2026-12-30 23:29 - Một dáng ngồi thiền trên đạo đài

- [Giao diện] Mọi skin đều ngồi thiền cùng một dáng trên đạo đài.

## 0.177.3 - 2026-12-30 23:24 - Đạo Đài dễ đọc hơn, nền vẽ mới và dáng ngồi thiền

- [Giao diện] Chỉ số Trúc Cơ xếp hai cột, danh sách bậc tự cuộn tới bậc kế và ghi phần cộng thêm.
- [Giao diện] Nhãn Sơ, Trung, Hậu kì sáng theo kì hiện tại và nối tới ba tầng đài. Tiêu đề khung tách hai dòng.
- [Giao diện] Nền đạo đài là tranh vẽ mới. Skin Bạch Bào ngồi thiền trên đài.
- [Giao diện] Khuếch đại cuối và Thu nhỏ cuối đổi tên thành Sát thương cuối và Giảm thương cuối.
- [Sửa lỗi] Trang Chỉ số không còn lặp dòng khi đã tu bậc Trúc Cơ.

## 0.177.2 - 2026-12-30 23:08 - Danh hiệu Trúc Cơ có Sơ, Trung, Hậu kì

- [Giao diện] Dòng cảnh giới trên đầu nhân vật và trang Chỉ số ghi thêm Sơ, Trung hoặc Hậu kì sau danh hiệu Trúc Cơ.

## 0.177.1 - 2026-12-30 23:04 - Màn Đạo Đài cho Trúc Cơ

- [Giao diện] Đã đột phá Trúc Cơ thì trang Tu luyện là đạo đài chín tầng trong đan điền, có nền mới. Mỗi bậc tu đắp thêm một tầng kèm vòng sáng.

## 0.177.0 - 2026-12-30 22:46 - Chương 2 Huyết cừu (đợt 1) và tu luyện Trúc Cơ

- [Tính năng] Chương 2 có 8 ải, mở sau khi hạ Thanh Mộc Giao Long. Đang mượn sân và quái của Chương 1, boss mới tạm dùng đòn của Triệu Khôi và Cửu U Yêu Vương.
- [Tính năng] Quái Chương 2 kháng và sợ từng hệ, và né đòn. Chỉ số mới Chính xác trừ vào tỉ lệ né.
- [Tính năng] Đột phá Trúc Cơ rồi thì tu tiếp 9 bậc Sơ, Trung, Hậu kì bằng Linh Thạch.
- [Tính năng] Ải Chương 2 rơi trang bị bậc Trúc Cơ, nhiều hơn và mạnh hơn. Túi chứa được 100 món.
- [Cân bằng] Đã Trúc Cơ và hạ rồng thì ải Chương 1 cho ít Linh Thạch và trang bị hơn (còn 40%, 60%, 80% theo bậc).

## 0.176.0 - 2026-12-30 22:45 - Mang đủ 4 kỹ năng mới vào ải, rương cho cả tu vi mới

- [Tính năng] Vào ải phải mang ít nhất 4 kỹ năng thường (không tính E, R). Thiếu thì bảng Bộ kỹ năng hiện số đang có; áp dụng cả Luyện tập.
- [Tính năng] Rương tinh anh cho được mọi tu vi, kể cả tu vi chưa lấy, bên cạnh nâng kỹ năng đang có. Rương vẫn không dạy kỹ năng mới.
- [Cân bằng] Thử thách Đại Đạo Chí Giản và Nhất Kiếm đếm số kỹ năng học trong trận thay cho số kỹ năng mang vào.

## 0.175.0 - 2026-12-30 21:20 - Sân Tâm Hải cho trận Tâm ma

- [Tính năng] Trận Tâm ma có sân riêng: đài tròn đá đen khắc trận đồ giữa mặt nước, soi bóng cả hai (mức đồ hoạ Cao), mảnh đá và mảnh ký ức trôi quanh.
- [Tính năng] Tâm ma còn nửa máu thì trời chuyển đỏ, đài nứt, sét đánh xa và viền đài vỡ chìm, vùng đi lại hẹp bớt.
- [Cân bằng] Sân Tâm ma rộng hơn một chút lúc đầu và không còn dựng rào trận pháp.

## 0.174.1 - 2026-12-30 21:10 - Dòng cảnh giới gọn hơn

- [Giao diện] Cảnh giới trên đầu nhân vật bỏ Sơ, Trung, Hậu kì; số tầng viết nhỏ hơn, màu vàng.

## 0.174.0 - 2026-12-30 20:35 - Tâm ma mạnh hơn, file lưu, buff trang bị và Thể Tu

- [Tính năng] Ô lưu xuất được ra file đã mã hoá và nhập lại được.
- [Tính năng] Tâm ma dùng thêm Giáng Long Chưởng và Hoán Vũ (mưa làm nó chạy nhanh hơn, không làm chậm người chơi).
- [Tính năng] Chọn hai chiêu E, R ngay ở tab Độ kiếp.
- [Giao diện] Cảnh giới hiện trên đầu nhân vật, chữ chuyển màu và lấp lánh.
- [Cân bằng] Máu Tâm ma 6000. Phẩm Thiên, Địa, Nhân cho trúng tối đa 5, 7, 10 đòn; thử thách Đạo Tâm Vững Vàng theo mốc 7 đòn.
- [Cân bằng] Trang bị: trần chỉ số tăng khoảng một nửa (tỉ lệ chí mạng giữ 25%), thưởng bộ hai món 10%.
- [Cân bằng] Thể Tu: huyệt máu 5%, linh lực 8%, chí mạng 0,3% mỗi huyệt; huyệt lướt, đỡ, đẩy lùi mạnh thêm.
- [Cân bằng] Năm ải 5 phút: Khó đánh 6 phút trần cấp 18, Hiểm đánh 7 phút trần cấp 21.

## 0.173.0 - 2026-12-30 16:58 - Buff Thẻ Nghịch Thiên, thêm quái ải ngắn, thưởng cấp bậc Khó và Hiểm

- [Cân bằng] Thẻ Nghịch Thiên mạnh hơn: Huyết Tế +40% sát thương, Phệ Linh +60%, Nghịch Mệnh +25%; hồi chiêu, tốc chạy, né và sống lại của các thẻ khác cũng chỉnh lại.
- [Cân bằng] Phệ Linh vẫn hồi máu khi nhặt được Đan Dược.
- [Cân bằng] Quái nhiều hơn 20% ở các ải 5 phút.
- [Cân bằng] Bậc Khó nhận thêm 15% XP và tăng trần 3 cấp; bậc Hiểm thêm 30% XP và 5 cấp.

## 0.172.0 - 2026-12-30 16:15 - 19 thử thách mới

- [Tính năng] Thêm 19 thử thách: chiến đấu, tu luyện và trang bị, cột mốc; mỗi cái thêm 1 điểm Thể Tu.
- [Giao diện] Thử thách cộng dồn, Vương Thể, Đủ Bộ và Ngưng Khí hiện tiến độ; huyệt bị gỡ do đổi giá thì báo một lần.
- [Cân bằng] Đầy Vương Thể cần 32 điểm, huyệt Bách Hội phải Trúc Cơ mới khai mở được.
- [Save] Ô lưu có thêm bộ đếm quái đã hạ, trận thắng và lần ghép phẩm; huyệt tiêu quá số điểm được gỡ để chọn lại.

## 0.171.4 - 2026-12-30 16:00 - Thể Tu: mỗi chỉ số một màu

- [Giao diện] Chỉ số của huyệt và bảng tổng hiệu quả có icon và màu riêng, trùng màu với trang bị.

## 0.171.3 - 2026-12-30 16:00 - Thể Tu: nhìn rõ trạng thái huyệt, bảng tổng hiệu quả

- [Giao diện] Huyệt đã mở, mở được, còn khoá khác hẳn nhau; rê vào là thấy tên và giá; huyệt cuối to hơn; có đế trận pháp dưới chân.
- [Giao diện] Bảng tổng hiệu quả Thể Tu, dấu tích cho huyệt đã mở, nhãn Hoàn tất và chấm nhắc khi còn huyệt mở được.

## 0.171.2 - 2026-12-30 16:00 - Thể Tu: thêm chí mạng, chỉ số mạnh hơn, sửa lỗi

- [Cân bằng] Bỏ hồi máu; mỗi huyệt cộng 0,2% tỉ lệ chí mạng (đủ 12 huyệt là 2,4%).
- [Cân bằng] Máu, linh lực, lướt né, đỡ đòn và chống đẩy lùi của các huyệt đều mạnh hơn.
- [Sửa lỗi] Lướt trong thôn không còn để phân thân đứng kẹt lại; vòng hồi lướt bắt đầu đầy; tay cầm chọn được từng huyệt.

## 0.171.1 - 2026-12-30 17:00 - Thể Tu: thân người mới, mạch khắp người

- [Giao diện] Thể Tu thành tab con trong Tu luyện, cạnh Cảnh giới, Thần Thông và Đạo Tâm (hai lối sau chưa mở).
- [Giao diện] Thân người vẽ mới; 12 huyệt trải khắp chân, thân, tay, đầu, khai mở tới đâu mạch toả sáng tới đó.

## 0.171.0 - 2026-12-30 16:30 - Cây Thể Tu: Vương Thể

- [Tính năng] Bảng Nhân vật có trang Thể Tu: 12 huyệt trên thân người, khai mở tới đâu kinh mạch sáng tới đó. Đầy 24 điểm đạt Vương Thể.
- [Tính năng] Vương Thể: lướt để lại phân thân dụ quái rồi nổ, kèm hào quang (tắt được trong Cài đặt).
- [Tính năng] Điểm đến từ Trúc Cơ, thắng lần đầu các ải lớn và thử thách; ô lưu cũ được nhận bù. Tẩy điểm miễn phí.

## 0.170.1 - 2026-12-30 15:20 - Cuộn gọn trong túi, con trỏ kiếm khi đánh

- [Sửa lỗi] Thanh cuộn chỉ nằm trong khung danh sách đồ, giao diện không còn nhảy hay xê khi nó hiện.
- [Sửa lỗi] Túi trống chỉ còn một câu báo.
- [Giao diện] Con trỏ chuột trong trận là thanh phi kiếm, chiêu nhắm theo mũi kiếm.

## 0.170.0 - 2026-12-30 15:10 - Lọc và sắp xếp trang bị

- [Tính năng] Túi đồ và bảng Nhân vật lọc trang bị theo phẩm, kèm số món mỗi phẩm; lựa chọn được nhớ.
- [Giao diện] Nút sắp xếp: phẩm cao, lực chiến, mới nhận, theo ô, theo bộ. Món đang mặc luôn đứng đầu.

## 0.169.0 - 2026-12-30 14:45 - Túi đầy tự ghép, ải bớt gắt

- [Tính năng] Túi đầy thì tự ghép đồ Phàm, Linh, tốn Linh Thạch như ghép tay và báo đã ghép gì.
- [Tính năng] Đồ Địa, Thiên không vừa túi được giữ chờ chỗ, không còn tự bán.
- [Giao diện] Báo túi gần đầy từ 50 món ở thôn, Túi đồ và bảng tổng kết; giá khi đổi đồ có dấu chấm hàng nghìn.
- [Cân bằng] Quái Thường chỉ tăng 10, 15 và 20% theo ải; lực chiến đề xuất hạ theo.
- [Cân bằng] Hồi chiêu không xuống dưới 40% thời gian gốc.
- [Công cụ dev] Thêm tình huống Phòng thử trang bị.

## 0.168.0 - 2026-12-30 14:20 - Trang bị mạnh hơn, ải khó hơn

- [Cân bằng] Điểm chỉ số của trang bị nhân năm và phần cộng tăng mạnh, mỗi chỉ số có trần riêng.
- [Cân bằng] Quái từ Khảo hạch trở đi trâu và đánh đau hơn 10 đến 30%. Bậc Khó ×1,8, bậc Hiểm ×2,5.
- [Cân bằng] Lực chiến đề xuất của các ải được tính lại.
- [Save] Trang bị đã có được quy sang thang điểm mới.

## 0.167.2 - 2026-12-30 14:05 - Gọn lại giao diện trang bị

- [Giao diện] Dòng chỉ số trên món dùng nền tối chung; chấm, thanh và số theo màu phẩm của dòng, kèm điểm bốc trên mức tối đa.
- [Sửa lỗi] Thanh của dòng chỉ số giờ dài đúng theo điểm bốc trên mức tối đa của phẩm.
- [Sửa lỗi] Hồi máu trên trang bị ghi theo phần trăm, không còn làm tròn thành 0,01/s.
- [Giao diện] Mục bộ có số món và kim cương tiến độ, túi có ô trống, ô đang chọn giữ màu phẩm, nút Mặc và Ghép đổi sang biển ngọc sáng.

## 0.167.1 - 2026-12-30 13:55 - Sửa chỉ số hiện sai sau khi đổi đồ

- [Sửa lỗi] Mặc, tháo, bán hay ghép trang bị thì tab Chỉ số, lực chiến và Chọn Ải cập nhật ngay, không còn giữ số của món đã tháo.

## 0.167.0 - 2026-12-30 13:45 - Dòng chỉ số trang bị mới, chỉnh độ khó

- [Tính năng] Mỗi trang bị có một dòng cố định theo ô và các dòng ngẫu nhiên theo phẩm, mỗi dòng có phẩm và điểm riêng; thanh dưới dòng cho biết bốc cao hay thấp.
- [Cân bằng] Sát thương tinh anh cuối ở Khe Linh Mạch giảm 25%, quái Lối vào hậu sơn đánh nhẹ hơn 10%.
- [Cân bằng] Boss Ngoại môn dậy sóng và Linh Mạch Cổ Đàm giảm 25% máu.
- [Cân bằng] Lực chiến đề xuất của bậc Khó và Hiểm thấp hơn.

## 0.166.0 - 2026-12-30 13:05 - Icon trang bị và lực chiến đề xuất

- [Giao diện] Mười hai món trang bị có hình riêng của hai bộ Liệt Hỏa và Huyền Thủy.
- [Tính năng] Chọn Ải cho biết sức bạn so với ải (Dễ, Vừa sức, Khó) theo lực chiến đề xuất. Chỉ để gợi ý, không khoá ải.
- [Tính năng] Kích hoạt bộ cũng được tính vào lực chiến.
- [Công cụ dev] `scripts/build-gear-icons.py` cắt tấm icon nền xanh thành từng file.

## 0.165.0 - 2026-12-30 11:26 - Trang bị: đồ rơi, túi, kích hoạt bộ và ghép phẩm

- [Tính năng] Boss và tinh anh rơi trang bị. Sáu ô, bốn phẩm Phàm, Linh, Địa, Thiên, mười hai món có tên thuộc bộ Liệt Hỏa và Huyền Thủy. Bậc Khó, Hiểm ra đồ tốt hơn.
- [Tính năng] Túi đồ (phím B ở thôn) có tab Trang bị: mặc, tháo, so sánh, khoá, bán. Túi chứa 60 món, đầy thì đổi ở bảng tổng kết hoặc tự bán.
- [Save] Bản lưu thêm túi trang bị.
- [Giao diện] Bảng Túi đồ và Thương Các trên màn hẹp: khung chi tiết nằm dưới.
- [Công cụ dev] Trainer phát và xoá trang bị; thêm lệnh check:gear.
- [Tính năng] Kích hoạt bộ. Liệt Hỏa: đủ 2 món thêm 6% sát thương hệ Hỏa, đủ 4 món quái đang cháy chết thì nổ lan. Huyền Thủy: đủ 2 món thêm 6% hồi linh lực, đủ 4 món đỡ hoàn hảo đóng băng quái xung quanh. Có hào quang quanh người.
- [Tính năng] Ghép ba món cùng ô cùng phẩm và Linh Thạch (500, 2.000, 8.000) thành một món phẩm cao hơn ở Túi đồ.
- [Giao diện] Bảng Chọn Ải ghi trang bị có thể rơi và tỉ lệ. Bảng Nhân vật có lực chiến.
- [Giao diện] Bảng Nhân vật (phím C) thêm trang Trang bị: sáu ô quanh nhân vật, so sánh ▲▼ với món đang mặc, mặc, tháo, khoá ngay tại chỗ.
- [Giao diện] Mỗi chỉ số trang bị một icon và một màu, dùng chung ở Túi đồ và bảng tổng kết.
- [Giao diện] Tổng chỉ số từ trang bị so với trần và tiến độ hai bộ.

## 0.163.0 - 2026-12-30 11:00 - Động phủ bế quan

- [Giao diện] Nơi bế quan thành động phủ ở phía tây thôn: vách đá, cửa động có phù ấn, hai thác nước đổ xuống hồ sen, đèn đá, linh thạch và bệ tụ linh.

## 0.162.0 - 2026-12-30 10:45 - Đài truyền tống trận giữa thôn

- [Giao diện] Truyền tống trận chuyển vào giữa thôn, thay cái giếng: đài đá rộng, tám trụ gắn linh thạch, trận đồ bát quái, tinh thể lơ lửng và cột sáng.
- [Tính năng] Mỗi lần về thôn, nhân vật xuất hiện ngay cạnh truyền tống trận. Riêng lần đầu sau phim mở đầu vẫn ở trước cửa nhà để gặp cha.

## 0.161.5 - 2026-12-30 10:31 - Chơi lại giữ nguyên dị tượng

- [Cân bằng] Bấm Chơi lại thì giữ nguyên dị tượng của trận trước. Rời trận rồi vào lại mới bốc mới.

## 0.161.4 - 2026-12-30 10:24 - Sương mù làm mạnh hệ Thủy, dị tượng thưa hơn

- [Cân bằng] Trong Sương mù, sát thương hệ Thủy của người chơi tăng 20%.
- [Giao diện] Luật của Trăng máu ghi đúng là quái di chuyển nhanh hơn 10%.
- [Cân bằng] Tỉ lệ một trận có dị tượng giảm từ 50% còn 30%.

## 0.161.3 - 2026-12-30 10:07 - Sương mù làm yếu hệ Hỏa

- [Cân bằng] Trong Sương mù, sát thương hệ Hỏa của người chơi giảm 20%, gồm cả thiêu đốt.

## 0.161.2 - 2026-12-30 10:06 - Sương đậm hơn một chút

- [Cân bằng] Độ đục của Sương mù tăng từ 68% lên 75%.

## 0.161.1 - 2026-12-30 10:03 - Gọn bảng dị tượng, sương thưa hơn

- [Giao diện] Bảng báo dị tượng thu thành một hàng gọn dưới thanh ải và chỉ ở lại 4 giây.
- [Cân bằng] Sương mù thưa hơn: vòng nhìn rõ rộng hơn, ngoài vòng vẫn lờ mờ thấy quái.

## 0.161.0 - 2026-12-30 09:59 - Dị tượng mỗi trận

- [Tính năng] Ải đã từng thắng thì khoảng một nửa số trận có dị tượng, bốc lúc vào trận. Không có ở bậc Hiểm, Luyện tập và Tâm ma.
- [Tính năng] Trăng máu: trời đỏ, quái chạy nhanh hơn 10% và đánh đau hơn 20%, Linh Thạch trong trận ×1,5.
- [Tính năng] Sương mù: chỉ thấy rõ một vòng quanh mình, cảnh báo đòn, đạn và mũi tên chỉ hướng vẫn hiện, Linh Thạch trong trận ×1,25.
- [Giao diện] Bảng báo tên và luật lúc vào trận, huy hiệu cạnh thanh ải để xem lại, thêm mục trong Cẩm Nang.
- [Công cụ dev] Trainer (F8) ép được dị tượng cho ván sau và đổi giữa trận; Phòng thử có `#thu/trang-mau` và `#thu/suong-mu`.

## 0.160.0 - 2026-12-30 01:45 - Đi menu bằng tay cầm

- [Tính năng] Menu, chọn ải, bảng thẻ, rương, tổng kết, cài đặt, túi đồ, Thương Các, bảng Nhân vật, thoại và phim đều dùng được bằng tay cầm: chữ thập chọn, A xác nhận, B quay lại, X nút chính, LB và RB đổi tab.
- [Tính năng] Ở thôn: X nói chuyện và mở chỗ đang đứng gần, Y mở túi đồ, View mở bảng nhân vật.
- [Giao diện] Khung vàng quanh mục đang chọn và dòng gợi ý nút, chỉ hiện khi đang dùng tay cầm.
- [Sửa lỗi] Nút đang giữ lúc bảng mở hoặc đóng không còn tự thành đòn, phải nhả rồi bấm lại.

## 0.159.0 - 2026-12-30 01:25 - Chơi trong trận bằng tay cầm

- [Tính năng] Cắm tay cầm là chơi được trong trận: cần trái di chuyển, cần phải ngắm, X hoặc RT đánh, LT đỡ, A hoặc LB lướt, RB, Y, B tung chiêu, Menu tạm dừng, View xem chỉ số.
- [Tính năng] Chuột, bàn phím và tay cầm dùng song song; hướng ngắm theo thiết bị vừa chạm. Rút tay cầm giữa trận thì game tự dừng.
- [Giao diện] Biển báo khi cắm, rút tay cầm và bảng nút tay cầm trong phần Điều khiển; đang cầm tay cầm thì con trỏ trên sân tự ẩn. Menu và bảng chọn thẻ chưa bấm được bằng tay cầm.

## 0.158.1 - 2026-12-30 01:20 - Chặn bôi đen và kéo thả

- [Sửa lỗi] Không còn bôi đen được chữ, kéo ảnh hay thả file vào cửa sổ game.

## 0.158.0 - 2026-12-30 01:15 - Con trỏ tiên hiệp, chặn chuột phải và F12

- [Giao diện] Con trỏ chuột mới: phi kiếm, phát sáng khi trỏ vào chỗ bấm được, pháp ấn làm tâm ngắm trong trận.
- [Sửa lỗi] Nhấn chuột phải không còn mở menu của trình duyệt ở bất kỳ đâu trong game.
- [Tính năng] Bản chơi chặn F12, Ctrl+Shift+I/J/C và Ctrl+U.

## 0.157.5 - 2026-12-30 00:55 - Sửa lỗi Thử thách

- [Sửa lỗi] Đột phá lại để nâng phẩm Trúc Cơ không còn báo đạt thử thách lần nữa.
- [Tính năng] Vào thôn có bảng "Đã nhận" liệt kê thưởng thử thách được trao lúc mở ô lưu, hiện một lần.
- [Cân bằng] Ở Rừng gần thôn bậc Thường, ván dùng Thiên Nghịch Châu chỉ được tối đa 2 sao; sao đã lưu giữ nguyên.
- [Save] Ô lưu đã nhận thưởng thử thách ở bản 0.156.0 cũng thấy bảng "Đã nhận" một lần.

## 0.157.4 - 2026-12-30 00:14 - Chỉnh thẻ mới sau khi soát lại

- [Sửa lỗi] Chiêu Q bị ngắt không còn gọi mưa kiếm.
- [Sửa lỗi] Phân thân không còn đứng ra ngoài sân khi bạn sát tường.
- [Sửa lỗi] Cháy và độc do phân thân gây ra không còn kích hoạt thẻ khác.
- [Cân bằng] Vạn Kiếm: kiếm thứ hai trở đi trên cùng một con còn 50%; bỏ cặp mạnh với Huyết Chú.
- [Cân bằng] Phệ Linh chặn mọi nguồn hồi máu, sát thương tăng 35%.

## 0.157.3 - 2026-12-30 00:06 - Icon vẽ cho thẻ Cơ Duyên và Nghịch Thiên

- [Giao diện] 28 icon vẽ tay cho thẻ Cơ Duyên và thẻ Nghịch Thiên, thay icon cũ và icon tạm.

## 0.157.2 - 2026-12-30 00:01 - Phân thân tự nhắm khi chém

- [Cân bằng] Đòn chém của phân thân tự quay sang con quái gần nó nhất.

## 0.157.1 - 2026-12-29 23:57 - Chiêu Q gọi mưa kiếm, phân thân đứng xa hơn

- [Cân bằng] Vạn Kiếm Giáng Thế giờ kích hoạt cả khi tung chiêu Q, vẫn cách nhau ít nhất 5 giây.
- [Giao diện] Phân thân đứng xa bạn gấp đôi, để hai chiêu tách ra.

## 0.157.0 - 2026-12-29 23:50 - Thêm 4 Thẻ Nghịch Thiên và 5 thẻ Cơ Duyên

- [Tính năng] Thẻ Nghịch Thiên mới: Sát Lục Đạo (chí mạng), Hư Ảnh (né tránh), Phệ Linh (sát thương, mất tự hồi máu), Bất Diệt (sống lại 1 lần mỗi trận).
- [Cân bằng] Mỗi trận lấy nhiều nhất 5 Thẻ Nghịch Thiên.
- [Tính năng] Thẻ Cơ Duyên mới: Tụ Khí, Hấp Tinh, Tật Phong, Thân Ngoại Hoá Thân, Vạn Kiếm Giáng Thế.
- [Giao diện] Cẩm Nang có thêm danh sách Thẻ Nghịch Thiên.
- [Công cụ dev] Trainer F8 trong trận thêm và bỏ được cả Thẻ Nghịch Thiên.
- [Tính năng] Phân thân của thẻ Thân Ngoại Hoá Thân tung cùng chiêu Q, E, R với bạn bằng 40% lực, không tốn gì thêm. Hoán Vũ, Định Thân Thuật và Bát Hoang Lục Hợp không nhân đôi.
- [Giao diện] Phân thân nhìn rõ hơn.

## 0.156.0 - 2026-12-29 23:55 - Thử thách và thành tựu, font tiêu đề mới

- [Tính năng] Trang Thử thách trong bảng Nhân vật (phím C ở thôn) với mười thử thách, tiến độ và phần thưởng. Bảng tổng kết báo khi vừa đạt.
- [Tính năng] Skin Bạch Bào mở khi Trúc Cơ, Hắc Bào mở khi thắng Linh Mạch Cổ Đàm bậc Hiểm.
- [Tính năng] Bát Hoang Lục Hợp trở lại: hạ Cửu U Yêu Vương ở Hậu sơn bậc Hiểm để mở.
- [Cân bằng] Thử thách còn lại thưởng Linh Thạch một lần, từ 1.500 tới 5.000.
- [Cân bằng] Ở Rừng gần thôn bậc Khó và Hiểm, trận dùng Thiên Nghịch Châu chỉ được một sao.
- [Save] Ô lưu cũ được công nhận ngay những thử thách đã đủ điều kiện.
- [Giao diện] Font tiêu đề của cả game đổi sang Noto Serif, dấu tiếng Việt rõ hơn.
- [Giao diện] Số Linh Thạch có dấu phân cách hàng nghìn (1.500, tiếng Anh 1,500).
- [Sửa lỗi] Ở trang Tu luyện, tầng Trúc Cơ trên đỉnh núi không còn bị hàng tab che.

## 0.155.2 - 2026-12-29 23:10 - Triệu Khôi: sửa lỗi sau khi rà lại

- [Sửa lỗi] Khe lửa Cự Kiếm không còn làm mất máu sau khi đã hạ Triệu Khôi.

## 0.155.1 - 2026-12-29 22:57 - Triệu Khôi hô tên trận

- [Tính năng] Tiếng hô "Thất Tinh Kiếm Trận!" của Triệu Khôi khi tới sao cuối.

## 0.155.0 - 2026-12-29 22:46 - Triệu Khôi: Thất Tinh Kiếm Trận

- [Tính năng] Thất Tinh Kiếm Trận thay Kiếm Trận: khoá chân, trời tối, Triệu Khôi dịch chuyển qua bảy sao Bắc Đẩu cắm kiếm, rồi bảy kiếm phóng tới. Đỡ đúng lúc vòng vàng khép thì không mất máu và hắn kiệt sức; trượt thì mất máu và choáng.

## 0.154.1 - 2026-12-29 22:31 - Triệu Khôi dùng ảnh vẽ mới

- [Giao diện] Thêm 8 dáng vẽ cho Triệu Khôi: ngự kiếm, đáp xuống, xé trấn phù, bùng yêu khí, gọi và bổ cự kiếm, quỳ kiệt sức.
- [Giao diện] Phi kiếm, cự kiếm và trấn phù dùng ảnh vẽ.
- [Cân bằng] Máu trong trận của Triệu Khôi còn khoảng 15.000 ở phút 5 bậc Thường (máu gốc 2660).
- [Cân bằng] Triệu Khôi miễn nhiễm Ngự Kiếm Thuật, và chạm vào người hắn không còn mất máu.

## 0.154.0 - 2026-12-29 22:02 - Triệu Khôi nhập thể và Cự Kiếm Khai Sơn

- [Tính năng] Dưới 33% máu Triệu Khôi xé trấn phù nhập thể: sân tối lại, đất nứt ánh tím, người bốc yêu khí.
- [Tính năng] Tuyệt kỹ Cự Kiếm Khai Sơn: ba nhát cự kiếm theo vệt đỏ, để lại khe lửa tím, xong thì boss kiệt sức 2,5 giây.
- [Giao diện] Triệu Khôi đạp kiếm bay xuống lúc ra sân, thua thì ngự kiếm chạy về phía hậu sơn.
- [Công cụ dev] Phòng thử thêm tình huống `#thu/trieu-khoi-3`.

## 0.153.1 - 2026-12-29 22:00 - Triệu Khôi: nhát dịch chuyển nhẹ hơn

- [Cân bằng] Mỗi nhát dịch chuyển chém của Triệu Khôi giảm sát thương gốc từ 27 xuống 18.

## 0.153.0 - 2026-12-29 21:55 - Triệu Khôi ba giai đoạn và Kiếm Trận

- [Tính năng] Triệu Khôi có ba giai đoạn, đổi ở 66% và 33% máu.
- [Tính năng] Kiếm Trận: vòng kiếm vây quanh rồi khép lại, chừa một khe để chạy ra, hoặc lướt xuyên qua.
- [Cân bằng] Từ 66% máu, dịch chuyển chém hai nhát và để lại tàn ảnh. Toả kiếm khắp sân dời xuống dưới 33% máu.
- [Công cụ dev] Phòng thử thêm tình huống `#thu/trieu-khoi-2`.

## 0.152.0 - 2026-12-29 21:40 - Triệu Khôi mạnh hơn, đòn kiếm có hình riêng

- [Cân bằng] Triệu Khôi: máu gốc từ 1200 lên 12000, mọi sát thương tăng khoảng 50%.
- [Giao diện] Phi Kiếm của Triệu Khôi là những thanh kiếm xanh bay thật, lúc vận công có kiếm xoay sau lưng. Đỡ hoàn hảo vẫn phản kiếm lại được.
- [Giao diện] Mưa Kiếm: kiếm rơi từ trên xuống đúng lúc vòng nổ, cắm lại trên sân và làm nứt đất.
- [Giao diện] Đâm lao để lại vệt kiếm và bóng mờ.
- [Công cụ dev] Phòng thử thêm tình huống `#thu/trieu-khoi`.
## 0.151.0 - 2026-12-29 22:17 - Đòn mới cho quái con

- [Tính năng] Từ ải Khảo hạch sơn môn trở đi (và ải Luyện tập), quái con đổi sang đòn mới: Quỷ Hỏa gọi Hỏa Vũ, Thủy Linh toả Thủy Hoàn, Thạch Ma Húc Đá, Khôi lỗi gỗ Xoay Chuỳ, Đệ tử ngoại môn phóng Kiếm Khí, Khôi lỗi nỏ bắn Xuyên Tâm Tiễn, Đệ tử phù lục gọi Lôi Phù, Yêu Lang Vồ Đôi, Độc Chu phun Vũng Độc. Hai ải đầu, tinh anh và boss giữ nguyên.
- [Tính năng] Khoảng 1/6 Âm Hồn phát sáng và tự nổ khi tới gần (Hồn Bạo). Giết trước thì không nổ.
- [Cân bằng] Vũng độc đọng 3 giây, tối đa 3 vũng, không đỡ được: bước ra hoặc lướt đi để thoát.
- [Cân bằng] Đòn diện rộng của boss và tinh anh không phải chờ vòng Thủy Hoàn của Thủy Linh.
- [Giao diện] Đòn mới có hình riêng vẽ cho từng con.
- [Công cụ dev] Phòng thử có tình huống #thu/quai-con và #thu/quai-con-2.

## 0.150.1 - 2026-12-29 21:05 - Bậc Khó và Hiểm: quái chạy nhanh hơn

- [Cân bằng] Quái, tinh anh và boss chạy nhanh hơn 5% ở bậc Khó và 10% ở bậc Hiểm.

## 0.150.0 - 2026-12-29 20:40 - Ba bậc độ khó của ải: Thường, Khó, Hiểm

- [Tính năng] Mỗi ải có ba bậc Thường, Khó, Hiểm, chọn trên bảng Chọn Ải. Thắng Thường mở Khó của ải đó (ải đã thắng được mở ngay), thắng Khó mở Hiểm. Cốt truyện chỉ cần bậc Thường.
- [Cân bằng] Khó: quái và boss máu, sát thương ×1,5, Linh Thạch trong trận ×1,25, thêm 1 tinh anh. Hiểm: ×2, ×1,5, thêm 2 tinh anh. XP và nhịp lên cấp không đổi.
- [Tính năng] Mỗi bậc có ba sao riêng. Kỷ lục và thưởng thắng lần đầu chỉ tính ở bậc Thường.
- [Giao diện] Thanh màn và bảng tổng kết cho biết đang ở bậc nào, và báo khi vừa mở bậc mới. Cẩm Nang có đoạn nói về ba bậc.
- [Công cụ dev] Trainer (F8) thêm mục mở nhanh bậc Khó, Hiểm.

## 0.148.0 - 2026-12-29 19:30 - Ô kỹ năng mở dần, Về thôn giữa trận, cân bằng ải đầu và Thiên Phạt

- [Tính năng] Lúc đầu có 4 ô kỹ năng thường (mang vào và học trong trận). Hạ Thạch Ma Vương mở ô thứ 5, hạ Thanh Mộc Giao Long mở ô thứ 6.
- [Tính năng] Bảng tạm dừng (Esc) có nút Về thôn: hỏi lại, rồi kết thúc trận như khi thua, giữ Linh Thạch đã nhặt.
- [Giao diện] Nút Bộ kỹ năng phát sáng kèm lời nhắc khi mở lần đầu, khi có kỹ năng mới hoặc ô mới; kỹ năng mới có nhãn.
- [Giao diện] Bảng Bộ kỹ năng cao cố định, lưới kỹ năng tự cuộn.
- [Cân bằng] Rừng gần thôn chấm sao theo máu: 2 sao còn trên 50%, 3 sao còn trên 80%, không xét Thiên Nghịch Châu.
- [Cân bằng] Linh dược chỉ rơi khi thắng Hậu sơn.
- [Cân bằng] Thiên Lôi Phù giờ mở khi thắng Linh Mạch Cổ Đàm; ô lưu chưa đạt thì chưa dùng được.
- [Cân bằng] Thưởng thắng lần đầu Rừng gần thôn giảm từ 1400 còn 700. Giá tu luyện tăng từ 200 + 90 mỗi bậc thành 400 + 250 mỗi bậc; bậc đã lên giữ nguyên.
- [Cân bằng] Thiên Phạt đánh dày hơn: 11, 8,5, 6,5, 5 và 4 giây mỗi loạt theo bậc.
- [Cân bằng] Thẻ Nghịch Thiên giảm phần lợi khoảng một phần ba, phần hại giữ nguyên.
- [Cân bằng] Kiếm Ý còn 8% sát thương mỗi cấp, Khinh Thân Quyết còn 4% tốc độ mỗi cấp.
- [Cân bằng] Hộ Thân Kiếm Trận tăng khoảng 30% sát thương và 20% bán kính.
- [Sửa lỗi] Bảng Chọn Ải: lời chú phần thưởng không còn đè lên chữ "Phần thưởng".

## 0.147.3 - 2026-12-29 16:43 - Chia lại kỹ năng mở khoá theo ải, tạm khoá Định Thân Thuật

- [Cân bằng] Ải nào cũng mở kỹ năng riêng: Đường núi mở Hoả Cầu Thuật, Khảo hạch mở Thanh Đằng Thuật, Ngoại môn mở Phá Diệt Cấm, Khe Linh Mạch mở Hoán Vũ. Bản lưu cũ giữ kỹ năng đã mở.
- [Cân bằng] Định Thân Thuật tạm thời bị khoá.
- [Cân bằng] Chiêu ở phím E và R gây thêm 5% sát thương mỗi cấp trong trận.
- [Cân bằng] Hoả Xà Thuật, Băng Trùy Thuật, Thanh Đằng Thuật, Thanh Liên và Địa Liệt tăng 20% sát thương. Giáng Long Chưởng tăng từ 120 lên 150.
- [Giao diện] Phần thưởng của tinh anh chỉ liệt kê ở ải đầu tiên gặp nó.

## 0.147.2 - 2026-12-29 16:26 - Sửa Cẩm Nang và bảng tổng kết của ải ngắn

- [Sửa lỗi] Cẩm Nang: ải không có boss giờ hiện tinh anh cuối, không còn mục Boss trống.
- [Sửa lỗi] Thắng ải không có boss sau khi dùng Thiên Nghịch Châu không còn báo boss không rơi linh dược.

## 0.147.1 - 2026-12-29 16:01 - Ghi quy tắc hình đòn của quái và máu gốc của skin

- [Tài liệu] Đòn của quái nhỏ phải có hình và hiệu ứng riêng (CLAUDE.md, skill add-game-content).
- [Công cụ dev] Bài chơi thử skin theo quy tắc mới: máu gốc mỗi skin khác nhau.

## 0.147.0 - 2026-12-29 15:43 - Ải sau mạnh hơn rõ, thêm quái đánh xa

- [Cân bằng] Mỗi ải của Chương 1 mạnh hơn hẳn ải trước: quái trâu và đau hơn theo thứ tự ải.
- [Cân bằng] Khe linh mạch và Linh Mạch Cổ Đàm dài 8 phút, cấp tối đa 25; thưởng thắng lần đầu tăng theo.
- [Tính năng] Bốn quái đánh xa mới: Quỷ Hỏa, Thủy Linh, Khôi lỗi nỏ, Đệ tử phù lục. Lối vào hậu sơn thêm Độc Chu, Khe linh mạch thêm Thạch Ma.

## 0.146.0 - 2026-12-29 15:20 - Tu luyện mạnh hơn có mốc, sao ải, thưởng lần đầu

- [Cân bằng] XP cần để lên cấp giảm 10%.
- [Cân bằng] Mỗi bậc tu luyện cộng gấp đôi, cả cảnh giới thành 40% sát thương và máu; số bậc và giá giữ nguyên.
- [Tính năng] Tu luyện tới tầng 3 được thêm 1 lượt đổi thẻ, tầng 6 vào trận được chọn ngay 1 thẻ, tầng 9 tăng 50% tầm hút Linh Khí. Mở mốc có bảng báo phải bấm mới đóng.
- [Tính năng] Thắng ải lần đầu được thưởng thêm Linh Thạch.
- [Tính năng] Mỗi ải có đánh giá 3 sao, hiện ở bảng tổng kết và bảng Chọn Ải.
- [Giao diện] Bảng tổng kết chỉ mục tiêu tu luyện gần nhất.
- [Save] Ô lưu nhớ số sao mỗi ải và các mốc đã báo.

## 0.145.2 - 2026-12-29 14:45 - Giọng đọc phim Ngoại môn

- [Tính năng] Phim giới thiệu ải Ngoại môn dậy sóng có giọng đọc cho cả bốn cảnh.

## 0.145.1 - 2026-12-29 14:25 - Hình vẽ cho đệ tử, khôi lỗi và Triệu Khôi

- [Giao diện] Đệ tử ngoại môn, khôi lỗi gỗ và Triệu Khôi dùng ảnh vẽ thay hình pixel, có dáng đứng thở; Triệu Khôi có dáng bỏ chạy.
- [Giao diện] Chân dung Đệ tử chấp sự, Đệ tử chấp pháp, Triệu Khôi và bốn tranh phim ải Ngoại môn.

## 0.145.0 - 2026-12-29 13:45 - Khảo hạch sơn môn, Ngoại môn dậy sóng và boss Triệu Khôi

- [Tính năng] Sân mới Sơn môn Hằng Nhạc, bản ban ngày và bản chiều tối.
- [Tính năng] Ải Khảo hạch sơn môn: đánh khôi lỗi gỗ và đệ tử ngoại môn, hết giờ Đệ tử chấp pháp ra.
- [Tính năng] Ải Ngoại môn dậy sóng: boss Triệu Khôi phóng phi kiếm, gọi mưa kiếm, đâm lao; mất nửa máu thì dịch chuyển ra sau lưng và toả vòng kiếm. Thua thì hắn bỏ chạy.
- [Tính năng] Phim giới thiệu bốn cảnh cho ải Ngoại môn (hình tạm, chưa có giọng đọc) và lời thoại của hai ải.
- [Save] Hai ải mới nằm giữa Đường núi và Lối vào hậu sơn; ô lưu đã mở Lối vào hậu sơn vẫn giữ nguyên.

## 0.144.1 - 2026-12-29 13:25 - Nút bảng tổng kết luôn thấy được

- [Sửa lỗi] Màn hình thấp: hai nút cuối bảng Chiến thắng và Thất bại không còn bị cắt, hàng nút ghim ở đáy bảng.

## 0.144.0 - 2026-12-29 14:10 - Ba ải mới của Chương 1

- [Tính năng] Thêm ải Đường núi trong đêm, Lối vào hậu sơn và Khe Linh Mạch: trận 5 phút, hết giờ tinh anh cuối ra, hạ nó là thắng.
- [Tính năng] Mỗi ải mới có lời thoại trước trận, trong trận và sau khi thắng, mỗi đoạn một lần.
- [Giao diện] Sân ban đêm cho Đường núi và Lối vào hậu sơn, sân trời sớm cho Khe Linh Mạch, mỗi sân bày vật khác.
- [Save] Thứ tự mở ải đổi; ô lưu đã mở Hậu sơn hoặc Linh Mạch Cổ Đàm vẫn giữ nguyên.

## 0.143.3 - 2026-12-29 13:30 - Tế đàn và nhiệm vụ nhỏ

- [Tính năng] Tế đàn: đứng trong vòng 3 giây để đổi 25% máu tối đa lấy 20% sát thương tới hết trận, có nhãn nhắc trên cầu máu.
- [Tính năng] Nhiệm vụ nhỏ: hạ 20 yêu ma trong 40 giây (từ nửa trận là 35), hoặc giữ mình không trúng đòn 20 giây, thưởng Linh Thạch.
- [Cân bằng] Sự kiện và nhiệm vụ không còn chắc chắn xảy ra: mỗi trận có hai suất sự kiện và một suất nhiệm vụ, mỗi suất 30%.

## 0.142.0 - 2026-12-29 11:40 - Bỏ né hoàn hảo

- [Cân bằng] Bỏ né hoàn hảo: không còn làm quái chậm lại. Lướt né và đỡ hoàn hảo giữ nguyên.

## 0.141.0 - 2026-12-29 10:20 - Thôn đẹp hơn

- [Giao diện] Thôn: nền cỏ vẽ tay, bóng ngả lam và bóng mây trôi ban ngày, bóng chân nhà cửa và đồ vật, cỏ hoa dọc đường và chân rào, hoa sen trên ao, rêu trên đá. Đường đi và va chạm giữ nguyên.

## 0.140.1 - 2026-12-29 09:52 - Nới sự kiện giữa trận và né hoàn hảo

- [Cân bằng] Linh thú ôm bảo vật ở lại 40 giây thay vì 25.
- [Cân bằng] Rương phong ấn ở lại 90 giây thay vì 60, vòng đứng giữ rộng gấp đôi và chỉ xuất hiện từ nửa sau của trận.
- [Cân bằng] Né hoàn hảo dễ hơn: lướt đi mà đòn lao hoặc đạn đánh vào chỗ vừa đứng cũng được tính.

## 0.140.0 - 2026-12-29 00:24 - Sự kiện giữa trận và né hoàn hảo

- [Tính năng] Mỗi trận ở ba ải có hai sự kiện bất ngờ, có bảng nhỏ báo tên, luật, đồng hồ đếm và mũi tên chỉ hướng.
- [Tính năng] Linh thú ôm bảo vật: nó bỏ chạy, hạ kịp trong 25 giây thì rơi một rương.
- [Tính năng] Rương phong ấn: đứng trong vòng đủ 15 giây thì nhận Linh Thạch.
- [Tính năng] Né hoàn hảo: lướt đúng lúc đòn lao hoặc đạn chạm tới thì quái thường chậm lại một nhịp, 4 giây mới tính lại.
- [Công cụ dev] Phòng thử có thêm ba tình huống: linh-thu, ruong-phong-an, ne-hoan-hao. Thêm bài chơi thử cho sự kiện.

## 0.139.1 - 2026-12-28 23:45 - Tranh thật cho phim viên châu

- [Giao diện] Năm cảnh của phim "Viên châu trong hang sói" đã có tranh riêng, thay ảnh tạm.

## 0.139.0 - 2026-12-28 23:27 - Vương Lâm nhặt được Thiên Nghịch Châu

- [Tính năng] Thắng Rừng gần thôn rồi về thôn lần đầu thì xem phim "Viên châu trong hang sói" có lồng tiếng, sau đó Tư Đồ Nam ra mắt. Trước đó viên châu chưa có trong sân. Ảnh phim đang là ảnh tạm.
- [Tính năng] Lời của cha nối liền mạch hơn: Vương Lâm được Hằng Nhạc phái nhận và có truyền tống trận để đi về.
- [Sửa lỗi] Cha không còn hỏi "dậy sớm thế con" lúc trời đã chiều.
- [Công cụ dev] Bài thử theo kịp phim và viên châu mới.

## 0.138.1 - 2026-12-28 23:04 - Bảng Thiên Nghịch Châu không còn bấm nhầm

- [Sửa lỗi] Đang bấm dồn chiêu Q (Space) lúc ngã xuống không còn vô tình dùng châu. Chọn nút bằng mũi tên hoặc Tab rồi Enter, hoặc bấm chuột.
- [Sửa lỗi] Phím bấm ngay trước khi ngã không còn tung chiêu lúc sống lại.

## 0.138.0 - 2026-12-28 22:55 - Thiên Nghịch Châu

- [Tính năng] Thắng ải đầu thì Thiên Nghịch Châu thức tỉnh. Lần ngã đầu trong ván được chọn quay ngược thời gian: về chỗ 3 giây trước, còn 40% máu, bất tử 2 giây.
- [Cân bằng] Cái giá khi dùng: mất 50% Linh Thạch kiếm trong ván, tỉ lệ rơi đồ giảm 25%, ván không tính kỷ lục. Thắng vẫn mở ải và kỹ năng.
- [Giao diện] Bảng hỏi ghi rõ cái được và cái giá; dấu châu cạnh cấp trên thanh chiến đấu.
- [Công cụ dev] Phòng thử `#thu/nghich-chau`.

## 0.137.2 - 2026-12-28 22:38 - Đánh dấu icon đã có và còn thiếu

- [Công cụ dev] Lệnh `npm run check:icons` ghi bảng `docs/icons.md` và báo icon còn thiếu.

## 0.137.1 - 2026-12-28 22:02 - Bảng Đột phá gọn và thoáng hơn

- [Giao diện] Icon trên thẻ nằm trong khung vuông bo góc viền theo màu thẻ, không còn đè lệch lên khung hình thoi.
- [Sửa lỗi] Năm hệ của Ngũ Hành Đại Trận dàn thành năm huy hiệu riêng, không còn chồng lên một chỗ.
- [Giao diện] Giãn khoảng cách giữa thẻ, hàng Ngũ Hành và các nút.

## 0.137.0 - 2026-12-28 21:49 - Icon vẽ cho kỹ năng, chiêu, thẻ và vật phẩm

- [Giao diện] Kỹ năng thường và dạng tối thượng, chiêu Q, E, R, đòn chém, đỡ, lướt, tu vi, Thẻ Nghịch Thiên và thẻ Cơ Duyên có icon vẽ riêng.
- [Giao diện] Linh dược, Trúc Cơ Đan, Linh Thạch và hai vật phẩm rơi trên sân đổi sang hình vẽ.

## 0.136.0 - 2026-12-28 21:31 - Kiểu chữ tiên hiệp mới

- [Giao diện] Tên màn, ải, cảnh giới, boss và nút chính dùng font Philosopher. Chữ mô tả, hội thoại và HUD dùng Be Vietnam Pro. Câu dẫn truyện in nghiêng.
- [Giao diện] Chữ số giữ font của máy để đồng hồ, máu và bảng sát thương không nhảy ngang.
- [Tính năng] Font đi kèm game, chơi offline vẫn hiện đúng.
## 0.135.0 - 2026-12-28 21:30 - Bảng tổng kết tách chiến lợi phẩm và thành tựu

- [Giao diện] Chiến lợi phẩm hiện thành các ô vật phẩm, tô màu theo phẩm, rê chuột thì có mô tả.
- [Giao diện] Kỷ lục mới, kỹ năng và ải vừa mở nằm riêng ở khối Thành tựu & Mở khóa.

## 0.134.0 - 2026-12-28 21:10 - Màu phẩm cấp chung, ô đang chọn và thanh độ kiếp

- [Giao diện] Bốn phẩm dùng chung màu: Phàm xám bạc, Linh (Nhân) xanh lam, Địa (Thượng) tím, Thiên (Tiên) vàng kim có vệt sáng. Áp dụng cho linh dược, Trúc Cơ và hào quang, cảnh đột phá.
- [Giao diện] Túi đồ, Bế quan và Thương Các: món đang chọn có bốn góc móc trắng và to lên một chút, không còn viền vàng.
- [Giao diện] Món số lượng 0 giữ màu phẩm nhưng mờ đi. Trúc Cơ Đan không thuộc phẩm nào nên bỏ quầng vàng.
- [Giao diện] Trang Độ kiếp có thanh tiến trình chín tầng tới Tầng 9 · Hậu kì.

## 0.133.0 - 2026-12-28 20:23 - Cân bằng boss, quái đợt muộn và Huyễn Âm Chỉ

- [Cân bằng] Lướt né ngắn đi 20%. Máu gốc của nhân vật từ 100 còn 80.
- [Cân bằng] Từ đợt 10, quái ra theo đợt chạy nhanh hơn 10%, máu và sát thương tăng 20%.
- [Cân bằng] Thanh Mộc Giao Long trâu hơn nhiều: khoảng 20.000 máu ở Linh Mạch Cổ Đàm.
- [Cân bằng] Boss nổi giận từ nửa máu: di chuyển nhanh hơn 10%, đau hơn 20%. Còn một phần tư máu thì thành 20% và 40%. Yêu Lang Vương, Giao Long và Tâm Ma giờ cũng gầm lần hai.
- [Cân bằng] Boss đã nổi giận thì đòn đang ra không bị đỡ hoàn hảo hay Định Thân Thuật ngắt. Đánh vỡ Long Châu vẫn làm rồng choáng.
- [Tính năng] Tịch Diệt Chỉ đổi tên thành Huyễn Âm Chỉ, dạng tối thượng là Thái Huyễn Âm Chỉ.

## 0.132.0 - 2026-12-28 17:00 - Chiêu Q riêng cho Hắc Bào và Bạch Bào

- [Tính năng] Hắc Bào dùng Hồn Phiên: cắm phiên tại chỗ nhắm, lôi và hoả đánh quanh phiên 3 giây. Đủ ngũ hành thành Ngũ Hành Phiên, năm phiên năm hệ nổ lần lượt.
- [Tính năng] Bạch Bào dùng Huyền Băng Kiếm: ba đợt kiếm băng hình quạt, làm chậm. Đủ ngũ hành thành Ngũ Hành Kiếm, năm đợt năm hệ.
- [Giao diện] Tên, mô tả, biểu tượng ô Q, bảng chỉ số và bảng tổng kết đổi theo skin.
- [Công cụ dev] Phòng thử: #thu/hon-phien, #thu/ngu-hanh-phien, #thu/bang-kiem, #thu/ngu-hanh-kiem.

## 0.131.1 - 2026-12-28 16:20 - Đổi chân khi chạy

- [Sửa lỗi] Hắc Bào và Bạch Bào chạy đổi chân: nửa sau của nhịp chạy, chân trước thành chân xa (tối) và chân sau thành chân gần (sáng).

## 0.131.0 - 2026-12-28 16:10 - Hình mới cho Hắc Bào và Bạch Bào

- [Giao diện] Hắc Bào và Bạch Bào có hình mới: chạy, đứng, chém, đỡ, trúng đòn và tung chiêu đủ khung như Phàm Nhân.
- [Giao diện] Trang Chỉ số có hình đứng lớn cho cả hai skin.
- [Công cụ dev] `sprites:actions` nhận hình có món rời khỏi người (`--loose`), xuất `figure.webp` (`--figure`) và chỉnh được tâm người.

## 0.130.0 - 2026-12-28 15:00 - Skin có nội tại

- [Tính năng] Bảng Nhân vật có trang Skin: xem nội tại, chiêu Q và chiêu đủ ngũ hành của từng skin.
- [Tính năng] Hắc Bào (thêm sát thương, chí mạng, hệ Hỏa và Lôi) và Bạch Bào (hồi chiêu, máu, hồi linh lực, hệ Thủy) có nội tại. Cả hai đang khoá, ô lưu đang mặc Hắc Bào về Phàm Nhân.
- [Giao diện] Mỗi skin một kiểu vòng sáng dưới chân.
- [Cân bằng] Chỉ số gốc của Bạch Bào bằng Phàm Nhân.
- [Công cụ dev] Trainer có mục Skin để mở tạm.

## 0.129.1 - 2026-12-28 13:45 - Ảnh Ngũ Hành tải khi sắp dùng

- [Sửa lỗi] Mười ảnh nổ của Ngũ Hành Đại Trận chỉ tải khi còn thiếu nhiều nhất một hệ, đỡ tốn bộ nhớ đồ hoạ ở những ván không dùng.

## 0.129.0 - 2026-12-28 13:20 - Ngũ Hành Đại Trận và ô kỹ năng thứ năm

- [Tính năng] Mỗi ván mang được 5 kỹ năng thường thay vì 4.
- [Tính năng] Học đủ Kim, Mộc, Thủy, Hỏa, Thổ thì kích hoạt Ngũ Hành Đại Trận: cứ 12 giây một trận năm cánh tự nổ quanh người, mỗi cánh một hệ, sát thương tăng theo tổng cấp kỹ năng.
- [Tính năng] Lúc đủ ngũ hành, Bất Khuất Quyền thành Ngũ Hành Quyền: tầm rộng thêm 50%, để lại cả năm hiệu ứng.
- [Giao diện] Bảng chọn kỹ năng và bảng lên cấp báo hệ còn thiếu; dưới chân có vòng năm màu.
- [Giao diện] Trận đồ năm cánh hiện trên sàn và sáng lần lượt theo vòng tương sinh, mỗi hệ một tiếng. Mỗi hệ có hình nổ riêng: dây leo và sương độc, cột lửa, chông đá, mưa kiếm vàng, cột nước kết thành hoa băng.

## 0.128.1 - 2026-12-28 13:21 - Sửa Thương Các và thêm Trúc Cơ vào Cẩm Nang

- [Sửa lỗi] Thương Các không bán Trúc Cơ Đan thừa nữa: đã đột phá hoặc đang có một viên thì nút Mua khoá và ghi lý do.
- [Sửa lỗi] Bỏ chữ cũ "đột phá chưa mở" ở Thương Các và túi đồ.
- [Giao diện] Cẩm Nang, mục Tu luyện có thêm linh dược, Thương Các, độ kiếp và đột phá bốn phẩm.

## 0.128.0 - 2026-12-28 13:06 - Chí mạng, né tránh và hào quang Trúc Cơ

- [Tính năng] Trúc Cơ Nhân Đạo trở lên có tỉ lệ chí mạng, Địa Đạo có thêm né tránh, Thiên Đạo có thêm khuếch đại và thu nhỏ sát thương cuối.
- [Tính năng] Địa Đạo và Thiên Đạo có hào quang quanh người.
- [Giao diện] Đòn chí mạng hiện số màu hồng, né được thì hiện số 0 xanh nhạt. Bảng chỉ số có thêm năm dòng.

## 0.127.0 - 2026-12-28 12:58 - Đột phá Trúc Cơ

- [Tính năng] Đủ thành tích Tâm ma, linh dược và Trúc Cơ Đan thì đột phá Trúc Cơ ở đài bế quan. Phẩm càng cao cộng càng nhiều chỉ số, từ Nhân Đạo có danh hiệu.
- [Tính năng] Đột phá lại để nâng phẩm chỉ tốn linh dược, không tốn thêm đan.
- [Giao diện] Đài bế quan mở màn kín màn hình: so sánh bốn phẩm, điều kiện còn thiếu và chỗ kiếm.
- [Save] Ô lưu có thêm phẩm Trúc Cơ. Ô cũ bắt đầu từ chưa đột phá.

## 0.126.1 - 2026-12-28 12:40 - Túi đồ và Thương Các kín màn hình

- [Giao diện] Túi đồ mở kín màn hình: tab lọc, lưới ô và khung chi tiết bên phải. Tab Trang bị chờ khai mở.
- [Giao diện] Thương Các mở kín màn hình: các kệ hàng, chi tiết món và nút Mua.
- [Sửa lỗi] Rê chuột lên nút chính trong hộp thoại không còn hiện nền chữ nhật sau nút.

## 0.126.0 - 2026-12-28 10:58 - Linh dược, túi đồ và Thương Các

- [Tính năng] Thắng một ải thì boss rơi một gốc linh dược: Phàm 57%, Linh 28%, Thượng 10%, Tiên 5%.
- [Tính năng] Ở thôn bấm B mở túi đồ. Ba gốc cùng cấp ghép được một gốc cấp trên.
- [Tính năng] Thôn có gian Thương Các bán Trúc Cơ Đan giá 10.000 Linh Thạch. Đan và linh dược sẽ dùng khi đột phá, chưa mở.
- [Save] Ô lưu có thêm linh dược và Trúc Cơ Đan. Ô cũ bắt đầu từ 0.
- [Công cụ dev] Trainer cấp được linh dược, đan và Linh Thạch.

## 0.125.1 - 2026-12-28 10:39 - Bảng Chọn Ải bớt giật

- [Sửa lỗi] Bảng Chọn Ải bớt giật khi mở: bỏ đoạn tự kéo tranh mở chương và lọc màu trên tranh, tranh các chương được tải sẵn từ menu.
- [Giao diện] Bảng mở ra ở toàn cảnh Thiên hạ, bấm một chương hoặc Enter để vào. Đổi chương thì tranh mờ chồng sang nhau thay cho kéo đường chéo, lát đang trỏ vào không còn rộng ra.

## 0.125.0 - 2026-12-28 09:56 - Thôn đêm, quái muộn thưa hơn

- [Giao diện] Thôn mặc định là trời đêm. Máy đang để "Theo truyện" được chuyển sang đêm một lần, vẫn đổi lại được trong Cài đặt.
- [Cân bằng] Từ đợt 10, mỗi đợt ít hơn 20% quái thường, mỗi con cho thêm 25% XP nên tổng XP không đổi.
- [Cân bằng] Máu Cửu U Yêu Vương giảm: hệ số 1.5 xuống 1.3.

## 0.124.0 - 2026-12-28 01:55 - Cẩm Nang cho người mới

- [Tính năng] Nút Cẩm Nang ở menu chính mở trang hướng dẫn: nhập môn, điều khiển, trong trận, công pháp, ngũ hành, ải và yêu ma, tu luyện, bí quyết. Có tiếng Việt và tiếng Anh.
- [Giao diện] Boss trong Cẩm Nang được che, bấm mới hiện.
- [Sửa lỗi] Bảng điều khiển ghi đúng nơi chọn chiêu cho phím E là bảng Chọn Ải.

## 0.123.0 - 2026-12-28 00:55 - Đài bế quan và độ kiếp

- [Tính năng] Thôn có đài bế quan cạnh viên châu. Lại gần bấm F để xem còn thiếu gì và độ kiếp.
- [Tính năng] Tu luyện tới Ngưng Khí tầng 9 Hậu kì thì được độ kiếp: trời tối, sét đánh quanh người rồi vào trận Tâm ma. Từ lần thứ hai bỏ qua được.
- [Tính năng] Thắng Tâm ma thì phẩm cao nhất được lưu lại.
- [Giao diện] Bỏ nút Thử Tâm ma ở viên châu.

## 0.122.0 - 2026-12-28 00:55 - Menu chính gọn hơn

- [Giao diện] Menu chính chỉ còn Tiếp tục (người mới: Bắt đầu) để vào thôn, Chọn Ải để đánh nhanh, Hồi ký, Cài đặt, ô lưu, phiên bản và ngôn ngữ.
- [Giao diện] Đổi skin trong bảng Nhân vật ở thôn (phím C). Bộ kỹ năng và kỷ lục xem trong bảng Chọn Ải.
- [Công cụ dev] Bài chơi thử đi theo menu mới.

## 0.121.0 - 2026-12-28 00:55 - Linh Mạch Cổ Đàm đẹp hơn

- [Giao diện] Linh Mạch Cổ Đàm: bóng ngả lam, có bóng mây trôi và vũng nước kiểu mới. Bệ đá có rêu, cỏ kẽ đá và cánh sen rụng; cỏ, hoa mọc dọc gờ bệ và chân cột. Va chạm giữ nguyên.

## 0.120.1 - 2026-12-27 23:56 - Sửa lỗi trận Tâm ma

- [Sửa lỗi] Giữ khoảng cách không còn làm Tâm ma đứng im: ngoài tầm quá 1 giây thì nó chuyển sang đòn khác.
- [Sửa lỗi] Vòng đỏ của chiêu Tâm ma mượn giữ tới nhịp cuối, không tắt trước lúc mất máu.
- [Sửa lỗi] Ngắt đòn của Tâm ma thì hình chiêu dở dang biến mất ngay.
- [Cân bằng] Nửa sau trận, chiêu mượn không còn ra nhanh hơn.
- [Giao diện] Tên chiêu hiện trên đầu Tâm ma khi nó tung chiêu của người chơi.

## 0.120.0 - 2026-12-27 23:19 - Tâm ma dùng chiêu của ngươi

- [Tính năng] Bóng Tâm ma tung lại chính các chiêu của người chơi, có cảnh báo: hai chiêu đang mang ra nhiều hơn, xen thêm hai chiêu ngẫu nhiên đã mở.
- [Tính năng] Gồm Nhất Kiếm Trảm, Hoả Xà Thuật, Băng Trùy Thuật, Thanh Đằng Thuật (giữ chân rất ngắn), Trấn Sơn Ấn và Cửu U Trấn Hồn (kéo vào giữa rồi nổ).

## 0.119.0 - 2026-12-27 22:43 - Tâm ma mạnh hơn

- [Cân bằng] Bóng Tâm ma chạy nhanh gần bằng người chơi, nhiều máu hơn, đòn đau hơn và nghỉ ngắn hơn.
- [Tính năng] Bóng Tâm ma dịch chuyển tức thời ra sau lưng rồi chém, có vòng cảnh báo trước khi chém.
- [Tính năng] Từ nửa máu, bóng Tâm ma gọi lôi kiếp xuống chỗ người chơi và dịch chuyển chém liền ba lần.

## 0.118.0 - 2026-12-27 23:35 - Hậu sơn đẹp hơn

- [Giao diện] Hậu sơn: nắng ấm hơn, bóng ngả lam, có bóng mây trôi và vũng nước kiểu mới. Mặt sân đá có rêu, cỏ kẽ đá và lá rụng; cỏ, hoa mọc dọc chân tường và chân cột. Va chạm giữ nguyên.

## 0.117.2 - 2026-12-27 23:40 - Sửa mảng đen trên đá ở các sân khác

- [Sửa lỗi] Hậu sơn, Linh Mạch Cổ Đàm và thôn: đá và mái ngói không còn bị phủ mảng đen.

## 0.117.1 - 2026-12-27 23:02 - Sửa bóng mây thành hình vuông

- [Sửa lỗi] Rừng gần thôn: bóng mây không còn hiện thành các mảng vuông cạnh sắc trên một số máy.

## 0.117.0 - 2026-12-27 23:05 - Sân Rừng gần thôn bớt vuông

- [Giao diện] Rừng gần thôn: hàng đá và bụi quanh sân lượn tự nhiên, cỏ nền tràn ra ngoài mép, bốn góc bo bằng cỏ và hoa. Khu đi lại và va chạm giữ nguyên.

## 0.116.0 - 2026-12-27 22:40 - Vũng nước mới ở Rừng gần thôn

- [Giao diện] Rừng gần thôn: vũng nước có bờ đất ướt, viền bọt, màu sâu dần và vân sáng lăn tăn. Trúng sét vẫn loé sáng như cũ.

## 0.115.0 - 2026-12-27 22:10 - Cỏ bám đất, đá phủ rêu

- [Giao diện] Rừng gần thôn: gốc cỏ cùng màu mặt đất, thêm cỏ thấp và hoa dại ở viền trảng và chân đá, rêu phủ mặt trên của đá.

## 0.114.0 - 2026-12-27 21:55 - Rừng gần thôn có mặt đất vẽ tay

- [Giao diện] Rừng gần thôn: nền cỏ và nền đá cổ giữa sân được vẽ tay, hợp nét với nhân vật.

## 0.113.0 - 2026-12-27 21:45 - Đá và cây bám đất

- [Giao diện] Rừng gần thôn: có quầng tối mềm quanh chân đá, gốc cây, thân cây đổ và bờ trảng.
- [Công cụ dev] `scripts/build-ground-art.mjs` đưa ảnh mặt đất vẽ tay vào sân.

## 0.112.1 - 2026-12-27 21:30 - Rừng gần thôn có nắng ấm và bóng mây

- [Giao diện] Rừng gần thôn: nắng ấm hơn, bóng của đá và cây ngả lam, bóng mây trôi chậm qua sân. Nhân vật, quái và chiêu giữ nguyên màu.

## 0.112.0 - 2026-12-27 21:40 - Bản thử trận Tâm ma

- [Tính năng] Đứng cạnh viên châu của Tư Đồ Nam trong thôn, bấm G để thử Tâm ma: đánh tay đôi với bóng đen của Vương Lâm, không có quái thường.
- [Tính năng] Bóng Tâm ma có bốn đòn đều có cảnh báo: lao chém, xoay chém, quạt kiếm khí, chuỗi nổ dưới chân. Còn nửa máu thì ra đòn nhanh hơn.
- [Tính năng] Vào trận chỉ có đòn thường, đỡ, lướt, Q và hai chiêu đang mang theo. HUD đếm số đòn trúng, hết trận chấm phẩm Thiên, Địa, Nhân hoặc Phàm. Trận thử không có thưởng và không ghi vào bản lưu.
- [Công cụ dev] Tình huống `#thu/tam-ma` vào thẳng trận.

## 0.111.0 - 2026-12-27 21:10 - Bảng lên cấp cổ phong

- [Giao diện] Bảng chọn thẻ khi lên cấp cùng phong cách với Cơ Duyên: khung ngọc, trận đồ sau biểu tượng, con số tô nổi, nút Đổi thẻ và Bỏ qua có biểu tượng.
- [Giao diện] Màu thẻ: tu vi bạc ngọc, kỹ năng lam, tối thượng vàng kim có vệt sáng, Nghịch Thiên đỏ.

## 0.110.0 - 2026-12-27 21:07 - Bảng Cơ Duyên cổ phong

- [Giao diện] Con số, phần trăm và tên phím trong mô tả thẻ được tô màu; mục Cái giá đỏ san hô dễ thấy hơn.
- [Giao diện] Ba phẩm khác hẳn nhau: Phàm mộc mạc, Linh toả sáng lam, Tiên viền vàng và có vệt sáng quét qua.
- [Giao diện] Trận pháp xoay chậm sau biểu tượng, vân mây trên thẻ, nút Đổi thẻ to hơn.

## 0.109.0 - 2026-12-27 20:54 - Cơ Duyên hiếm hơn, bảng chọn mới

- [Cân bằng] Ở mỗi mốc 10%, 40%, 65% chỉ có 30% gặp cơ duyên.
- [Cân bằng] Pháp Thiên Tượng Địa không còn đi chậm: chạy nhanh hơn 15%, thêm 20% máu tối đa, húc đau hơn.
- [Cân bằng] Liên Hoàn Bạo yếu đi: 50% phát nổ, sát thương và vùng nổ nhỏ hơn, dây chuyền 2 đời.
- [Giao diện] Bảng chọn Cơ Duyên làm lại, có câu dẫn, phân biệt rõ ba phẩm.
- [Công cụ dev] Trainer Cơ Duyên có Chọn tất cả và Bỏ tất cả.

## 0.108.0 - 2026-12-27 20:44 - Trainer thẻ Cơ Duyên

- [Công cụ dev] Trong trận bấm F8 để thêm hoặc bỏ từng thẻ Cơ Duyên, xem điểm và mức quái bù.

## 0.107.0 - 2026-12-27 20:29 - Cơ Duyên: thẻ Tiên, cặp mạnh và cặp bị cấm

- [Tính năng] Ba thẻ Tiên phẩm: Liên Hoàn Bạo, Huyết Chú, Pháp Thiên Tượng Địa. Mỗi trận gặp Tiên phẩm nhiều nhất một lần, không đổi được.
- [Tính năng] Một số cặp thẻ mạnh cộng thêm điểm, một số cặp không bao giờ ra cùng nhau.
- [Tính năng] Kỷ lục mới ghi số điểm Cơ Duyên của ván lập ra nó.
- [Công cụ dev] Tình huống `#thu/co-duyen-tien`, máy cân bằng ép được bộ thẻ.

## 0.106.0 - 2026-12-27 20:19 - Cơ Duyên: sáu thẻ Linh phẩm

- [Tính năng] Sáu thẻ Linh phẩm: Lôi Bộ, Kiếm Khí, Hồi Phong, Dư Chấn, Tàn Hồn, Linh Bạo. Cả ba thẻ của một lần cùng phẩm; càng về sau càng dễ ra Linh phẩm.
- [Cân bằng] Thẻ Linh tính 2 điểm. Đủ 6 điểm thì có thêm một tinh anh mang rương lúc ải đã qua 88%.

## 0.105.0 - 2026-12-27 20:04 - Cơ Duyên: thẻ đổi lối chơi mỗi trận

- [Tính năng] Mỗi trận được chọn Cơ Duyên ba lần, lúc qua 10%, 40% và 65% thời gian của ải: 3 thẻ chọn 1, đổi được một lần.
- [Tính năng] Năm thẻ Phàm phẩm: Khinh Thân, Thừa Thắng, Cố Thủ, Dưỡng Khí, Phản Chấn.
- [Cân bằng] Mỗi điểm thẻ thêm 3% số quái và 1,5% máu quái thường từ đợt kế tiếp; tổng Linh Khí giữ nguyên. Mức bù hiện trên HUD.
- [Công cụ dev] Tình huống `#thu/co-duyen`, bài chơi thử và máy cân bằng biết chọn thẻ.

## 0.104.1 - 2026-12-27 19:38 - Bài chơi thử theo số chiêu mới

- [Công cụ dev] Bài chơi thử của Hoả Xà Thuật, Băng Trùy Thuật và Trấn Sơn Ấn theo tầm và sát thương mới.

## 0.104.0 - 2026-12-27 18:20 - Cửu U Trấn Hồn thu hồn

- [Tính năng] Thu Hồn: mỗi yêu ma chết trong trận Cửu U Trấn Hồn trước lúc nổ cho cú nổ thêm 6% sát thương, tối đa 60%. Hồn bay vào tâm và tụ thành hồn cầu lớn dần.
- [Giao diện] Trận đồ chữ phù, chín hồn phan có xích kéo vào tâm, trời tối một nhịp lúc nổ, đầu quỷ nhỏ lại để đỡ che quái.
- [Cân bằng] Tầm và sát thương của Hoả Xà Thuật, Băng Trùy Thuật, Thanh Đằng Thuật, Trấn Sơn Ấn và Cửu U Trấn Hồn được chỉnh lại, phần lớn rộng và mạnh hơn.

## 0.103.1 - 2026-12-27 18:10 - Sân thôn sạch sau trận

- [Sửa lỗi] Về thôn không còn thấy Linh Khí, vật phẩm, rương, đạn của quái và số sát thương của trận trước đứng lại trên sân.

## 0.102.1 - 2026-12-27 17:45 - Cú nổ mới của Cửu U Trấn Hồn

- [Giao diện] Cú nổ của Cửu U Trấn Hồn được vẽ lại: hồn đen đỏ ánh tím phun lên, đầu quỷ trồi lên gầm, sàn nứt rồi tan.
- [Cân bằng] Hồi chiêu Cửu U Trấn Hồn giảm từ 16 xuống 10 giây.

## 0.102.0 - 2026-12-27 17:00 - Cửu U Trấn Hồn

- [Tính năng] Chiêu mới Cửu U Trấn Hồn (hệ Ám), mở khi thắng Hậu sơn: chín huyết ấn sáng lần lượt quanh chỗ ngắm, kéo yêu ma vào giữa rồi nổ 70 sát thương. Hồi 16 giây. Tinh anh và boss không bị kéo, Cửu U Yêu Vương miễn nhiễm.
- [Cân bằng] Bát Hoang Lục Hợp tạm cất đi, chỉ còn thử được ở Luyện tập. Ô nào đang mang nó thì đổi sang Hoả Xà Thuật, và người mới bắt đầu với Nhất Kiếm Trảm cùng Hoả Xà Thuật.
- [Cân bằng] Độc của Thanh Đằng Thuật mạnh gấp đôi, nên Độc bạo từ nó cũng mạnh gấp đôi.
- [Cân bằng] Hoả Xà Thuật: bạn nhận ít hơn 40% sát thương trong lúc đang phun lửa.
- [Công cụ dev] Phòng thử có thêm #thu/tran-hon và #thu/tran-hon-boss.

## 0.101.0 - 2026-12-27 16:41 - Thanh Đằng Thuật và Trấn Sơn Ấn

- [Tính năng] Chiêu mới Thanh Đằng Thuật (hệ Mộc), mở khi hạ Huyết Lang Vương: dây leo mọc ở chỗ ngắm, giữ chân yêu ma 1,2 giây và cộng 4 tầng độc. Hồi 11 giây. Đánh tiếp bằng đòn Hỏa thì Độc bạo.
- [Tính năng] Chiêu mới Trấn Sơn Ấn (hệ Thổ), mở khi hạ Thạch Ma Vương: ấn đá giáng xuống chỗ ngắm, 60 sát thương và làm choáng. Hồi 10 giây. Yêu ma đang lạnh từ 2 tầng thì Vỡ băng.
- [Tính năng] Hai chiêu này ngắm vào một chỗ trên sàn: trỏ chuột tới đâu đánh ở đó, có vòng nét đứt chỉ chỗ lúc vận. Ô lưu đã hạ tinh anh nào thì có luôn chiêu của tinh anh đó.
- [Công cụ dev] Phòng thử có thêm #thu/thanh-dang và #thu/tran-son-an.

## 0.100.0 - 2026-12-27 15:55 - Hoả Xà Thuật và Băng Trùy Thuật

- [Tính năng] Chiêu mới Hoả Xà Thuật (hệ Hỏa), có sẵn từ đầu: phun rắn lửa thành hình quạt theo hướng ngắm, đánh ba nhịp và để lại thiêu đốt. Hồi 8 giây.
- [Tính năng] Chiêu mới Băng Trùy Thuật (hệ Thủy), mở khi thắng Rừng gần thôn: gai băng trồi quanh người hai đợt, mỗi đợt thêm một tầng lạnh. Hồi 9 giây.
- [Tính năng] Cả hai đặt được vào phím E hoặc R ở bảng chọn kỹ năng. Bộ mặc định vẫn là Nhất Kiếm Trảm và Bát Hoang Lục Hợp.
- [Công cụ dev] Phòng thử có thêm #thu/hoa-xa và #thu/bang-truy. Chiêu mới giờ khai báo bằng dữ liệu trong spells.ts.
- [Tài liệu] Ghi kế hoạch ba đợt chiêu đầu game vào Phase 6B.

## 0.99.1 - 2026-12-27 15:25 - Trainer an toàn hơn

- [Công cụ dev] Tắt Trainer thì luôn về menu và đọc lại bản lưu thật từ đầu, nên skin và bộ kỹ năng chọn lúc thử không còn lọt sang.
- [Công cụ dev] Bản tạm có tiến trình mới thì bảng hỏi lại trước khi tắt. Trang tải lại lúc Trainer đang bật thì có dòng báo đã về bản lưu thật.
- [Công cụ dev] Món của Trainer đổi cốt truyện hoặc mốc thì thôn đổi theo ngay.

## 0.99.0 - 2026-12-27 15:00 - Trainer để thử nhanh

- [Công cụ dev] Phím F8 ở menu và ở thôn mở Trainer: thêm Linh Thạch, chọn thẳng bậc tu luyện, sát đột phá, sát viên mãn. Chỉ có khi chạy trên máy.
- [Công cụ dev] Lúc Trainer bật, game dùng bản lưu tạm trong bộ nhớ. Tắt hoặc tải lại trang là về đúng bản lưu thật.

## 0.98.0 - 2026-12-27 14:40 - Hiệu ứng đột phá ở trang Tu luyện

- [Tính năng] Lên một kì: linh khí bay từ ô Linh Thạch lên viên châu, số phần trăm chạy lên, tên kì mới hiện trên đầu nhân vật và Tư Đồ Nam khen một câu.
- [Tính năng] Sang tầng mới: đường núi sáng dần, nhân vật nhảy sang, vòng sáng vàng nở ra và biển "Đột phá thành công" cho biết được cộng bao nhiêu.
- [Tính năng] Tới Tầng 9 · Hậu kì có biển "Ngưng Khí viên mãn" riêng, và đỉnh Trúc Cơ sáng lên để chỉ bước kế.
- [Tính năng] Tu luyện có tiếng riêng: chuông ngọc khi lên kì, chiêng và tiếng kiếm ngân khi đột phá.
- [Giao diện] Trang Tu luyện: viên châu không còn nằm sát nhãn C / Esc và nút đóng.

## 0.97.1 - 2026-12-27 14:06 - Bảng Chọn Ải rõ ràng hơn

- [Giao diện] Mở bảng Chọn Ải từ menu thì xem ngay ải nên đánh tiếp. Khi đang xem ải khác, ải đó có huy hiệu "Tiếp theo" thay cho vòng sáng.
- [Giao diện] Dải chương: chương chưa ra mắt tối đi và có ổ khoá cạnh số chương.
- [Giao diện] Hình nhỏ của yêu ma có nền sáng dịu nên con tối màu dễ nhìn hơn. Tinh anh có dấu sao vàng, boss có dấu mặt nạ đỏ.
- [Giao diện] Nút Bộ kỹ năng hiện luôn hai chiêu ở E, R và số kỹ năng thường đang mang. Thẻ Rương Tinh Anh có hình rương.

## 0.97.0 - 2026-12-27 13:29 - Kết hợp hệ: Độc bạo và Vỡ băng

- [Tính năng] Độc bạo: yêu ma có từ 3 tầng độc trúng đòn Hỏa thì nổ, gây ngay lượng độc của 6 giây lên cả đám xung quanh.
- [Tính năng] Vỡ băng: yêu ma đóng băng, hoặc lạnh từ 2 tầng, trúng đòn Thổ thì chịu thêm 60% sát thương và băng tan.
- [Giao diện] Bảng chọn kỹ năng ghi hệ nào gặp hệ nào thì có phản ứng, và chữ báo hiện trên đầu yêu ma.
- [Cân bằng] Kháng bất lợi làm độc yếu đi thay vì ngắn đi, vì trên boss tầng độc cũ tan trước khi kịp cộng tầng mới.
- [Công cụ dev] Phòng thử có thêm hai tình huống: Độc bạo và Vỡ băng.

## 0.96.1 - 2026-12-27 13:15 - Vệt sét trúng đúng chỗ nhìn thấy, kháng bất lợi công bằng hơn

- [Sửa lỗi] Vệt sét của Cửu Thiên Giáng Long không còn làm mất máu khi chưa chạm vào: tia sét dày hơn, chỗ làm đau hẹp lại cho khớp.
- [Cân bằng] Kháng bất lợi của yêu ma làm hiệu ứng ngắn đi 15% tới 50%, thay cho tỉ lệ không dính. Trúng đủ số lần là luôn đủ tầng.
- [Giao diện] Bảng chọn kỹ năng ghi rõ hiệu ứng ngắn đi bao nhiêu trên quái thường và boss.

## 0.96.0 - 2026-12-27 12:52 - Hiệu ứng của boss nằm trên khung thông tin

- [Giao diện] Biểu tượng hiệu ứng của boss chuyển lên khung thông tin boss, hiện đủ mọi hiệu ứng đang dính kèm số tầng.
- [Giao diện] Bỏ biểu tượng hiệu ứng trên sân của mọi boss, và bọt độc, vết nứt giáp chạy theo thân rồng.

## 0.95.3 - 2026-12-27 12:42 - Cửu Thiên Giáng Long còn 5 lượt bay

- [Cân bằng] Cửu Thiên Giáng Long: giảm từ 9 xuống 5 lượt bay, lượt thứ năm là cú đâm xuống và nổ.

## 0.95.2 - 2026-12-27 12:38 - Làn đỏ tắt khi rồng lao ra

- [Giao diện] Cửu Thiên Giáng Long: làn đỏ chỉ báo trước lúc rồng chưa ra, rồng vừa lao ra là tắt.

## 0.95.1 - 2026-12-27 12:33 - Bỏ khung đỏ của vệt sét

- [Giao diện] Vệt sét của Cửu Thiên Giáng Long không còn khung đỏ bao quanh, chỉ còn tia sét. Giẫm vào vẫn mất máu như cũ.

## 0.95.0 - 2026-12-27 12:05 - Chỉnh ngũ hành theo góp ý

- [Sửa lỗi] Đứng đỡ trên vệt sét của Cửu Thiên Giáng Long không còn bị trúng liên tục và giật máy: mỗi 0,8 giây chỉ trúng một lần.
- [Sửa lỗi] Mẹo chơi không còn nằm đè lên hệ và dòng miễn nhiễm của boss.
- [Cân bằng] Phá giáp có nhiều tầng: mỗi lần trúng thêm 3% sát thương nhận vào, tối đa 5 tầng.
- [Cân bằng] Thiêu đốt giảm từ 40% xuống 25% sát thương của đòn. Vùng cháy trên sàn không còn làm yêu ma khựng lại.
- [Cân bằng] Choáng của hệ Thổ tăng từ 0,35 lên 0,45 giây.
- [Cân bằng] Yêu ma có thể kháng hiệu ứng của hệ: quái thường 15%, Thạch Ma 25%, tinh anh 35%, boss 50%. Sát thương của đòn vẫn đủ.
- [Giao diện] Bỏ hình lửa và sao trên thân yêu ma, chỉ còn biểu tượng trên đầu.
- [Tài liệu] Cập nhật CLAUDE.md, kế hoạch Phase 6D và trang dev.

## 0.94.0 - 2026-12-27 11:35 - Ngũ hành đợt 2: đủ năm hệ và khắc chế

- [Tính năng] Hệ Kim phá giáp: địch nhận thêm 12% sát thương trong 4 giây. Hệ Mộc gây độc, cộng dồn 5 tầng. Hệ Thổ làm choáng 0,35 giây, tinh anh và boss không bị.
- [Tính năng] Yêu ma có hệ. Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim: đánh con bị khắc thêm 25% sát thương, đánh con khắc lại mình bớt 15%.
- [Tính năng] Độc Chu phun trúng thì bạn dính độc, mất máu dần. Lướt là giải.
- [Tính năng] Giáng Long Chưởng cũng dẫn điện qua nước.
- [Cân bằng] Phá giáp và Hoán Vũ cộng lại làm địch đau hơn tối đa 30%.
- [Giao diện] Bảng Chọn Ải và thanh máu boss ghi hệ của yêu ma và nó sợ hệ gì. Bảng chỉ số và kỹ năng đặc biệt có huy hiệu hệ.
- [Giao diện] Số sát thương màu hồng khi khắc, màu xám khi bị khắc.
- [Giao diện] Thêm hai chỉ số Kháng bất lợi và Giảm thời gian bất lợi. Chưa có thứ gì tăng được chúng.
- [Công cụ dev] Phòng thử thêm năm tình huống: khắc chế, phá giáp, độc, choáng, mình trúng độc.
- [Tài liệu] Cập nhật CLAUDE.md, kế hoạch Phase 6D và trang dev.

## 0.93.0 - 2026-12-27 11:06 - Nhìn ra ngũ hành, và Phòng thử

- [Giao diện] Kỹ năng thuộc hệ nào thì có huy hiệu hệ đó ở thẻ lên cấp, bảng chọn kỹ năng và ô kỹ năng trong trận, kèm một dòng nói rõ hiệu ứng.
- [Giao diện] Yêu ma đang cháy có lửa bốc trên thân, yêu ma đóng băng bị khối băng bọc lại và hiện chữ "Đóng băng!".
- [Giao diện] Biểu tượng trên đầu yêu ma to hơn, biểu tượng lạnh có số lần đã trúng.
- [Công cụ dev] Phòng thử: chạy trên máy, mở địa chỉ `#thu/dong-bang` là vào thẳng tình huống. Bảng bên trái bật tắt kỹ năng và cấp, đổi chiêu, thả quái, đổi luật, tốc độ và làm lại bằng phím T. Không ghi vào ô lưu và không có trong bản đưa lên web.
- [Tài liệu] Cập nhật CLAUDE.md, kế hoạch Phase 6D và trang dev.

## 0.92.0 - 2026-12-27 10:41 - Ngũ hành đợt 1: Hỏa và Thủy

- [Tính năng] Hoả Cầu Thuật và Phong Hoả Luân thuộc hệ Hỏa: yêu ma trúng đòn bị thiêu đốt, mất thêm 40% sát thương của đòn trong 2 giây.
- [Tính năng] Tịch Diệt Chỉ thuộc hệ Thủy: mỗi lần trúng làm chậm 15%, trúng ba lần thì đóng băng 1 giây. Tinh anh chỉ bị chậm, boss chậm tối đa 10%.
- [Giao diện] Yêu ma đang cháy hoặc bị lạnh thì ám màu nhẹ và có biểu tượng nhỏ trên đầu.
- [Giao diện] Dòng "Thiêu đốt" trên thẻ Hoả Cầu Thuật đổi thành "Vùng cháy", để không lẫn với hiệu ứng mới.
- [Tài liệu] Thêm afflictions.ts, cập nhật kế hoạch Phase 6D và trang dev.

## 0.91.2 - 2026-12-27 00:48 - Tranh thật cho phim Linh Mạch Cổ Đàm

- [Giao diện] Phim giới thiệu Linh Mạch Cổ Đàm dùng tranh vẽ thay cho ảnh tạm.
- [Giao diện] Hai cảnh cuối có máy quay trượt dọc, nên phụ đề không che thôn và Vương Lâm.

## 0.91.1 - 2026-12-27 00:33 - Lồng tiếng phim Linh Mạch Cổ Đàm

- [Tính năng] Phim giới thiệu Linh Mạch Cổ Đàm có giọng đọc cho cả năm cảnh, chuyển cảnh theo giọng.

## 0.91.0 - 2026-12-27 00:27 - Ải Linh Mạch Cổ Đàm

- [Tính năng] Ải thứ ba của Chương 1: Linh Mạch Cổ Đàm, đánh với Thanh Mộc Giao Long. Thắng Hậu sơn thì mở.
- [Tính năng] Lần đầu vào Linh Mạch Cổ Đàm có phim giới thiệu năm cảnh, bỏ qua được và xem lại được ở màn hình chính. Hình trong phim là ảnh tạm, chưa có lồng tiếng.
- [Tính năng] Boss nói giữa trận lúc nổi giận, lúc tung tuyệt kỹ và khi trận ngã ngũ. Vương Lâm có một câu lúc vào ải.
- [Tính năng] Tư Đồ Nam báo trước về rồng khi bạn thắng Hậu sơn, và có chuyện để nói khi bạn hạ được nó.
- [Cân bằng] Giáng Long Chưởng và Định Thân Thuật giờ mở khi thắng Linh Mạch Cổ Đàm. Ô lưu đã có hai chiêu này thì vẫn giữ.
- [Giao diện] Độ khó ở bảng Chọn Ải chấm lại theo từng ải.
- [Công cụ dev] Trình chiếu phim dùng chung cho mọi ải, giọng đọc tạo bằng `scripts/voice/generate_film_voices.py`.

## 0.90.0 - 2026-12-27 00:07 - Bảng Nhân vật kín màn hình

- [Giao diện] Bảng Nhân vật ở thôn (phím C) làm lại, chiếm trọn màn hình như bảng Chọn Ải.
- [Giao diện] Trang Tu luyện là đường leo núi qua chín tầng Ngưng Khí, trên đỉnh là Trúc Cơ. Bấm vào tầng nào cũng xem được mỗi kì tăng gì và giá bao nhiêu. Nhân vật bước lên khi tu luyện, sang tầng mới có cột sáng.
- [Giao diện] Trang Chỉ số có hình Vương Lâm vẽ lớn đứng giữa, chỉ số chia nhóm hai bên. Bấm vào chỉ số nào thì biết nó đến từ đâu.
- [Giao diện] Đi được bằng phím mũi tên, Enter để tu luyện.
- [Sửa lỗi] Trỏ vào nút Vào Ải không còn hiện khung chữ nhật sau biển son.

## 0.89.0 - 2026-12-27 00:01 - Khung thoại có chữ chạy

- [Tính năng] Lời thoại chạy ra từng chữ. Bấm F hoặc bấm chuột lúc chữ đang chạy thì hiện hết câu, bấm lần nữa mới sang câu.
- [Giao diện] Khung thoại gọn hơn, chân dung không còn đè lên viền vàng phía dưới, và có dòng vai trò cạnh tên người nói.
- [Giao diện] Khi câu hiện xong, nút Tiếp sáng viền vàng và mũi tên nhún hai lần. Máy cảm ứng không còn hiện tên phím trong thôn.
- [Sửa lỗi] Bấm vào khoảng trống cạnh nút trong khung thoại giờ cũng sang câu như bấm chỗ khác.

## 0.88.2 - 2026-12-26 23:56 - Hình sân Linh Mạch Cổ Đàm

- [Công cụ dev] Thêm `scripts/blender/spring.py` dựng sân Linh Mạch Cổ Đàm. Sân chưa gắn vào game, chờ duyệt hình.
- [Tài liệu] Kịch bản phim giới thiệu Thanh Mộc Giao Long, và ải rồng làm trước Ngũ hành.

## 0.88.1 - 2026-12-26 23:23 - Đứng yên khi mở bảng ở thôn

- [Sửa lỗi] Mở bảng nhân vật hoặc bảng Chọn Ải ở thôn thì nhân vật đứng yên, không còn đi tiếp phía sau bảng hay lọt ra cổng.
- [Sửa lỗi] Bấm Ctrl+C trong bảng nhân vật không còn làm đóng bảng.

## 0.88.0 - 2026-12-26 23:17 - Bản đồ thiên hạ

- [Giao diện] Bảng Chọn Ải làm lại, chiếm trọn màn hình: năm chương là năm bức tranh cạnh nhau, bấm vào chương nào thì tranh của chương đó mở ra kèm đường đi qua các ải.
- [Giao diện] Khung bên phải có hình lớn của boss. Trỏ vào con quái nào thì hình lớn và lời mô tả đổi sang con đó.
- [Giao diện] Đi được bằng phím mũi tên và Enter. Esc lui từ chương ra toàn cảnh, bấm thêm lần nữa thì đóng.

## 0.87.0 - 2026-12-26 22:58 - Linh Thạch và tu luyện

- [Tính năng] Diệt yêu ma, tinh anh và boss thì nhận Linh Thạch. Thua vẫn giữ đủ, thắng được thêm một phần tư. Bỏ ván giữa chừng thì không có.
- [Tính năng] Tu luyện cảnh giới Ngưng Khí bằng Linh Thạch: 9 tầng, mỗi tầng ba kì, tăng vĩnh viễn sát thương và máu, tới 20% khi viên mãn.
- [Tính năng] Viên châu của Tư Đồ Nam xuất hiện trong thôn, tới gần bấm F để tu luyện. Phím C ở thôn mở bảng nhân vật với trang Chỉ số và Tu luyện.
- [Tính năng] Truyền tống trận giữa thôn mở bảng Chọn Ải, và bảng tổng kết luôn có nút Về thôn.
- [Tính năng] Ải Luyện tập giờ chỉ để thử: dùng được mọi kỹ năng, phím E và R mở ngay từ đầu, nhưng không cho Linh Thạch, kỷ lục hay mở khoá gì.
- [Cân bằng] Tịch Diệt Chỉ giờ mở khi hạ Độc Chu Vương ở Rừng gần thôn. Giáng Long Chưởng và Định Thân Thuật tạm chưa mở được trong ải thật, chờ Thanh Mộc Giao Long có ải riêng.
- [Giao diện] Viên kinh nghiệm rơi từ yêu ma đổi tên từ Linh Thạch thành Linh Khí. Bảng Chọn Ải có thêm nút Bộ kỹ năng.
- [Sửa lỗi] Mở bảng chồng lên bảng khác rồi bấm Esc thì chỉ đóng bảng trên cùng.
- [Save] Ô lưu cũ bắt đầu với 0 Linh Thạch và Ngưng Khí tầng 1. Kỹ năng đã mở vẫn giữ nguyên.
- [Công cụ dev] Máy chơi thử đo được Linh Thạch mỗi ván và chạy được với bậc tu luyện bất kỳ.

## 0.86.1 - 2026-12-26 22:32 - Lướt né tốn hơn

- [Cân bằng] Lướt hồi chiêu 1,8 giây thay vì 1,4 giây.
- [Cân bằng] Lướt ngắn tốn 35 linh lực thay vì 25, giữ phím lướt hết tầm tốn 50 thay vì 35. Đầy linh lực thì lướt hết tầm liền hai lần.

## 0.86.0 - 2026-12-26 21:59 - Kỹ năng thường chậm và nặng đòn hơn

- [Cân bằng] Kỹ năng thường hồi chiêu lâu hơn khoảng 25%, bù lại mỗi đòn đau hơn khoảng 25%. Hộ Thân Kiếm Trận xoay liên tục nên giữ nguyên.
- [Cân bằng] Phi kiếm của Ngự Kiếm Thuật và bánh xe lửa của Phong Hoả Luân bay chậm lại, dễ nhìn hơn.

## 0.85.0 - 2026-12-26 21:54 - Vào trận tay không

- [Tính năng] Vào ải không còn kỹ năng nào có sẵn, kể cả Ngự Kiếm Thuật. Lên cấp lần đầu thì mọi thẻ đều là kỹ năng, bạn chọn cái mở đầu cho ván của mình.
- [Tính năng] Ngự Kiếm Thuật không còn bị ghim trong bộ kỹ năng, bỏ ra được như mọi kỹ năng khác. Bộ chỉ cần còn ít nhất một kỹ năng.
- [Cân bằng] Yêu ma đầu ải mạnh lên chậm hơn, cuối ải vẫn khó như trước.

## 0.84.0 - 2026-12-26 21:38 - Bất Khuất Quyền và Nhất Kiếm Trảm

- [Tính năng] Chiêu Q đổi thành Bất Khuất Quyền: đấm xuống đất hất văng yêu ma quanh bạn, máu càng thấp đòn càng mạnh, tối đa thêm 80% sát thương khi còn 20% máu. Ô Q sáng dần và ghi phần cộng thêm, cú đấm cũng to và nặng tiếng hơn.
- [Tính năng] Nhất Kiếm Trảm, chiêu mới có sẵn ở phím E: chém ra một đường kiếm khí bay thẳng theo hướng ngắm, xuyên qua mọi yêu ma trên đường. Yếu hơn Giáng Long Chưởng nhưng hồi nhanh gấp đôi.
- [Cân bằng] Giáng Long Chưởng giờ phải hạ Thanh Mộc Giao Long ở ải Luyện tập mới mở.
- [Save] Ô lưu đã thắng Luyện tập vẫn giữ Giáng Long Chưởng. Ô chưa thắng mà đang mang chiêu này thì ô đó về chiêu mặc định, chiêu còn lại giữ nguyên.
- [Công cụ dev] Xoá Kiếm Tu và Pháp Tu, hai nhân vật cũ không còn chọn được. Ô lưu cũ dùng một trong hai thì về Phàm Nhân.

## 0.83.2 - 2026-12-26 20:08 - Tải ổn định hơn, cổng thôn khoá sau khi thắng Rừng

- [Sửa lỗi] Mạng chậm không còn bị báo tải hỏng khi hình của sân vẫn đang về, và thanh tiến độ chạy đều hơn.
- [Sửa lỗi] Sang cửa sổ khác trong lúc loading thì ván bắt đầu ở trạng thái tạm dừng.
- [Sửa lỗi] Hình nhân vật hoặc yêu ma tải quá lâu thì có nút thử lại, không còn kẹt ở màn hình loading.
- [Tính năng] Thắng Rừng gần thôn rồi thì cổng thôn khoá lại, đi tiếp từ bảng Chọn Ải.

## 0.83.1 - 2026-12-26 18:20 - Trận Giao Long mượt và gọn hơn

- [Sửa lỗi] Hết khựng hình khoảng 0,2 giây ở lần đầu mất máu, tốn linh lực hay dùng chiêu trong trận. Cầu máu, cầu linh lực và các ô chiêu giờ dâng đầy lúc vào trận.
- [Cân bằng] Thần Long Bãi Vĩ: rồng lao tới sát người chơi rồi mới khoá chỗ và quật, không còn quật từ một góc sân. Vùng đỏ hiện 0,7 giây trước cú quật. Né bằng cách áp sát đầu rồng, hoặc lướt lúc đuôi quét qua; quật xong rồng chưa cắn ngay, nên kịp lùi ra.
- [Giao diện] Long Châu Dẫn Lôi: bỏ khung đỏ của hai tia sét. Tia chạy sát mặt sàn nên thấy đúng chỗ sẽ mất máu.

## 0.83.0 - 2026-12-26 17:40 - Giao Long chín lượt lao và hai tia sét

- [Cân bằng] Cửu Thiên Giáng Long lao chín lượt, làn đỏ khoá muộn dần về cuối. Vệt sét ở lại tới hết chiêu, tối đa bốn vệt cùng lúc, nên phải chọn chỗ đứng còn đường lướt. Vòng nổ cuối báo lâu hơn một chút để kịp lướt ra.
- [Cân bằng] Long Châu Dẫn Lôi quét nhanh hơn và có thêm tia sét tím quay ngược chiều. Hai tia luôn gặp nhau ở bốn hướng cố định: đứng ở đó thì một lần lướt qua được cả hai. Long Châu nhiều máu hơn, và rồng không còn quay đầu giữa chiêu.
- [Cân bằng] Ải luyện tập dài 5 phút, lên tối đa cấp 15, và máu boss gấp 1,5.

## 0.82.0 - 2026-12-26 17:25 - Chọn kiểu cảnh báo chiêu của boss

- [Tính năng] Cài đặt có thêm mục Cảnh báo chiêu boss với ba mức: Đầy đủ như cũ, Tối giản chỉ còn viền mảnh sáng lên ngay trước lúc đòn nổ, và Tắt cho người đã thuộc chiêu. Đổi được cả khi đang tạm dừng giữa trận.
- [Tính năng] Ở cả ba mức, vòng vàng báo nhịp đỡ, vệt sét rồng để lại trên sàn, và cảnh báo của quái thường, tinh anh, Thiên Phạt vẫn hiện như cũ.

## 0.81.0 - 2026-12-26 16:55 - Hai chiêu của Giao Long buộc phải lướt

- [Cân bằng] Cửu Thiên Giáng Long: làn đỏ bám theo bạn rồi loé sáng và khoá lại ngay trước khi rồng lao tới. Làn rộng hơn, đi bộ không kịp ra, phải lướt. Vệt sét đọng 3 giây và vòng nổ cuối rộng hơn.
- [Cân bằng] Long Châu Dẫn Lôi: tia sét dài từ mép này sang mép kia của sân nên không còn góc trốn. Giữa chiêu rồng quay đầu quét ngược chiều, và vòng điện quanh Long Châu rộng hơn.

## 0.80.0 - 2026-12-26 16:37 - Bầy sói có hình vẽ mới

- [Tính năng] Yêu Lang và Huyết Lang Vương có hình vẽ thay cho hình pixel: chạy bằng sáu dáng, đứng yên có nhịp thở, thu mình trước khi vồ và duỗi người lúc bay.
- [Tính năng] Viền sáng của tinh anh hiện rõ trên cả hình vẽ, không chỉ trên hình pixel.
- [Công cụ dev] `npm run sprites:poses -- yeu_lang` và `-- huyet_lang_vuong` ghép bảng dáng của bầy sói. Tinh anh có nhịp chân riêng bằng `animationFps` trong `champions.json`.

## 0.79.0 - 2026-12-26 16:25 - Hai chiêu của Giao Long khó hơn

- [Cân bằng] Cửu Thiên Giáng Long lao năm lượt thay vì bốn và báo trước ngắn hơn. Mỗi lượt để lại một vệt sét trên sàn 1,5 giây, giẫm vào là trúng. Lượt cuối rồng đâm xuống giữa làn rồi nổ một vòng lớn.
- [Cân bằng] Long Châu Dẫn Lôi: tia sét quét nhanh dần, Long Châu có nhiều máu hơn và lâu lâu phóng một vòng điện quanh nó, nên phải lùi ra rồi vào lại.

## 0.78.0 - 2026-12-26 16:00 - Cửu U Yêu Vương bước đi

- [Tính năng] Cửu U Yêu Vương đi bằng tám dáng thay vì bốn, hai chân đổi nhau rõ ràng và tay vung theo, cả lúc thường lẫn lúc nổi giận. Đứng yên thì có nhịp thở.
- [Công cụ dev] `npm run sprites:poses -- cuu_u_yeu_vuong` ghép bảng dáng của ông ta, và ghép được thân trên của ô này lên chân của ô kia để sửa lỗi vẽ.

## 0.77.0 - 2026-12-26 15:58 - Giao Long nổi giận

- [Tính năng] Còn nửa máu thì Thanh Mộc Giao Long nổi giận: gầm lên, thân nứt sáng đỏ cam, bay và ra đòn nhanh hơn.
- [Tính năng] Tuyệt kỹ Cửu Thiên Giáng Long: trời tối sầm, rồng bay khuất vào mây rồi cả thân lao cắt qua sân bốn lượt, mỗi lượt một hướng, lượt sau nhanh hơn lượt trước. Chạy ra khỏi làn đỏ hoặc lướt đúng lúc đầu rồng tới. Xong thì rồng kiệt sức hơn 3 giây.
- [Tính năng] Long Châu Dẫn Lôi: rồng nhả Long Châu xuống sân, tia sét nối ngọc với đầu rồng quét vòng quanh sân. Đánh vỡ Long Châu thì rồng choáng 3,5 giây, để lâu thì Long Châu nổ. Kỹ năng lôi hệ không làm rồng bị thương nhưng đánh vỡ được Long Châu.
- [Cân bằng] Thanh Mộc Giao Long có nhiều máu hơn một chút.
- [Công cụ dev] Đòn của quái có thêm `isUltimate`: HUD báo tuyệt kỹ, và Định Thân Thuật không giữ được giữa chừng.

## 0.76.0 - 2026-12-26 15:39 - Tinh anh có hình riêng

- [Tính năng] Huyết Lang Vương có hình riêng: lông đỏ máu, bờm đen, mắt hổ phách, không còn là Yêu Lang phóng to. Hình này cũng hiện ở bảng Chọn Ải.
- [Công cụ dev] Tinh anh nào cũng có thể có hình riêng: thêm vào `CHAMPION_ART` (hình pixel) hoặc `ENEMY_SPRITES` (ảnh vẽ) bằng mã của nó. Không khai báo thì mượn hình của con gốc.

## 0.75.0 - 2026-12-26 15:31 - Giao Long khó né hơn và đòn chỉ đỡ được

- [Tính năng] Đòn mới của Thanh Mộc Giao Long, Long Uy Chấn Thiên: sóng gầm phủ cả sân, chạy hay lướt đều không né được. Dựng trận đúng lúc vòng vàng khít vào chân thì không sao. Đỡ sớm quá thì mất hết linh lực và choáng 1,5 giây, không đỡ thì mất thêm máu.
- [Cân bằng] Bàn Long Tỏa siết nhanh hơn và nổ hai nhịp: ở giữa trước, vành ngoài sau.
- [Cân bằng] Thần Long Bãi Vĩ báo trước ngắn hơn, vùng an toàn sát đầu rồng hẹp hơn, và quật xong thì quật ngược lại.
- [Cân bằng] Tiềm Uyên có vòng nổ rộng hơn, nổ sớm hơn, và rồng vọt hai lần liên tiếp vào hướng bạn đang chạy.
- [Cân bằng] Giao Long nghỉ 2 giây giữa hai đòn, trước là 3 giây.
- [Giao diện] Lần đầu gặp đòn chỉ đỡ được thì có mẹo nhắc cách đỡ.

## 0.74.0 - 2026-12-26 15:15 - Yêu Lang Vương, người cha và vòng sáng dưới chân

- [Giao diện] Yêu Lang Vương có hình vẽ mới, to hơn, với dáng riêng cho lúc đi, đứng thở, thu mình, lao, chồm lên dậm đất, đáp đất, tru và choáng. Tầm đòn và vùng trúng đòn giữ nguyên.
- [Giao diện] Người cha trong thôn có hình vẽ mới: bổ từng nhát rìu, giơ con búp bê lên ngắm, và dừng tay quay sang khi bạn tới gần.
- [Tính năng] Boss và người cha có vòng sáng dưới chân như nhân vật của bạn, mỗi người một màu. Trong thôn nhân vật cũng có vòng.
- [Sửa lỗi] Vào thôn ngay giữa trận thì quái của trận cũ không còn đứng lại trong thôn.
- [Công cụ dev] Kiểu vòng và ai dùng vòng nào khai báo ở footRings.ts, sẵn chỗ cho nhiều kiểu vòng. Thêm nhân vật, boss hay NPC mà quên khai báo vòng thì TypeScript báo lỗi.
- [Công cụ dev] Lệnh `npm run sprites:poses` ghép ảnh dáng của người cha và Yêu Lang Vương.

## 0.73.0 - 2026-12-26 14:57 - Boss Thanh Mộc Giao Long

- [Tính năng] Thanh Mộc Giao Long là boss mới của ải Luyện tập, thay Yêu Lang Vương ở đó. Rồng từ mây sà xuống, đánh trúng khúc thân nào cũng mất máu, chỉ cái đầu gây sát thương khi chạm.
- [Tính năng] Ba đòn mới: Bàn Long Tỏa cuộn thân nhốt bạn rồi siết và nổ, Thần Long Bãi Vĩ quật đuôi quét nửa sân, Tiềm Uyên lặn xuống đất đuổi theo rồi vọt lên và cắm xuống chỗ thứ hai.
- [Tính năng] Nội tại của rồng: miễn nhiễm lôi hệ. Thiên Lôi Phù và Cửu Thiên Huyền Lôi không gây sát thương lên nó, có ghi ở bảng Chọn Ải và dưới thanh máu.
- [Công cụ dev] Bỏ ô Rồng bay thử trong bảng Debug, vì đã có boss thật: dùng Gọi boss ngay và Bất tử.
## 0.72.1 - 2026-12-26 15:38 - Rà lại tương tác môi trường

- [Sửa lỗi] Vùng cháy của Hoả Cầu Thuật không còn tự đốn cây khô, đập chum và hất lá theo từng nhịp cháy. Cú rơi của cầu lửa vẫn đập vỡ đồ.

## 0.72.0 - 2026-12-26 15:22 - Thùng dầu, nước dẫn điện, linh tuyền và cây đổ

- [Tính năng] Thùng dầu có dải son đỏ: đánh trúng thì xì lửa rồi nổ, làm đau quái đứng gần và nổ lây sang thùng bên cạnh. Vụ nổ không làm bạn mất máu.
- [Tính năng] Vũng nước dẫn điện: Thiên Lôi đánh vào thì mọi con quái đứng trong vũng, và trong các vũng chạm nhau, đều bị giật. Đập vỡ vại nước để tạo thêm vũng.
- [Tính năng] Linh tuyền hồi máu khi bạn đứng cạnh. Hồi hết phần của nó thì cạn, một lúc sau đầy lại.
- [Tính năng] Cây khô chém ba nhát thì đổ theo hướng chém, đè quái và nằm chặn đường một lúc.
- [Tính năng] Bảng tổng kết có thêm dòng sát thương Môi trường.
- [Giao diện] Mảnh vỡ và lá bay ít hơn, nhỏ hơn và có hình rõ: mảnh sành cong, nan tre, miếng đan, ván thùng; lá trúc, lá phong có gân.

## 0.71.0 - 2026-12-26 15:05 - Hậu sơn có cỏ và chậu cây, thôn có gà chó

- [Tính năng] Hậu sơn có bụi cỏ cao mọc qua khe đá, rạp khi có người đi qua. Chum, sọt và chậu cây vỡ được, thỉnh thoảng rơi Linh Thạch. Lá trúc bay lên khi chém, lướt và khi có vụ nổ.
- [Tính năng] Trong thôn có gà mổ thóc và chó đi quanh. Lại gần hoặc lướt qua thì chúng bỏ chạy; chó thấy bạn từ xa thì đứng nhìn và vẫy đuôi.
- [Tính năng] Cha ngừng tay và quay lại nhìn khi bạn còn ở xa. Vài mái nhà trong thôn có khói bếp.

## 0.70.0 - 2026-12-26 14:52 - Dấu vết của chiêu, lá bay và đom đóm

- [Tính năng] Chiêu riêng, Giáng Long Chưởng và Bát Hoang Lục Hợp để lại vết nứt trên mặt sân. Thiên Lôi, Hoả Cầu Thuật và Phá Diệt Cấm để lại vết cháy còn tàn lửa. Vết mờ dần sau vài giây và luôn nằm dưới vùng cảnh báo.
- [Tính năng] Chém hoặc tung chiêu vào bụi cỏ cao thì cỏ vụn bay lên. Ở Rừng gần thôn, vụ nổ và cú lướt hất lá khô bay rồi chao xuống đất.
- [Tính năng] Đom đóm và bụi nắng dạt ra khi bạn lại gần hoặc khi có vụ nổ.

## 0.69.0 - 2026-12-26 14:39 - Cỏ rạp và đồ vỡ được

- [Tính năng] Rừng gần thôn có bụi cỏ cao: rạp xuống khi người và quái đi qua, khi lướt, chém hoặc trúng chiêu, rồi đung đưa bật dậy.
- [Tính năng] Chum và sọt trong rừng lắc khi chạm vào, vỡ khi bị đánh trúng hoặc lướt qua, thỉnh thoảng rơi Linh Thạch.
- [Tính năng] Cỏ trong thôn cũng rạp theo bước chân.
- [Tài liệu] Thêm kế hoạch Phase 8D về tương tác môi trường.

## 0.68.0 - 2026-12-26 13:48 - Rồng gầm và trời nổi giông

- [Công cụ dev] Rồng bay thử lâu lâu ngẩng đầu gầm: sóng khí toả từ miệng, vòng sóng lan trên sàn, bụi lá dạt ra, Long Châu loé sáng và màn hình rung nhẹ.
- [Công cụ dev] Khi rồng có mặt, sân tối dần và ngả xanh lạnh, lâu lâu có chớp xa kèm tiếng sấm. Rồng đi thì trời quang dần.

## 0.67.0 - 2026-12-26 12:04 - Sét luôn quấn quanh rồng bay thử

- [Công cụ dev] Rồng bay thử lúc nào cũng có các tia sét nhỏ quấn quanh khắp thân. Đợt sét lớn chạy từ đuôi lên đầu vẫn giữ.

## 0.66.0 - 2026-12-26 11:34 - Vương Lâm đỡ đòn, trúng đòn và tung chiêu mới

- [Giao diện] Phàm Nhân có dáng mới khi đỡ đòn, trúng đòn và tung chiêu: khiên giơ ngang mặt, trúng đòn thì bật ngửa ra sau, tung chiêu thì dựng kiếm vận khí rồi nện xuống. Từ nay mọi động tác cùng một kiểu vẽ.
- [Công cụ dev] Lệnh npm run sprites:actions ghép thêm ảnh đỡ đòn, trúng đòn và tung chiêu. Đủ ba ảnh thì bỏ các hình 4x4 cũ khỏi sheet.

## 0.65.0 - 2026-12-26 11:30 - Uy áp quanh rồng bay thử

- [Công cụ dev] Rồng bay thử có mắt rực lửa kéo vệt sáng, mây giông quấn quanh thân và lôi điện chạy từ đuôi lên đầu.
- [Công cụ dev] Bóng rồng đậm và rộng hơn, bụi và lá trên sân bị cuốn theo đường bay.

## 0.64.1 - 2026-12-26 11:20 - Rồng bay thử mượt và uốn mạnh hơn

- [Công cụ dev] Rồng bay thử đổi hướng không còn khựng: đầu xoay dần quanh cổ thay vì lật ngay, thân lăn đều, vào cua mềm và tự bẻ lái tránh cột.
- [Công cụ dev] Rồng dài 13 thay cho 10 đơn vị, uốn lượn rộng và nhiều khúc hơn.

## 0.64.0 - 2026-12-26 11:18 - Vương Lâm đứng và chém mượt hơn

- [Giao diện] Phàm Nhân có dáng đứng mới, thở nhẹ và dải băng đầu lay. Nhát chém có 7 khung thay cho 4, hai chân trụ vững.
- [Công cụ dev] Lệnh npm run sprites:actions ghép cả ảnh chạy, đứng và chém, thay cho sprites:run. File spritesheet.json ghi được tâm người của từng ô.

## 0.63.0 - 2026-12-26 11:09 - Rồng Thanh Mộc Giao Long bay thử

- [Công cụ dev] Bảng Debug có ô Rồng bay thử: Thanh Mộc Giao Long lượn quanh người chơi và lao cắt qua sân, thân uốn liền theo đường bay. Chỉ để xem hình, chưa có máu và đòn đánh.
- [Công cụ dev] Script scripts/build-dragon-art.mjs cắt ảnh rồng thành thân lặp lại được, vây, đầu, chân, mây và Long Châu.

## 0.62.0 - 2026-12-26 10:58 - Vương Lâm chạy mượt hơn

- [Giao diện] Phàm Nhân có động tác chạy mới, 8 khung thay cho 4: hai chân đổi bước rõ ràng, kiếm đưa ra sau lưng.
- [Công cụ dev] Lệnh npm run sprites:run ghép động tác chạy 8 khung vào sprite sheet của một nhân vật.

## 0.61.0 - 2026-12-26 01:18 - Sân đấu có chất liệu, mũi tên chỉ đường

- [Giao diện] Đá, gỗ, mái ngói, cỏ và cây ở Hậu sơn và Rừng gần thôn có vân nổi, cỏ và cây lay theo gió. Linh khí bay lơ lửng quanh nhân vật.
- [Tính năng] Trong thôn có mũi tên vàng quanh chân chỉ tới cha, hoặc ra cổng thôn khi đã nói chuyện xong. Tới gần thì mờ dần.
- [Giao diện] Nút tạm dừng dời lên góc phải trên, nút Debug nằm ngay dưới.

## 0.60.0 - 2026-12-26 01:06 - Thôn ban đêm

- [Tính năng] Thắng Rừng gần thôn rồi trở về thì trời đã tối: trăng xanh, đèn lồng và cửa sổ sáng rõ, đom đóm, ao phản chiếu ánh trăng.
- [Tính năng] Cài đặt có mục Trời ở thôn: Theo truyện, Ngày hoặc Đêm. Đổi được ngay khi đang ở trong thôn.

## 0.59.0 - 2026-12-26 00:37 - Thôn có chất liệu, nước và đèn lồng

- [Giao diện] Đá, gỗ, mái rơm, vách đất, cỏ và lá trong thôn có vân nổi. Đường đất hoà vào cỏ, không còn mép cắt.
- [Giao diện] Ao có nước gợn, đậm dần ra giữa, lấp lánh nắng và viền bọt. Quanh bờ có cụm đá và lau sậy.
- [Giao diện] Đèn lồng giấy ở đầu cầu, ngã đường, chợ và sân nhà, có lửa nhấp nháy. Đom đóm bay quanh người chơi.
- [Giao diện] Cỏ, lau và tán cây lay theo gió. Đống rơm tròn có cọc giữa, hai đầu cầu có dốc đất.
- [Công cụ dev] Script tạo vân bề mặt (scripts/build-surface-art.mjs).

## 0.58.0 - 2026-12-26 00:03 - Ánh sáng mới

- [Tính năng] Cài đặt có mục Đồ hoạ với hai mức. Cao có quầng sáng và bóng nét hơn, Cân bằng nhẹ hơn cho máy yếu. Đổi được ngay giữa ván.
- [Giao diện] Thôn có nắng chiều vàng, bóng đổ dài. Hậu sơn ngả màu ngọc.
- [Giao diện] Đèn đá, cửa sổ và rào trận pháp có quầng sáng. Đá và gỗ có độ bóng nhẹ.
- [Giao diện] Nhân vật, quái và chiêu giữ nguyên màu vẽ, không bị ánh sáng mới làm nhạt đi.

## 0.57.0 - 2026-12-25 23:12 - Cốt truyện: thôn, người cha và phim mở đầu

- [Tính năng] Menu có nút Cốt truyện. Lần đầu bấm vào sẽ xem phim mở đầu năm cảnh có giọng đọc và phụ đề, bấm để sang cảnh, bỏ qua được và xem lại được từ menu.
- [Tính năng] Thôn dưới núi rộng 64 x 64, đi lại tự do: nhà của Vương Lâm, chợ, lò rèn, tiệm thuốc, xóm nhỏ, ruộng, ao có cầu và cổng đá phong ấn. Trong thôn không có quái và không đánh nhau.
- [Tính năng] Nói chuyện với cha bằng phím F. Lời của ông đổi theo việc vừa xảy ra, và những đoạn đã nghe được nhớ trong ô lưu.
- [Tính năng] Cổng thôn phía bắc dẫn vào Rừng gần thôn. Thắng hay thua đều có nút Về thôn.
- [Giao diện] Mỗi lúc chỉ có một giọng nói. Khi có lời dẫn, nhạc nền tự nhỏ lại còn 30% rồi to lại.
- [Tính năng] Cài đặt có thêm thanh âm lượng Giọng nói.
- [Giao diện] Đứng sau nhà trong thôn thì vẫn thấy bóng nhân vật.
- [Công cụ dev] Script tạo giọng đọc (scripts/voice/), xử lý ảnh truyện (scripts/build-story-art.mjs) và dựng thôn (scripts/blender/village.py).

## 0.56.2 - 2026-12-25 22:21 - Lời chú phần thưởng không bị cắt

- [Sửa lỗi] Trong bảng Chọn Ải, lời chú khi trỏ vào thẻ phần thưởng đầu tiên không còn bị mép bảng cắt mất chữ.

## 0.56.1 - 2026-12-25 22:12 - Cảnh boss xuất hiện gọn và rõ hơn

- [Sửa lỗi] Boss giáng lâm không còn bị một đĩa đen cắt ngang người và không còn vụn tím dưới chân. Cả hai nằm trong ảnh vụ nổ cũ, nay thay bằng trận triệu hồi xoay trên sàn và khói đen tím mềm phía sau boss.
- [Giao diện] Lúc boss gầm đổi giai đoạn, boss chết và tinh anh chết cũng dùng yêu khí mới.
- [Giao diện] Tên boss và lời cảnh báo boss đổi sang chữ vàng cổ, quầng đỏ máu. Camera nhìn lệch xuống một chút để dải tên không che chân boss.
- [Giao diện] Lời nhắc trong cảnh boss là "Nhấn hoặc chạm để bỏ qua".

## 0.56.0 - 2026-12-25 21:42 - Bảng Chọn Ải mới

- [Giao diện] Bảng chọn map đổi tên thành Chọn Ải và gọn hơn: chương chưa ra mắt có ổ khoá, phần thưởng thành các thẻ nhỏ, trỏ vào để xem cách mở.
- [Giao diện] Tinh anh có nhãn vàng, boss có nhãn và nền đỏ. Nút Vào Ải là biển son lớn như nút Bắt đầu.
- [Giao diện] Bản đồ có đốm sáng trôi dọc đường đi, vòng sáng ở chương đang xem và núi lệch nhẹ theo chuột. Đổi ải thì danh sách quái trượt vào lần lượt.
- [Tính năng] Thắng một ải thì có nút Ải tiếp theo để đi thẳng vào ải kế.
- [Giao diện] Xem ải khác trong bảng không còn làm đổi ải đang chọn ở menu. Ải đã thắng ghi thời gian thắng nhanh nhất.
- [Cân bằng] Boss của Luyện tập là Yêu Lang Vương thay cho Cửu U Yêu Vương.

## 0.55.0 - 2026-12-25 21:22 - Bản đồ chọn map, màn hình loading và cảnh boss

- [Tính năng] Chọn map trên bản đồ lớn có năm chương. Chương 1 "Phàm nhân cầu đạo" đã mở với Rừng gần thôn và Hậu sơn, các chương sau ghi "Sắp có". Luyện tập có chỗ riêng.
- [Tính năng] Mỗi map cho xem trước quái, tinh anh và boss kèm hình và mô tả ngắn, cùng thời lượng, độ khó và những kỹ năng, map mở được.
- [Tính năng] Màn hình loading khi mở game và khi vào map, với tiến độ thật, mẹo chơi hoặc câu dẫn truyện. Tải hỏng thì báo rõ, có nút thử lại hoặc chơi với hình đơn giản.
- [Tính năng] Boss có cảnh xuất hiện khoảng hai giây: camera hướng về boss, hiện tên và danh hiệu. Trận đứng yên nên bạn không mất máu, và nhấn phím bất kỳ để bỏ qua.
- [Giao diện] Người mới được chọn sẵn Rừng gần thôn thay cho Luyện tập.
- [Công cụ dev] Bài chơi thử cho bảng chọn map, loading, tải hỏng và cảnh boss. Vết trận đấu trùng mốc cũ khi bỏ cảnh boss.

## 0.54.0 - 2026-12-25 21:06 - Map mới: Rừng gần thôn

- [Tính năng] Map đầu tiên của Chương 1: Rừng gần thôn, dài 5 phút, dễ hơn Hậu sơn. Trảng cỏ có cây cổ thụ, đá, thân cây đổ và một nền đá cổ phủ rêu.
- [Tính năng] Quái mới Độc Chu: nhện rừng đứng từ xa phun độc theo một làn báo trước. Bản tinh anh Độc Chu Vương phun năm tia một lúc.
- [Tính năng] Boss mới Yêu Lang Vương ở cuối Rừng, còn nửa máu thì nổi giận và toả thêm đạn.
- [Tính năng] Thắng Rừng gần thôn mới mở Hậu sơn, tức Màn 1 trước đây. Ô lưu đã thắng Màn 1 thì Hậu sơn vẫn mở, kỷ lục giữ nguyên.
- [Giao diện] Màn thử đổi tên thành Luyện tập. Bảng tổng kết ghi đúng tên boss vừa hạ và báo map vừa mở.
- [Sửa lỗi] Biểu ngữ báo đợt quái và báo tinh anh không còn làm nhau hiện sai khi ra cùng lúc.
- [Công cụ dev] Script Blender dựng rừng ở scripts/blender/forest.py, phần xuất file và bake bóng dùng chung với hậu sơn. Kiểu đòn bắn thẳng bolt và trường keepDistance dùng được cho mọi quái. Máy chơi thử chờ sân nạp xong mới chơi.

## 0.53.1 - 2026-12-25 20:41 - Sân đấu và danh sách quái thành dữ liệu

- [Công cụ dev] Sân đấu khai báo trong src/data/arenas.ts và đổi được khi vào màn. Mỗi màn chọn sân và danh sách quái riêng. Lối chơi và hình ảnh giữ nguyên.
- [Tài liệu] Ghi các quyết định của Phase 8: map đi theo cốt truyện, Chương 1 gồm Rừng và Hậu sơn.

## 0.53.0 - 2026-12-25 20:23 - Làm lại bảng chọn bộ kỹ năng

- [Giao diện] Bảng chọn bộ kỹ năng gọn hơn: một thanh ghi hai chiêu E, R và 6 ô kỹ năng thường, lưới thẻ chỉ có hình và tên, mô tả nằm trong một khung chi tiết bên phải. Rê chuột để xem thử, bấm để trang bị hoặc gỡ.
- [Giao diện] Khung chi tiết ghi hồi chiêu, tu vi cần có để lên dạng tối thượng, và cách mở kỹ năng còn khoá. Chấm ngọc trên thẻ báo kỹ năng dùng chung tu vi với một kỹ năng khác trong bộ.
- [Tính năng] Nút Tự điền lấp các ô còn trống, nút Đặt lại chỉ giữ kỹ năng khởi đầu.
- [Giao diện] Mọi hộp thoại mở ra mượt hơn, có vệt vàng quét qua một lần và thanh cuộn mảnh. Máy bật chế độ giảm chuyển động thì tắt hết.

## 0.52.0 - 2026-12-25 19:49 - Kho kỹ năng và chọn bộ trước màn

- [Tính năng] Kho kỹ năng mở dần: hạ từng tinh anh, thắng Màn thử và thắng Màn 1 để mở năm kỹ năng thường, Định Thân Thuật và Hoán Vũ. Hạ tinh anh rồi thua ván vẫn được mở, và bảng tổng kết báo kỹ năng vừa mở.
- [Tính năng] Trước màn chọn tối đa 6 kỹ năng thường, kỹ năng khởi đầu luôn có mặt. Thẻ lên cấp chỉ ra kỹ năng trong bộ này, và game nhớ bộ đã chọn.
- [Tính năng] Ô lưu cũ giữ nguyên kỷ lục và có sẵn mọi kỹ năng. Muốn mở dần từ đầu thì chơi ở ô lưu mới.
- [Tài liệu] Ghi các quyết định của Phase 6B, và cách khai báo mốc mở kỹ năng.

## 0.51.2 - 2026-12-25 19:29 - Ấn cấm chế ở trong sân, lực đẩy không bị mất

- [Sửa lỗi] Phá Diệt Cấm không còn đặt ấn ra ngoài sân khi bạn đứng gần mép, hoặc ra ngoài rào trận pháp lúc đánh boss.
- [Sửa lỗi] Đòn nhẹ, như vết cháy của Hoả Cầu Thuật, không còn làm mất lực đẩy của đòn mạnh vừa trúng.
- [Tài liệu] Cập nhật mục lục kế hoạch, backlog, Phase 5, 6 và 6B cho đúng với bản hiện tại.

## 0.51.1 - 2026-12-25 17:07 - Bát Hoang Lục Hợp chậm và rộng hơn

- [Cân bằng] Bát Hoang Lục Hợp hồi chiêu 20 giây thay vì 10, sát thương nổ 120 thay vì 150.
- [Cân bằng] Trận Bát Hoang Lục Hợp rộng hơn, bán kính 6 thay vì 5. Nhịp dịch chuyển và lúc nối trận chậm lại.
- [Cân bằng] Yêu ma khựng 0,1 giây khi trúng đòn thay vì 0,16 giây.

## 0.51.0 - 2026-12-25 16:27 - Chỉnh cỡ HUD và tắt mở mô tả kỹ năng

- [Tính năng] Cài đặt có thêm thanh trượt cỡ HUD trong trận, từ 70% đến 130%. Màn hình hẹp thì tự dừng ở mức còn vừa.
- [Tính năng] Cài đặt có thêm nút hiện mô tả kỹ năng khi rê chuột và khi chiêu vừa mở. Mặc định tắt.
- [Sửa lỗi] Lời nhắc hiện lúc đang đánh boss không còn đè lên tên boss.

## 0.50.1 - 2026-12-25 15:55 - Khung mô tả gọn hơn

- [Giao diện] Khung mô tả kỹ năng và thẻ giới thiệu chiêu vừa mở nhỏ lại, đỡ che sân.
- [Sửa lỗi] Mẹo nhắc phím không còn nhắc tới chiêu đã đổi ra ở menu.
- [Sửa lỗi] Chơi lại lúc đang rê chuột vào một kỹ năng thì không còn sót khung trống.
- [Sửa lỗi] Tắt rồi bật lại mẹo chơi giữa ván thì mẹo đã xem không hiện lại.

## 0.50.0 - 2026-12-25 15:09 - Màn 8 phút, bốn ô kỹ năng, gom thẻ và mẹo chơi

- [Cân bằng] Màn 1 còn 8 phút thay vì 10. Yêu ma đông hơn 10% ở mọi màn.
- [Cân bằng] Boss và tinh anh tăng 30% máu, sát thương và tốc độ chạy. Nhịp ra đòn và thời gian báo trước giữ nguyên.
- [Tính năng] Mang được 4 kỹ năng thường mỗi ván thay vì 3.
- [Tính năng] Máu tự hồi 0,2 mỗi giây. Tu vi mới Hồi Xuân Quyết cộng thêm 0,2 mỗi giây cho mỗi cấp.
- [Tính năng] Sau cấp 5, cứ 2 cấp bảng chọn thẻ mới mở một lần. Ô thẻ mới trên thanh kỹ năng cho biết đang có mấy thẻ, nhấn F để chọn sớm. Trước khi boss ra, thẻ còn chờ tự mở.
- [Giao diện] Rê chuột vào ô kỹ năng thì hiện tác dụng, sát thương và thời gian hồi. Chiêu E và R vừa mở thì có thẻ giới thiệu ngắn.
- [Giao diện] Mẹo chơi hiện đúng lúc trong trận, tắt được trong Cài đặt.

## 0.49.0 - 2026-12-25 13:43 - Hoả Cầu Thuật, Phá Diệt Cấm và Luyện Hồn

- [Tính năng] Kỹ năng thường mới Hoả Cầu Thuật: cầu lửa rơi vào chỗ yêu ma đông nhất và để lại vùng cháy. Lên tối thượng cùng Kiếm Ý thành Phần Thiên Hoả Vũ, tám cầu lửa trút xuống liên tiếp.
- [Tính năng] Kỹ năng thường mới Phá Diệt Cấm: ấn cấm chế nằm chờ quanh bạn, yêu ma giẫm vào thì nổ. Lên tối thượng cùng Khinh Thân Quyết thành Sinh Tử Cấm, các ấn ở gần nối với nhau và nổ dây chuyền.
- [Tính năng] Kỹ năng thường mới Luyện Hồn: hồn phách tự đuổi theo yêu ma. Lên tối thượng cùng Tụ Linh Quyết thành Toả Hồn, hồn trói yêu ma lại rồi nổ. Boss và tinh anh vẫn cử động được khi bị trói.

## 0.48.0 - 2026-12-25 13:02 - Tịch Diệt Chỉ, Địa Liệt và Định Thân phủ cả sân

- [Tính năng] Kỹ năng thường mới Tịch Diệt Chỉ: chỉ kình xám xuyên cả hàng yêu ma. Lên tối thượng cùng Tĩnh Tâm Quyết thành Hoàng Tuyền Chỉ, một dòng sông vàng quét rộng trước mặt.
- [Tính năng] Kỹ năng thường mới Địa Liệt: mặt đất nứt về phía yêu ma, đá nhọn trồi lên từng mũi. Lên tối thượng cùng Kim Thân thành Sơn Băng, nứt sáu hướng và có đá tảng đổ xuống ở cuối mỗi vết.
- [Cân bằng] Định Thân Thuật hồi 15 giây thay vì 20, và vòng khí toả ra khắp phần sân đi lại được.
- [Giao diện] Thẻ tu vi nhắc đúng kỹ năng bạn đang có, vì một tu vi nay mở được tối thượng cho hai kỹ năng.

## 0.47.0 - 2026-12-25 12:40 - Định Thân Thuật, Hoán Vũ và chọn chiêu trước màn

- [Tính năng] Chọn 2 trong 4 chiêu cho phím E và R ngay ở menu. Game nhớ lựa chọn theo ô lưu. Ô E mở ở cấp 3, ô R mở ở cấp 5, dù đặt chiêu nào.
- [Tính năng] Chiêu mới Định Thân Thuật: vòng khí toả ra, chạm yêu ma nào thì con đó đứng yên 3 giây rồi mất 30% máu tối đa. Boss và tinh anh đứng yên 1,5 giây, mất 20% máu hiện tại. Boss đang tung tuyệt kỹ thì không giữ được. Hồi 20 giây.
- [Tính năng] Chiêu mới Hoán Vũ: mưa rào phủ cả sân 10 giây, bạn chạy nhanh hơn 40%, yêu ma chậm đi 35% (boss 15%) và nhận thêm 25% sát thương. Hồi 15 giây, tính từ lúc mưa tạnh.
- [Cân bằng] Yêu ma đông hơn 20% ở mọi màn. Nhịp lên cấp giữ như cũ.
- [Giao diện] Menu gọn lại trên màn hình thấp để mọi nút nằm trong một màn.
- [Save] Ô lưu cũ dùng tiếp được, với Giáng Long Chưởng và Bát Hoang Lục Hợp gắn sẵn.
- [Công cụ dev] Số lượng quái chỉnh bằng một số: `WAVE_RULES.quantity` trong `difficulty.ts`.

## 0.46.1 - 2026-12-25 11:16 - Rồng xoay rộng và chậm hơn

- [Cân bằng] Giáng Long Chưởng xoay quanh người với vòng rộng thêm hơn một nửa, đánh tới quái ở xa hơn. Rồng bay chậm lại cả lúc xoay lẫn lúc lao đi.
- [Sửa lỗi] Tung chiêu sát tường thì rồng vẫn nổ đúng trên đường ngắm.

## 0.46.0 - 2026-12-25 11:07 - Giáng Long Chưởng xoay quanh người rồi mới lao đi

- [Tính năng] Rồng của Giáng Long Chưởng xoắn từ thân người ra, bay một vòng quanh nhân vật rồi mới lao theo hướng đã ngắm và nổ. Vòng xoay đi theo khi bạn chạy hoặc lướt.
- [Cân bằng] Lúc xoay, rồng đánh trúng mỗi con quái ở gần một lần và hất ra xa. Sát thương lúc lao đi, lúc nổ và hồi chiêu giữ nguyên.
- [Công cụ dev] Bảng Debug có thanh kéo số vòng xoay, từ 0 đến 3. Để 0 thì rồng bay thẳng như trước.

## 0.45.0 - 2026-12-25 10:32 - Xem nhật ký thay đổi ngay ở menu

- [Tính năng] Số version ở menu nay là nút "Có gì mới", mở nhật ký thay đổi của từng phiên bản. Hiện 10 bản mới nhất, bấm Xem thêm để đọc bản cũ hơn.
- [Công cụ dev] Trang Nhật ký của trang dev dùng chung phần vẽ danh sách với game. Dòng Công cụ dev và Tài liệu không hiện cho người chơi.

## 0.44.0 - 2026-12-25 10:01 - Sân rộng hơn và rào trận pháp khi đánh boss

- [Tính năng] Sân đấu rộng 33 x 33, gấp hơn hai lần trước. Các cột giãn ra xa trận đồ nên giữa sân thoáng hơn hẳn.
- [Tính năng] Quanh sân có chính điện hai tầng mái, lầu chuông, đình nghỉ và hai dãy nhà. Quái chạy từ ngoài vào biết vòng qua nhà.
- [Tính năng] Khi boss sắp ra, phù văn hiện dần trên sàn. Boss chạm đất thì rào trận pháp khép lại, đẩy người chơi và đồ rơi vào trong; boss chết thì rào tan.
- [Sửa lỗi] Vật phẩm rơi từ quái chết ngoài tường được đưa vào mép sân, không còn nằm ở chỗ không nhặt được.

## 0.43.3 - 2026-12-25 02:25 - Hắc Bào chạy hai chân luân phiên

- [Giao diện] Dáng chạy của Hắc Bào đổi chân trước ở mỗi bước, thay vì lặp lại cùng một chân.

## 0.43.2 - 2026-12-25 02:20 - Hắc Bào chạy khớp tốc độ

- [Sửa lỗi] Nhịp chân của Hắc Bào chậm lại khoảng một phần ba, để bước chân khớp với quãng đường đi được và không còn trượt trên sàn. Tốc độ di chuyển không đổi.

## 0.43.1 - 2026-12-25 02:09 - Hắc Bào chạy và đánh mượt hơn

- [Giao diện] Dáng chạy của Hắc Bào có 8 frame thay vì 4, cờ không còn rời khỏi cán.
- [Giao diện] Đòn đánh của Hắc Bào có 5 dáng mới: lấy đà, giơ cao, đâm, theo đà và thu về. Dáng đâm hiện đúng lúc đòn trúng, thời gian ra đòn không đổi.

## 0.43.0 - 2026-12-25 02:02 - Skin Hắc Bào

- [Tính năng] Thêm skin Hắc Bào: tóc trắng, áo choàng đen đỏ, cầm cờ. Chọn được ngay ở màn hình bắt đầu, chỉ số giống hệt Phàm Nhân. Chiêu riêng tên là Hắc Kỳ Trấn Địa.
- [Giao diện] Màn hình bắt đầu hiện lại phần chọn nhân vật, vì đã có hai lựa chọn. Kỷ lục của mỗi skin tính riêng.

## 0.42.2 - 2026-12-25 01:54 - Vào trận là thấy sân mới ngay

- [Sửa lỗi] Vào trận không còn hiện sân cũ rồi khựng một nhịp để đổi sang sân mới. Sân được tải và dựng xong ngay lúc còn ở menu.
- [Giao diện] Bấm Bắt đầu khi sân chưa tải xong thì nút hiện "Đang tải..." và tự vào trận khi xong. Chờ quá 15 giây hoặc tải lỗi thì chơi với sân cũ.

## 0.42.1 - 2026-12-25 01:44 - Bóng cây không còn hiện thất thường

- [Sửa lỗi] Mọi cây trúc, đá, cột và tường trên sân luôn có bóng, không còn cây có cây không hay bóng hiện ra đột ngột khi nhân vật di chuyển.

## 0.42.0 - 2026-12-25 01:27 - Sân luyện kiếm ở hậu sơn

- [Tính năng] Sân đấu mới dựng bằng Blender: sàn đá cổ nứt phủ rêu, bia khắc kiếm, hai đèn đá sáng, cột nguyên và cột gãy, tường đá, quanh sân là rừng trúc và đá núi.
- [Tính năng] Kích thước sân, vị trí cột và va chạm giữ nguyên nên độ khó không đổi. Thiếu file thì game tự dùng sân cũ.
- [Công cụ dev] Script Blender dựng sân nằm ở `scripts/blender/`.

## 0.41.0 - 2026-12-25 00:46 - Yêu Vương tung Cửu U Diệt Thế hai lần

- [Tính năng] Cửu U Diệt Thế ra hai lần, ở 50% và 25% máu, mỗi lần 5 giây thay vì một lần 3 giây. Xong mỗi lượt boss vẫn kiệt sức 2 giây.
- [Tính năng] Trong mỗi lượt, Yêu Vương lao tối đa hai lần thay vì một.
- [Giao diện] Ở mốc 50% máu hiện tên chiêu Cửu U Diệt Thế thay cho chữ Yêu Vương Nổi Giận.
- [Tính năng] Đánh boss tụt tới 25% máu khi lượt đầu chưa xong hoặc lúc boss đang kiệt sức thì boss bỏ dở, gầm lên rồi tung trọn lượt hai.

## 0.40.0 - 2026-12-25 00:17 - Đánh trúng quái có nháy sáng và tia văng

- [Tính năng] Quái trúng đòn thì có tia và giọt văng ra sau lưng, theo hướng đòn đánh, mang màu của từng loại quái. Sét đánh từ trên xuống thì văng toả quanh.
- [Tính năng] Kỹ năng thường văng ít, đòn chém và chiêu văng nhiều, đòn kết liễu văng mạnh nhất. Số tia có giới hạn để không che sân.
- [Tính năng] Quái trúng đòn nháy sáng rồi tắt dần, bị đánh dồn dập vẫn thấy từng nhịp. Boss nháy rõ hơn trước.

## 0.39.0 - 2026-12-24 23:50 - Linh Thạch văng ra, lấp lánh và bay cong

- [Tính năng] Quái chết thì Linh Thạch văng ra từ thân quái theo vòng cung, chạm sàn rồi nảy thêm một nhịp.
- [Tính năng] Linh Thạch nằm trên sàn nhấp nhô nhẹ, thỉnh thoảng lóe ánh sao bốn cánh, mỗi viên một nhịp riêng.
- [Tính năng] Khi bị hút, Linh Thạch lượn cong sang trái hoặc phải rồi lao nhanh dần vào người, kéo theo một vệt sáng cùng màu.
- [Tính năng] Linh Thạch chạm người thì lóe một quầng sáng nhỏ quanh thân. Nhiều viên tới cùng lúc gộp vào một quầng.
- [Cân bằng] Linh Thạch bay hết tầm hút trong khoảng 0,5 giây thay vì 0,3 giây. Lượng XP và tầm hút không đổi.

## 0.38.0 - 2026-12-24 23:25 - Yêu Vương nổi giận nhanh hơn, tuyệt kỹ Cửu U Diệt Thế

- [Tính năng] Yêu Vương còn 25% máu thì tung Cửu U Diệt Thế: 3 giây liên tục ra đòn ngẫu nhiên chồng lên nhau, mỗi đòn 80% sát thương, giữ nguyên số đạn. Không choáng được trong lúc này, xong thì kiệt sức 2 giây.
- [Cân bằng] Lúc nổi giận, boss di chuyển, thi triển, bắn đạn và lao nhanh hơn 50% so với lúc đầu. Hồi chiêu nhanh hơn 20% so với bản trước.
- [Cân bằng] Vòng nổ của Huyết Trận lúc nổi giận cảnh báo 0,8 giây thay vì 1 giây, vẫn chạy bộ né được.

## 0.37.0 - 2026-12-24 23:05 - Hình vẽ mới cho Cửu U Yêu Vương

- [Tính năng] Cửu U Yêu Vương có hình vẽ mới, đổi dáng theo việc đang làm: đi, lấy đà, lao, vận chiêu, choáng. Nổi giận thì giáp nứt lửa và tóc ửng đỏ.
- [Tính năng] Không tải được ảnh thì boss tự về hình pixel cũ.
- [Công cụ dev] `npm run sprites:enemy` xoá nền xanh lá của bảng 4x4 và xuất ảnh cho quái hoặc boss bất kỳ.

## 0.36.1 - 2026-12-24 22:58 - Bảng chỉ số rõ hơn, bảng tạm dừng cùng khung

- [Giao diện] Tu vi trong bảng chỉ số ghi cấp hiện tại trên cấp tối đa và phần đang cộng, ví dụ `Cấp 2/5 · +24%`.
- [Giao diện] Sát thương và thời gian hồi của kỹ năng tô xanh khi tốt hơn gốc, đỏ khi tệ hơn.
- [Giao diện] Tiêu đề hộp thoại đứng yên khi cuộn, bảng chỉ số có gợi ý phím Tab / Esc, màn hình hẹp thì gom còn một cột.
- [Giao diện] Bảng tạm dừng đổi sang khung ngọc viền vàng và nút hình biển như các bảng khác.

## 0.36.0 - 2026-12-24 22:45 - Bảng chỉ số bằng phím TAB

- [Tính năng] Nhấn Tab trong trận để xem bảng chỉ số, nhấn Tab hoặc Esc để đóng và chơi tiếp. Game dừng trong lúc xem. Bảng tạm dừng cũng có nút Chỉ số.
- [Giao diện] Mỗi chỉ số ghi gốc, kết quả và từng phần cộng thêm đến từ tu vi hay Thẻ Nghịch Thiên nào.
- [Giao diện] Bảng liệt kê kỹ năng thường kèm sát thương và thời gian hồi thật, kỹ năng đặc biệt, tu vi, Thẻ Nghịch Thiên, nhịp Thiên Phạt hiện tại và của bậc sau.

## 0.35.0 - 2026-12-24 22:30 - Thẻ Nghịch Thiên và Thiên Phạt

- [Tính năng] Từ cấp 4, bảng lên cấp đôi khi có một Thẻ Nghịch Thiên: rất mạnh nhưng có giá. Có năm thẻ, mỗi thẻ lấy được một lần, và luôn còn thẻ thường để chọn.
- [Tính năng] Mỗi thẻ đã lấy cộng một bậc Thiên Phạt: thiên lôi đánh xuống chỗ bạn, bậc càng cao càng dày. Luôn có vòng đỏ báo trước, né hoặc đỡ được, và không ra cùng lúc với đòn phủ rộng của boss.
- [Giao diện] Thẻ Nghịch Thiên có khung đỏ, phần được màu xanh và phần mất màu đỏ. HUD hiện bậc Thiên Phạt, bảng tổng kết ghi số thẻ đã lấy.
- [Công cụ dev] Panel Debug có nút lấy Thẻ Nghịch Thiên. Máy chơi thử biết né thiên lôi và đo riêng hai cách chơi: không lấy và lấy hết thẻ.

## 0.34.1 - 2026-12-24 22:12 - Bảng mở rương gọn và rõ hơn

- [Giao diện] Rương đóng nắp, rung và phát sáng theo màu bậc suốt lúc quay, quay xong mới bật nắp kèm chùm sáng.
- [Giao diện] Lúc mở rương, HUD của trận ẩn đi và nền tối, mờ hơn. Hàng tỉ lệ chỉ hiện khi đang quay.
- [Giao diện] Nút Mở ngay và Nhận dùng biển son như nút chính của bảng Chiến thắng.
- [Giao diện] Vòng quay, rương và thẻ tự co theo chiều cao màn hình, vừa cả điện thoại cầm ngang.

## 0.34.0 - 2026-12-24 22:02 - Vòng quay mở rương

- [Tính năng] Rương bật nắp xong thì các kỹ năng và tu vi có thể trúng xếp thành vòng, quay nhanh rồi chậm dần và dừng ở phần thưởng. Rương nhiều phần thưởng quay thêm lượt ngắn cho từng món.
- [Tính năng] Âm thanh riêng khi mở rương: nắp bật, tiếng tách theo từng món chạy qua kim, tiếng chuông khi dừng, và tiếng lớn hơn khi trúng tối thượng.
- [Giao diện] Bấm Enter vẫn bỏ qua được cả vòng quay mà không đổi phần thưởng. Máy bật giảm chuyển động thì thấy kết quả ngay.

## 0.33.0 - 2026-12-24 21:34 - Tinh anh và rương thưởng

- [Tính năng] Màn 1 có ba tinh anh, ra khi màn trôi qua 25%, 50% và 75%: Huyết Lang Vương, Thạch Ma Vương và U Hồn Vương. Màn thử có một con ở 50%. Chúng to hơn, có viền vàng, thanh máu luôn hiện và thêm một đòn riêng.
- [Tính năng] Tinh anh chết luôn rơi một rương. Rương nằm trên sân cho tới khi được mở, và cho 1 đến 3 nâng cấp cho kỹ năng, tu vi đang có, ưu tiên lên tối thượng.
- [Giao diện] Bảng mở rương nhảy dần qua ba bậc Gỗ, Ngọc, Kim, ghi rõ tỉ lệ từng bậc. Bấm mở ngay không làm đổi phần thưởng.
- [Giao diện] Mũi tên vàng chỉ hướng tinh anh, mũi tên ngọc chỉ hướng rương khi chúng ở ngoài khung hình.
- [Cân bằng] Máu quái tăng nhanh hơn một chút về cuối màn, để bù phần mạnh thêm nhờ rương.
- [Công cụ dev] Panel Debug có nút gọi tinh anh.

## 0.32.3 - 2026-12-24 21:21 - Bảng tổng kết gọn và dễ đọc hơn

- [Giao diện] Bảng tổng kết nằm trong khung ngọc sẫm viền vàng như hộp thoại Cài đặt, nên nhân vật phía sau không còn lộ qua số liệu. Hai nút dùng hình biển như menu.
- [Giao diện] Mỗi dòng của bảng sát thương có thanh nền dài bằng tỉ lệ của nguồn đó. Nguồn gây nhiều sát thương nhất có màu vàng.
- [Sửa lỗi] Thanh máu boss, thanh tiến trình và các phần HUD khác ẩn đi khi bảng tổng kết hiện ra.

## 0.32.2 - 2026-12-24 21:16 - Mô tả đầu file cho toàn bộ code

- [Tài liệu] Mọi file code trong `src/`, `scripts/` và file cấu hình đều có vài dòng mô tả ở đầu: mục đích, nội dung chính và liên quan tới phần nào. Chỉ thêm và sửa comment, trò chơi không đổi.

## 0.32.1 - 2026-12-24 21:03 - Giai đoạn nổi giận dùng chung cho mọi boss

- [Công cụ dev] Mỗi boss hoặc quái có thể có nhiều giai đoạn nổi giận, khai báo ở `phases` trong `enemies.json`. Trường nào bỏ trống thì lấy từ bộ số chung, kể cả độ to, ánh đỏ và lửa bốc. Lối chơi của Yêu Vương không đổi.
- [Công cụ dev] Đòn phủ rộng có cờ `isExclusive` để không bao giờ chồng lên nhau, kể cả khi sân có hai boss. Con chờ lâu nhất được ra đòn trước.
- [Giao diện] Thanh máu boss hiện một vạch cho mỗi giai đoạn còn lại.

## 0.32.0 - 2026-12-24 20:56 - Yêu Vương nổi giận và Phản đạn

- [Tính năng] Cửu U Yêu Vương có giai đoạn 2. Còn 50% máu thì nó gầm lên 1,2 giây, đẩy lùi người chơi và thổi tan đạn đang bay, rồi chạy nhanh hơn và nghỉ giữa các đòn ngắn hơn. Máu dừng ở mốc 50% cho tới khi gầm xong, nên không đòn nào bỏ qua được giai đoạn này.
- [Tính năng] Đòn mới Cửu U Huyết Trận: năm vòng đỏ hiện lần lượt quanh người chơi rồi nổ, mỗi vòng báo trước 1 giây. Chạy bộ liên tục là né được. Đòn này không ra khi đạn của Yêu Vương còn đang bay.
- [Tính năng] Phản đạn: đỡ hoàn hảo một viên đạn thì nó bay ngược về Yêu Vương và gây sát thương, không ngắt đòn. Bảng tổng kết có dòng riêng.
- [Giao diện] Thanh máu boss có vạch ở mốc 50%, và đổi sang màu lửa khi nổi giận. Yêu Vương to hơn, ửng đỏ và bốc lửa.
- [Sửa lỗi] Bị một viên đạn hạ gục khi nhiều viên khác còn đang bay không còn gây lỗi trong khung hình đó.

## 0.31.0 - 2026-12-24 20:26 - Chém được mọi hướng

- [Tính năng] Đòn chém trúng theo đủ mọi hướng, không chỉ trái và phải. Chuột trái chém đúng về phía con trỏ, phím J chém theo hướng đang đi, đứng yên thì theo hướng mặt. Vệt kiếm khí xoay theo hướng chém. Sát thương, tầm và độ rộng của nhát chém không đổi.
- [Giao diện] Camera mặc định gần hơn (khoảng cách 30 xuống 26) và nhìn từ trên xuống nhiều hơn (góc 53,3 lên 56,3).

## 0.30.0 - 2026-12-24 20:19 - Ngắm bằng chuột, lướt tốn linh lực, thanh máu quái

- [Tính năng] Giáng Long Chưởng bấm bằng phím E bay về phía con trỏ chuột, có vệt mờ trên sàn chỉ hướng trong lúc vận chiêu. Hướng chốt lúc đẩy chưởng ra. Phím U và nút trên màn hình vẫn theo hướng đang đi.
- [Tính năng] Chém bằng chuột trái thì quay mặt về phía con trỏ. Phím J vẫn theo hướng đang đi.
- [Tính năng] Giữ Shift để lướt xa hơn, tối đa thêm 50%. Thời gian bất tử dài thêm theo.
- [Cân bằng] Lướt tốn 25 linh lực, lướt hết cỡ tốn 35, và linh lực ngừng hồi 0,6 giây kể từ lúc lướt. Thiếu linh lực thì không lướt được và ô lướt có viền đỏ. Lướt không làm vỡ trận hộ thân.
- [Giao diện] Quái thường và tinh anh hiện thanh máu nhỏ trên đầu trong 2 giây sau khi trúng đòn. Thanh của tinh anh to hơn và có viền vàng.

## 0.29.0 - 2026-12-24 19:57 - HUD và bảng lên cấp dễ đọc hơn

- [Tính năng] Bảng lên cấp có hàng kỹ năng và tu vi đang có. Dòng "Tối thượng cùng" sáng vàng khi bạn đã có món đi kèm, và ẩn đi khi kỹ năng đó đã lên tối thượng.
- [Giao diện] Thẻ lên cấp ghi từng chỉ số trong ô riêng. Thẻ tu vi ghi tổng cộng dồn ở cấp cũ và cấp mới. Nhãn "Mới" và "Cấp 1 → 2" có khung.
- [Giao diện] Bảng lên cấp và thanh máu boss đổi sang màu ngọc sẫm và vàng như menu. Tên boss có nền tối và cách thanh tiến trình xa hơn.
- [Giao diện] Máu hiện số nguyên. Thanh XP dày và sáng hơn. Ô chiêu chỉ ghi phím chính Q, E, R. Cầu máu có quầng đỏ khi còn từ 30% máu trở xuống.

## 0.28.0 - 2026-12-24 19:41 - Mở dần kỹ năng đặc biệt

- [Tính năng] Kỹ năng đặc biệt mở dần khi lên cấp trong ván, không tốn lượt chọn thẻ: chiêu riêng có sẵn, Giáng Long Chưởng mở ở cấp 3, Bát Hoang Lục Hợp mở ở cấp 5. Ván mới thì khoá lại từ đầu.
- [Giao diện] Ô chiêu còn khoá hiện màu xám và ghi cấp sẽ mở. Bảng chọn thẻ báo chiêu vừa mở.

## 0.27.3 - 2026-12-24 19:28 - Đổi "vũ khí tự động" thành kỹ năng

- [Giao diện] "Vũ khí tự động" nay gọi là kỹ năng thường, và dạng "Tiến hoá" gọi là Tối thượng, ở HUD, bảng chọn thẻ và trang dev. Từ "vũ khí" để dành cho trang bị sau này. Lối chơi không đổi.
- [Công cụ dev] Đổi tên theo trong code, dữ liệu và tài liệu: `skills.json`, `SkillSystem`, `SKILLS`. Chiêu riêng của nhân vật có mã `slam`. Bản lưu cũ không bị ảnh hưởng vì không ghi tên kỹ năng.

## 0.27.2 - 2026-12-24 14:41 - Số liệu tách ra file JSON

- [Công cụ dev] Số liệu của vũ khí, quái, boss và các đòn nằm trong file JSON riêng, để sau này trang admin đọc và ghi được. Chỉ số không đổi.
- [Công cụ dev] Số liệu thiếu, gõ sai tên, sai kiểu hoặc sai phiên bản thì build dừng và liệt kê từng chỗ sai. Dev server hiện lỗi ngay trên trang.
- [Công cụ dev] Trang dev đọc và mở được các file JSON này.

## 0.27.1 - 2026-12-24 14:30 - Dọn lại nền của engine

- [Sửa lỗi] Chơi lại thì mọi thứ của ván cũ được xoá hết. Trước đây đà bị đẩy lùi, thời gian bất tử và nhịp ra đòn của quái còn sót sang ván mới.
- [Sửa lỗi] Card đồ hoạ bị khởi động lại giữa ván thì game tự tạm dừng, thay vì chạy tiếp trong lúc không thấy hình.
- [Tính năng] Lúc tạm dừng, chọn thẻ và xem bảng tổng kết, sân không còn được vẽ lại liên tục, nên card đồ hoạ gần như được nghỉ.
- [Công cụ dev] Vũ khí, đòn của quái và vật phẩm chia theo kiểu hoạt động. Thêm một món thuộc kiểu có sẵn chỉ cần thêm dữ liệu, hình và chữ.
- [Công cụ dev] Chỉ số của người chơi gộp được từ nhiều nguồn, để sau này thêm trang bị và cảnh giới. Các sự kiện trong ván đi qua một kênh chung.
- [Công cụ dev] Lệnh npm run trace so từng khung hình của bốn trận mẫu với mốc đã lưu, để biết một lần sửa có làm lệch trận đấu không.

## 0.27.0 - 2026-12-24 06:45 - Thanh tiến trình của màn

- [Giao diện] Thanh tiến trình mới ở giữa mép trên: đợt, số yêu ma, đồng hồ, số đã diệt, và mốc boss giáng lâm ở cuối thanh.
- [Giao diện] Panel góc trái mặc định thu gọn thành một nút nhỏ có số version. Bấm vào thì mở tắt tiếng, ngôn ngữ và bảng phím.

## 0.26.0 - 2026-12-24 13:36 - HUD mới ở mép dưới và lên cấp chậm lại

- [Giao diện] HUD mới ở giữa mép dưới, theo bố cục của Grim Dawn: cầu máu bên trái, cầu linh lực bên phải, cấp độ và thanh XP ở giữa, bên dưới là ô chiêu có in phím và ba ô pháp bảo.
- [Giao diện] Hồi chiêu hiện bằng vòng quét tròn mượt, có số giây ở các chiêu và loé sáng khi hồi xong. Pháp bảo cũng có vòng quét.
- [Giao diện] Trên máy tính, cụm nút tròn, cần điều khiển, thanh máu và thanh XP cũ được ẩn. Màn hình cảm ứng giữ như trước.
- [Tính năng] Thêm phím Q, E, R cho ba chiêu. Phím cũ vẫn dùng được. Phím đổi thẻ lúc lên cấp chuyển từ R sang C.
- [Cân bằng] Mỗi cấp cần nhiều XP hơn khoảng 90%, nên lên cấp chậm lại ở mọi màn.
- [Cân bằng] Boss của màn 10 phút bớt 25% máu, vì người chơi tới trận boss với ít thẻ hơn.

## 0.25.1 - 2026-12-24 13:20 - Chiêu đặc biệt không bị ngắt

- [Tính năng] Giáng Long Chưởng và Bát Hoang Lục Hợp không còn bị ngắt. Trúng đòn lúc đang vận chiêu vẫn mất máu, nhưng không khựng và không bị đẩy lùi.
- [Cân bằng] Bát Hoang Lục Hợp hồi trong 10 giây thay vì 30 giây.

## 0.25.0 - 2026-12-24 13:05 - Bát Hoang Lục Hợp, Duy Ngã Độc Tôn

- [Tính năng] Chiêu mới Bát Hoang Lục Hợp (phím O), mọi nhân vật đều dùng được. Nhân vật dịch chuyển qua tám góc, mỗi góc để lại một cột sáng, rồi tám cột nối thành trận bát quái và nổ trên diện rộng. Không nhận sát thương từ lúc dịch chuyển tới khi nổ xong.
- [Tính năng] Tung chiêu thì hiện tên chiêu. Chiêu riêng của từng nhân vật giờ có tên: Kiếm Khí Trấn Sơn, Liệt Diễm Phù Trận, Phá Thạch Quyền và Bạch Liên Chấn Địa.
- [Giao diện] Thêm nút và vòng đếm hồi chiêu cho chiêu mới, và một dòng riêng trong bảng sát thương.

## 0.24.0 - 2026-12-24 12:36 - Nâng cấp menu và cài đặt

- [Sửa lỗi] Thanh Rung màn hình ở 100% giờ nằm đúng cuối thanh. Mức cao nhất là 100%, ai đang để cao hơn sẽ về 100%.
- [Giao diện] Hộp thoại có bốn góc mây và nút ✕. Cài đặt chia hai nhóm, và ba thanh âm lượng mờ đi khi tắt tiếng.
- [Giao diện] Menu có hạt linh khí trôi, vệt sáng lướt qua nút Bắt đầu, khung kỷ lục có hình cúp, nút tiếng có hình loa và nút đổi ngôn ngữ liền khối.
- [Giao diện] Lớp tối sau menu ôm theo bề rộng menu, để chữ dễ đọc mà cảnh bên phải vẫn sáng.

## 0.23.0 - 2026-12-24 12:19 - Nghịch Trần Giới

- [Tính năng] Game có tên mới là Nghịch Trần Giới. Bản lưu cũ vẫn dùng được.
- [Giao diện] Màn hình bắt đầu có ba hình nền thay nhau hiện dần, mỗi hình 9 giây.
- [Giao diện] Các nút menu là biển ngọc và biển sơn son viền vàng, hai đầu hình mây. Hộp thoại Ô lưu và Cài đặt đổi theo.
- [Giao diện] Ở menu, game không còn vẽ sân đấu phía sau hình nền, nên máy đỡ nóng hơn.

## 0.22.0 - 2026-12-24 11:28 - Menu mới hình lá bùa

- [Giao diện] Màn hình bắt đầu là một lá bùa giấy vàng treo từ mép trên. Tên game vẽ bằng nét kiếm, màn đang chọn được khoanh son.
- [Giao diện] Ô lưu, Cài đặt, tắt tiếng và ngôn ngữ gom về một thanh nhỏ ở góc. Hai hộp thoại Ô lưu và Cài đặt cũng theo kiểu giấy bùa.
- [Giao diện] Trên điện thoại cầm dọc, camera hạ thấp để thấy trọn nhân vật phía trên lá bùa. Cầm ngang thì menu vừa một màn hình, không phải cuộn.

## 0.21.1 - 2026-12-24 11:19 - Sửa lỗi sau khi review phần lưu và nhạc

- [Sửa lỗi] Chuyển bản nhạc ngay lúc nhạc đang to dần không còn tiếng bụp.
- [Save] Mở game ở hai tab không còn làm mất cài đặt của nhau, và kỷ lục không bị ghi sang ô mà tab kia vừa chọn.
- [Sửa lỗi] Ván dùng nút thử trạng thái trong Debug không còn được tính kỷ lục, vì nút đó bỏ qua hồi chiêu.

## 0.21.0 - 2026-12-24 11:04 - Nhạc nền

- [Tính năng] Có nhạc nền ở menu, trong màn và lúc đánh boss. Nhạc chuyển bản bằng cách mờ dần, nhỏ lại khi tạm dừng hoặc lên cấp, và dừng khi tab bị ẩn.
- [Giao diện] Thêm thanh âm lượng nhạc trong cài đặt.
- [Công cụ dev] Lệnh `npm run music` tạo lại nhạc từ bản nhạc trong `scripts/music/`.

## 0.20.0 - 2026-12-24 10:49 - Ô lưu, cài đặt, kỷ lục và bảng sát thương

- [Save] Có 3 ô lưu, tự lưu. Tải lại trang vẫn giữ cài đặt, màn đã chọn và kỷ lục. Bản lưu hỏng không làm game lỗi, và được giữ một bản sao.
- [Tính năng] Kỷ lục theo từng màn và nhân vật: thắng nhanh nhất, sống lâu nhất, diệt nhiều nhất, số lần thắng. Ván dùng công cụ Debug không được tính.
- [Tính năng] Bảng tổng kết cho biết từng vũ khí và chiêu gây bao nhiêu sát thương, tỉ lệ và mỗi giây.
- [Giao diện] Màn hình cài đặt mở từ menu và lúc tạm dừng: âm lượng tổng, hiệu ứng, rung màn hình, tắt tiếng, ngôn ngữ. Thanh rung chuyển từ Debug sang đây.
- [Công cụ dev] Lệnh `npm run playtest` tự chơi thử các tình huống chính.

## 0.19.0 - 2026-12-24 10:24 - Trang dev xem được trên host

- [Công cụ dev] Mở được `#/dev` trên bản đưa lên host, không chỉ khi chạy trên máy. Trang dev được tải riêng nên người chơi không phải tải theo.
- [Công cụ dev] Nút "Mở trong editor" chỉ hiện khi chạy trên máy.

## 0.18.1 - 2026-12-24 00:54 - Sửa các lỗi nhỏ của trang dev

- [Công cụ dev] Bấm Back ở trang dev thì về đúng chỗ đang đọc, và bấm lại link của dòng đang mở thì cuộn tới dòng đó.
- [Công cụ dev] Địa chỉ gõ hỏng không còn làm trang dev báo lỗi.
- [Công cụ dev] Trang Nhật ký hiện lại phần mở đầu của file.
- [Công cụ dev] Ô tìm kiếm chỉ tìm từ 2 ký tự nên không còn khựng ở ký tự đầu.
- [Công cụ dev] Trên điện thoại có nút nhảy tới danh sách file.

## 0.18.0 - 2026-12-24 00:46 - Nhật ký có thẻ phân loại, tô màu trang dev

- [Công cụ dev] Trang Nhật ký hiện mỗi phiên bản thành một thẻ, có ngày giờ, tiêu đề và thẻ phân loại cho từng thay đổi. Lọc được theo loại.
- [Công cụ dev] Tiêu đề có màu nổi bật, tên trường và giá trị có màu khác nhau.
- [Công cụ dev] `npm run check:docs` báo lỗi khi một mục nhật ký thiếu giờ, tiêu đề hoặc thẻ.

## 0.17.1 - 2026-12-24 00:39 - Trang dev dễ nhìn hơn

- [Công cụ dev] Trang dev dễ nhìn hơn: mỗi thông số là một thẻ, giá trị nằm trong ô lớn bấm được, nhóm thông số chuyển sang cột bên trái và chỉ hiện từng nhóm.
- [Công cụ dev] Trang dev dùng tên tiếng Việt cho nhân vật, quái, vũ khí và thư mục, thay cho id trong code.
- [Công cụ dev] Trang dev tô màu mã nguồn.

## 0.17.0 - 2026-12-24 00:32 - Tìm kiếm toàn dự án, trang Kế hoạch và Nhật ký

- [Công cụ dev] Trang dev: ô tìm kiếm luôn ở đầu trang (phím `/`), tìm cả thông số, hằng số, hàm, file, kế hoạch và nhật ký. Gõ nhiều từ không cần đúng thứ tự.
- [Công cụ dev] Trang dev: bảng thông số lọc được theo nhóm và gọn hơn, giá trị của các nhân vật hoặc loại quái nằm cạnh nhau.
- [Công cụ dev] Trang dev: thêm trang Kế hoạch (kèm số mục đã xong của từng phase) và Nhật ký.
- [Công cụ dev] Trang dev: cây file gập được, nhảy thẳng tới từng mục trong một bảng dữ liệu, nút chép đường dẫn kèm số dòng.

## 0.16.2 - 2026-12-24 00:26 - Chỉ còn nhân vật Phàm Nhân

- [Giao diện] Chỉ còn nhân vật Phàm Nhân, và menu bỏ phần chọn nhân vật. Kiếm Tu, Pháp Tu và Bạch Bào tạm ẩn, sau này mở theo tiến trình chơi. Vẫn đổi được trong Debug để thử nghiệm.
- [Công cụ dev] Máy chơi thử đo bằng Phàm Nhân.

## 0.16.1 - 2026-12-23 23:57 - Sửa lỗi boss và bỏ phím H

- [Sửa lỗi] Sửa lỗi đứng ép sát tường thì Ma Trảo Xung Kích của boss và cú vồ của Yêu Lang mất tác dụng.
- [Sửa lỗi] Sửa lỗi sân đã kín quái mà boss xuất hiện thì hơn 20 con biến mất, thay vì một con.
- [Công cụ dev] Bỏ phím H (thử trúng đòn). Nút tương ứng vẫn còn trong Debug.

## 0.16.0 - 2026-12-23 23:57 - Boss Cửu U Yêu Vương, thắng và thua

- [Tính năng] Boss Cửu U Yêu Vương giáng lâm khi hết giờ của màn, có chữ cảnh báo trước 3 giây và thanh máu riêng. Hai đòn luân phiên, đều có cảnh báo đỏ trên sàn 1 giây: Ma Trảo Xung Kích (lao thẳng) và Huyết Ma Đạn (hai loạt đạn toả tròn). Né, lướt xuyên qua hoặc đỡ được.
- [Tính năng] Diệt boss thì thắng, hết máu thì thua. Bảng tổng kết hiện thời gian, số quái đã diệt và cấp.
- [Giao diện] Màn hình bắt đầu để chọn nhân vật và màn: Màn thử 1 phút 30 giây (chọn sẵn) hoặc Màn 1 dài 10 phút. Bảng tạm dừng có thêm Chơi lại và Về màn hình chính.
- [Công cụ dev] HUD có đồng hồ của màn. Các công cụ thử nghiệm gom vào nút Debug, có thêm nút gọi boss ngay và chế độ bất tử.
- [Cân bằng] Hết máu không còn tự đầy lại, trừ khi bật bất tử.

## 0.15.0 - 2026-12-23 23:00 - Chiêu Giáng Long Chưởng

- [Tính năng] Chiêu mới Giáng Long Chưởng (phím U hoặc nút đầu rồng), dùng được với mọi nhân vật: đẩy chưởng ra một con rồng bay uốn lượn, xuyên qua quái rồi nổ diện rộng ở cuối đường.
- [Tính năng] Rồng bay theo hướng đang đi, đứng yên thì theo hướng mặt. Hồi chiêu 12 giây, riêng với chiêu cũ.
- [Công cụ dev] Máy chơi thử biết dùng chiêu này.

## 0.14.0 - 2026-12-23 23:00 - Thử hiệu ứng pixel art

- [Giao diện] Thử nghiệm ba hiệu ứng pixel art từ thư viện pixelfx (MIT): Sét giáng cho Thiên Lôi Phù, Dậm đất cho Thạch Ma, Hắc bạo để xem trước cho đòn boss.
- [Công cụ dev] Panel Kiểm tra animation có ô bật tắt để so với hiệu ứng cũ, và nút phát thử từng hiệu ứng.

## 0.13.0 - 2026-12-23 22:26 - Tiến hoá vũ khí và độ khó theo màn

- [Tính năng] Hai vũ khí tự động mới: Thiên Lôi Phù (sét giáng ngẫu nhiên) và Phong Hoả Luân (bánh xe bay ra rồi quay về). Mỗi ván vẫn chỉ mang được 3 vũ khí.
- [Tính năng] Tiến hoá: vũ khí cấp 5 cùng tu vi phù hợp sẽ ra thẻ đổi sang dạng mới, ví dụ Ngự Kiếm Thuật và Kiếm Ý thành Vạn Kiếm Quy Tông. Mỗi thẻ ghi sẵn nó tiến hoá cùng gì.
- [Tính năng] Khi lên cấp có 3 lượt đổi thẻ (R) và 3 lượt bỏ qua để hồi 20% máu (X) mỗi ván.
- [Giao diện] Số sát thương của vũ khí tự động nhỏ và mờ hơn.
- [Cân bằng] Mỗi màn khai báo thời lượng và cấp tối đa trong `STAGES`. Độ khó đi theo thời gian của màn, XP cần cho từng cấp tự tính. Màn 1 là 10 phút, cấp tối đa 25.
- [Công cụ dev] Máy chơi thử tự đọc màn đang chơi, và biết tạt qua nhặt Linh Thạch.

## 0.12.0 - 2026-12-23 22:08 - Camera nhìn xa hơn

- [Giao diện] Camera mặc định lùi ra xa và nâng điểm nhìn lên mức tối đa, để thấy gần như cả sân.
- [Giao diện] Panel Camera có công tắc bật tắt sương mù. Nút "Về mặc định" bật lại sương.
- [Giao diện] Bóng đổ phủ rộng hơn cho khớp với tầm nhìn mới.

## 0.11.0 - 2026-12-23 22:08 - Tạm dừng và vật phẩm rơi

- [Tính năng] Tạm dừng bằng phím Esc hoặc nút ở mép trên. Game tự dừng khi bạn chuyển sang cửa sổ hoặc tab khác.
- [Tính năng] Quái thỉnh thoảng rơi Đan Dược hồi 25% máu và Tụ Linh Phù hút hết Linh Thạch trên sân. Đi tới gần để nhặt; đang đầy máu thì Đan Dược nằm lại.
- [Tính năng] Giữ phím J, chuột trái hoặc nút đánh để chém liên tục.

## 0.10.0 - 2026-12-23 22:08 - Độ khó tự tính theo đợt

- [Cân bằng] Yêu Ma mạnh dần theo đợt: máu và sát thương tăng, mỗi đợt đông hơn và ra dồn dập hơn. Trước đây máu giữ nguyên nên về sau game quá dễ.
- [Cân bằng] Thành phần mỗi đợt, XP và độ khó được tính tự động từ chỉ số của quái, nên quái, boss và màn thêm sau này theo cùng một luật.
- [Cân bằng] Lên cấp thưa hơn ở những phút đầu.
- [Sửa lỗi] Đổi nhân vật thì đợt quái cũng bắt đầu lại từ đợt 1.
- [Cân bằng] Pháp Tu có 100 máu thay vì 80 và chém 12 thay vì 10.

## 0.9.0 - 2026-12-23 22:08 - Vũ khí tự động và lên cấp

- [Tính năng] Ba vũ khí tự động: Ngự Kiếm Thuật bắn phi kiếm vào yêu ma gần nhất, Hộ Thân Kiếm Trận xoay quanh thân, Thanh Liên Trận nở sen theo nhịp. Chém tay, đỡ, lướt và chiêu vẫn dùng như cũ.
- [Tính năng] Pháp Tu khởi đầu với Thanh Liên Trận, các nhân vật khác với Ngự Kiếm Thuật. Đổi nhân vật thì tu luyện lại từ cấp 1.
- [Tính năng] Quái chết rơi Linh Thạch màu lam, ngọc hoặc kim tuỳ lượng XP, lại gần thì tự hút về.
- [Tính năng] Lên cấp thì game dừng để chọn 1 trong 3 công pháp bằng chuột, chạm hoặc phím 1, 2, 3: vũ khí mới, nâng vũ khí, hoặc tu vi bị động.
- [Giao diện] HUD có cấp độ, thanh XP và ô vũ khí. Panel Kiểm tra animation có nút lên một cấp để thử.

## 0.8.0 - 2026-12-23 20:52 - Lướt né và đòn riêng của quái

- [Tính năng] Lướt né (Khinh Công) bằng Shift, phím I hoặc nút trên màn hình: lướt xuyên qua bầy quái và bất tử trong thoáng chốc.
- [Tính năng] Yêu Lang lấy đà rồi lao thẳng tới, Thạch Ma nhảy lên dậm đất. Cả hai đều có cảnh báo đỏ trên sàn và ngắt được chiêu đang niệm.
- [Tính năng] Chém trúng Yêu Lang đang lấy đà thì ngắt được đòn lao. Thạch Ma chỉ bị ngắt khi đòn của bầy bị đỡ trúng.
- [Giao diện] Hiện chữ báo đợt mới giữa màn hình, mũi tên chỉ hướng quái ngoài khung hình và viền đỏ khi máu từ 30% trở xuống.

## 0.7.0 - 2026-12-23 20:52 - Hồi chiêu, linh lực và đỡ hoàn hảo

- [Cân bằng] Chiêu có hồi chiêu 4 đến 5 giây tuỳ nhân vật, hiện vòng đếm trên nút. Chiêu bị ngắt khi đang niệm thì không phải hồi.
- [Tính năng] Đỡ đòn tốn linh lực. Cạn linh lực thì trận hộ thân vỡ, phải chờ hồi mới đỡ tiếp được. HUD có thanh linh lực.
- [Tính năng] Đỡ hoàn hảo: dựng trận đúng lúc đòn tới thì không mất máu, không tốn linh lực, hất văng và làm choáng quái mạnh hơn.
- [Giao diện] Nhân vật có vòng sáng dưới chân, và hiện bóng xuyên qua quái khi bị che.

## 0.6.1 - 2026-12-23 20:52 - Sửa lỗi ngắt chiêu

- [Sửa lỗi] Sửa lỗi quái chạm vào người vẫn ngắt được chiêu trong khoảnh khắc ngay trước lúc chiêu nổ.

## 0.6.0 - 2026-12-23 20:52 - Bầy Yêu Ma và đợt quái

- [Tính năng] Thêm bầy Yêu Ma: Âm Hồn, Yêu Lang và Thạch Ma, tràn vào sân theo từng đợt từ ngoài tầm nhìn. Tối đa 220 con cùng lúc.
- [Tính năng] Đòn chém, chiêu và đỡ đòn tác động lên cả bầy. Đỡ trúng thì hất văng và làm choáng quái đứng quanh.
- [Tính năng] Quái chạm vào người gây sát thương, nhưng không ngắt được chiêu đang niệm.
- [Công cụ dev] Hình nộm được cất đi, bật lại trong panel Kiểm tra animation. Thêm công tắc bầy quái và nút thả thêm 150 con để thử tải.
- [Giao diện] HUD hiện đợt quái, số quái và số đã diệt.
- [Giao diện] Thêm nền đất ngoài sân.
- [Sửa lỗi] Sửa lỗi bấm vào ô bật tắt rồi nhấn Space thì ô đó đổi lại thay vì tung chiêu.

## 0.5.1 - 2026-12-23 00:43 - Dọn ảnh gốc khỏi bản build

- [Công cụ dev] Chuyển ảnh gốc từ `public/assets/raw_sprites` ra `raw_sprites`, để không bị chép vào bản build.

## 0.5.0 - 2026-12-23 00:41 - Panel Camera

- [Công cụ dev] Thêm panel Camera: chỉnh khoảng cách, góc nhìn xuống, góc mở ống kính, độ cao điểm nhìn, tốc độ bám theo và độ rung khi đang chạy.
- [Giao diện] Sương mù dời theo khoảng cách camera.
- [Công cụ dev] Số camera mặc định chuyển từ `SandboxEngine.ts` sang `src/data/cameraConfig.ts`.

## 0.4.0 - 2026-12-23 00:41 - Nhân vật Bạch Bào

- [Tính năng] Thêm nhân vật Bạch Bào, dùng ảnh `vuong_lam_bach_bao`.
- [Giao diện] Phàm Nhân dùng lại ảnh áo nâu `vuong_lam_pham_nhan`.
- [Công cụ dev] Xoá thư mục sprite sheet cũ `characters/pham_nhan`.

## 0.3.0 - 2026-12-23 00:41 - Công cụ sprite sheet và số version

- [Công cụ dev] `build_spritesheet.py` lưu mỗi ảnh vào thư mục riêng theo tên ảnh gốc, không đè lên ảnh trước. Thêm `--preview` và `--clear`.
- [Giao diện] Hiện số version trên HUD.
- [Công cụ dev] Thêm skill `add-sprite-character`.

## 0.2.1 - 2026-12-23 00:41 - Đổi hướng mặt tức thì

- [Giao diện] Nhân vật đổi hướng mặt tức thì bằng UV kèm cú nhún ngắn, không còn bị ép mỏng.
- [Giao diện] Thêm vùng chết khi đổi hướng mặt.

## 0.2.0 - 2026-12-23 00:41 - Nhân vật sprite sheet

- [Tính năng] Hỗ trợ nhân vật dùng sprite sheet 4x4 bên cạnh búp bê giấy.
- [Tính năng] Thêm nhân vật Phàm Nhân.

## 0.1.0 - 2026-12-22 22:39 - Sandbox đầu tiên

- [Tính năng] Sandbox nhân vật và chiến đấu 2.5D: Kiếm Tu, Pháp Tu, hình nộm, giao diện Tiên Hiệp.
