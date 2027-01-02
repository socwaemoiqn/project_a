# Phase 8D: Tương tác môi trường

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** xong bốn đợt. Dân làng trong thôn để khi người dùng cần; độ khó đo cùng đợt cân bằng chung.

Cảnh vật phản ứng với người chơi, quái và chiêu. Yêu cầu chính của người dùng (2026-12-26): làm theo kiểu mở rộng và dùng lại được.

## Cách làm

- Mọi lực (bước chân, lướt, chém, nổ, đạn xuyên) đi qua một cửa: `EnvironmentSystem.impulse`.
- Vật khai báo bằng dữ liệu ở `PROPS`: bền bao nhiêu, và danh sách phản ứng khi bị chạm (`onTouch`), khi vỡ (`onBreak`). Phản ứng ghép lại được, nên thùng dầu sau này là "văng mảnh" cộng "nổ".
- Sân nào có vật thì liệt kê ở `props` trong `ARENAS`.
- Cỏ đọc một bản đồ lực chung (`InfluenceField`), nên số quái đông tới đâu cũng không làm shader nặng thêm.

## Đợt 1: cỏ rạp và đồ vỡ được (0.69.0)

- [x] Khung chung: dữ liệu, hệ thống nhận lực, các phản ứng.
- [x] Bụi cỏ cao ở Rừng gần thôn, rạp rồi bật dậy.
- [x] Chum và sọt vỡ được, rơi viên XP (nay tên là Linh Khí) có trần mỗi ván.

## Đợt 2: dấu vết và không khí (0.70.0)

- [x] Vết cháy, vết nứt của chiêu mờ dần, nằm dưới vùng cảnh báo.
- [x] Lá và cỏ vụn bay khi chém, đom đóm tản ra khi lại gần.

## Đợt 3: các sân khác (0.71.0)

- [x] Vật và cỏ cho Hậu sơn.
- [x] Thôn: gà, chó chạy né, khói bếp, cha quay lại nhìn từ xa.
- [ ] (Người dùng bảo chưa cần, 2026-12-26) Thôn: dân làng đứng quanh và quay lại nhìn, cần ảnh vẽ dáng của họ. Chum trong thôn đang đúc liền vào hình sân, muốn vỡ được phải tách ra. Ao đang bị chặn nên chưa có gợn nước khi lội.

## Đợt 4: loại đổi lối chơi (0.72.0)

- [x] Thùng dầu nổ, có ngòi cháy và nổ lây.
- [x] Vũng nước có sẵn và vại nước vỡ ra thành vũng, dẫn điện khi trúng Thiên Lôi.
- [x] Linh tuyền hồi máu, cạn rồi đầy lại.
- [x] Cây khô đổ theo hướng chém, đè quái, chặn đường tạm thời.
- [x] Mảnh vỡ và lá ít hơn, nhỏ hơn, có hình chi tiết (góp ý của người dùng).
- [ ] Cân bằng lại độ khó. Người dùng để sau (2026-12-26).

Sát thương môi trường tính theo phần máu tối đa của quái, nên có ích từ đầu tới cuối ván; boss và tinh anh chịu phần rất nhỏ. Người chơi không bị vật trên sân làm mất máu.
