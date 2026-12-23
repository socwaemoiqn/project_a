# Phase 11: Nhiệm vụ, shop, rèn, luyện đan và Đổ thạch

**Mục tiêu:** NPC có việc để giao, có đồ để bán, và người chơi có chỗ tiêu tiền.

**Cần có trước:** Phase 9 (trang bị), Phase 10 (NPC và hội thoại). **Cỡ:** lớn.

## Checklist theo thứ tự

### 1. Nhiệm vụ
- [ ] Dữ liệu nhiệm vụ: người giao, điều kiện nhận, mục tiêu, phần thưởng, nhiệm vụ kế tiếp.
- [ ] Bốn loại mục tiêu: diệt đủ số quái, thắng một map, hạ một boss, nói chuyện với NPC.
- [ ] Trạng thái: chưa nhận, đang làm, xong chờ trả, đã trả. Lưu vào bản lưu.
- [ ] Sổ nhiệm vụ, và một dòng theo dõi nhỏ trên HUD khi đang đánh.
- [ ] Tách nhiệm vụ chính của cốt truyện và nhiệm vụ phụ.

### 2. Shop và giao dịch
- [ ] Thương nhân bán trang bị và vật phẩm, hàng đổi sau mỗi ván.
- [ ] Mua, bán, mua lại món vừa bán nhầm.
- [ ] Giá tính từ phẩm chất và chỉ số. Giá bán luôn thấp hơn giá mua, để không kiếm lời bằng cách mua đi bán lại.

### 3. Thợ rèn
- [ ] Cường hoá trang bị bằng tiền và nguyên liệu. Hiện rõ chỉ số trước và sau.
- [ ] Phân giải trang bị thừa thành nguyên liệu.
- [ ] Bốc lại một dòng thuộc tính.

### 4. Luyện đan và rèn pháp bảo
- [ ] Công thức khai báo trong dữ liệu, dùng nguyên liệu rơi riêng ở từng map để có lý do đánh lại map cũ.
- [ ] Luyện đan: chọn trước một viên đan mang vào ván. Lý Mộ Uyển nhận việc này từ Chương 4.
- [ ] Rèn pháp bảo từ nguyên liệu của boss.
- [ ] Màn hình công thức ghi rõ còn thiếu gì và lấy ở map nào.

### 5. Đưa việc tu luyện vào thôn
- [ ] Dời màn hình tu luyện của Phase 9 vào NPC phù hợp. Gợi ý Tư Đồ Nam, vì ông dạy công pháp.

### 6. Đổ thạch
- [ ] Mua khối đá thô bằng tiền. Có vài loại đá, giá và bảng thưởng khác nhau, khai báo trong dữ liệu.
- [ ] Cắt từng lớp, tối đa 4 lớp. Mỗi lớp lộ dấu hiệu: ánh sáng, vết nứt hoặc linh khí.
- [ ] Sau mỗi lớp, người chơi chọn dừng để lấy đồ, hoặc cắt tiếp để được đồ quý hơn nhưng đá có thể vỡ. Đá vỡ vẫn cho một ít nguyên liệu.
- [ ] Dấu hiệu phải nói thật về tỉ lệ, để người chơi giỏi dần lên. Màn hình ghi rõ tỉ lệ vỡ của lần cắt kế tiếp, lấy từ cùng dữ liệu với tỉ lệ thật.
- [ ] Bảo hiểm: quá số khối nhất định mà chưa được đồ hiếm thì khối kế tiếp chắc chắn có. Hiện số khối còn lại.
- [ ] Kết quả của khối đá chốt lúc mua và ghi vào bản lưu, nên tải lại trang không đổi được.
- [ ] Phần thưởng ưu tiên thứ mở ra cách chơi mới. Không chơi Đổ thạch vẫn qua được cốt truyện.
- [ ] Hiệu ứng cắt bỏ qua được.

### 7. Cân bằng tiền
- [ ] Ghi bảng thu và chi: mỗi ván kiếm được bao nhiêu, mỗi thứ tốn bao nhiêu ván.
- [ ] Kiểm tra không có cách kiếm tiền vô hạn.
- [ ] Chạy thử Đổ thạch hàng chục nghìn lần bằng script, so tỉ lệ thật với tỉ lệ hiển thị và kiểm tra bán đồ ra không lời.

## Tiêu chí xong

- Nhận, làm và trả một nhiệm vụ, tải lại trang ở từng bước vẫn đúng trạng thái.
- Không thể nhận thưởng hai lần, và tiền không bao giờ âm.
- Làm được một chuỗi 3 nhiệm vụ nối tiếp chỉ bằng cách thêm dữ liệu.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Cường hoá có thất bại không | Không. Người chơi đã phải tốn công kiếm nguyên liệu |
| Ai bán đá trong Đổ thạch | Thương nhân, để không phải thêm NPC cho Chương 1 |
| Có trao đổi giữa người chơi không | Không, game chơi một mình |

## Backlog của phase

- Nhiệm vụ lặp lại mỗi ngày.

## Ghi chú

- Mục tiêu nhiệm vụ nên nghe sự kiện đã có như `onKill` và kết quả ván, không thêm kiểm tra vào từng hệ thống chiến đấu.
