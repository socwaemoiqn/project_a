---
name: ui-style
description: Phong cách giao diện chung của cả game (ngọc sẫm, vàng thếp, son sơn mài, nút hình biển hai đầu mây) và cách dùng lại nó cho mọi màn hình. Dùng mỗi khi thêm hoặc sửa bất kỳ phần UI nào - menu, HUD, hộp thoại, bảng, thẻ, nút, thanh máu, túi đồ, shop, hội thoại - để giao diện đồng nhất.
---

# Phong cách giao diện chung

Mẫu chuẩn là màn hình bắt đầu và hộp thoại Ô lưu, Cài đặt (`MenuScreens.tsx`, `Dialog.tsx`). Màn hình mới phải trông như cùng một bộ với chúng. Ngoại lệ: trang dev `#/dev` và panel Debug là công cụ, không cần theo.

## Bộ màu và chất liệu

| Vai trò | Giá trị | Ở đâu |
| --- | --- | --- |
| Chữ chính, chữ phụ | `--text` `#f6efda`, `--muted` `#cfc6a6` | khối `.start-screen, .battle-bar, .stage-bar, .skill-title, .boss-bar, .levelup, .jade-panel` |
| Tên boss, lời cảnh báo boss | `--boss-title` vàng cổ, `--boss-title-shadow` viền sẫm và quầng đỏ máu | khai báo ở `:root` |
| Nhấn, đang chọn, tiêu đề | `--accent` `#f0c763` | như trên |
| Đường kẻ | `--line` `#6d6237` | như trên |
| Viền vàng, viền mờ, nền pill | `--gilt`, `--gilt-soft`, `--pill` | như trên |
| Hạt linh khí, điểm ngọc sáng | `--jade` | như trên |
| Nền bảng | ngọc sẫm `#1a3f3e` xuống `#0f2829`, viền `--gilt` hai lớp, bốn góc mây | class `.jade-panel` kèm component `JadeCorners` (`TitleAssets.tsx`). Đang dùng ở `.dialog`, `.summary`, `.pause-card`, `.dialogue` (khung thoại) |
| Nút thường, đang chọn, chính | `jade.svg`, `jade-lit.svg`, `lacquer.svg` | `src/styles/plaques/` |

## Quy tắc

- [ ] Con trỏ chuột là phi kiếm của game (`src/styles/cursors.css`). Chỗ bấm được viết `cursor: var(--cursor-pointer)`, chỗ khoá `var(--cursor-default)`; không viết `cursor: pointer` hay `default` thẳng.
- [ ] Đồ và cảnh giới có phẩm thì dùng bốn màu ở `src/data/grades.ts`, gắn bằng `gradeProps` (`src/components/gradeProps.ts`): Phàm không toả sáng, ba phẩm trên toả mạnh dần, phẩm Thiên có thêm vệt sáng lướt qua hình khoảng 4 giây một lần (ngoại lệ được lặp, tắt khi `prefers-reduced-motion`). Viền, hình và tên cùng một màu. Đồ không thuộc phẩm nào để trung tính, không tô vàng.
- [ ] Ô đang chọn trong lưới đồ đánh dấu bằng bốn góc móc trắng và to lên nhẹ, giữ viền màu phẩm. Không dùng viền vàng, vì vàng là phẩm Thiên. Ngoại lệ người dùng xin ngày 2027-01-01: lưới đồ của Túi đồ và lưới viên ở trang Ghép tinh dùng viền vàng toả sáng.
- [ ] Dùng lại biến màu, biển nút và khung bảng ở trên. Cần dùng ở màn hình khác thì mở rộng selector hoặc đưa biến lên `:root`, không chép giá trị sang chỗ mới.
- [ ] Mỗi màn hình chỉ có một nút chính màu son. Nút xoá trong hộp thoại dùng nền son phẳng (`.danger`).
- [ ] Nút lớn là biển hai đầu mây. Nút nhỏ trong hàng thì phẳng, viền `--line`. Nhãn trạng thái và nút phụ ở chân menu là pill (`--pill`, `--gilt-soft`). Lựa chọn hai phía dùng cụm liền khối như `.lang`.
- [ ] Tinh anh dùng nhãn và viền vàng, boss dùng nền đỏ viền vàng. Trên hình nhỏ thì dấu hạng là sao vàng (`ChampionIcon`) và mặt nạ hai sừng nền đỏ (`BossIcon`), đặt ở góc dưới phải vì góc trên trái là dấu hệ. Lời chú khi trỏ vào hoặc focus dùng lại `.hint`.
- [ ] Hộp thoại mới dùng `Dialog`, đã có sẵn góc mây, nút ✕, Esc và bấm ra ngoài; bảng mở bằng phím tắt thì truyền `closeKey` để bấm lại phím đó là đóng. Các nhóm bên trong cách nhau bằng đường kẻ của `.setting-group`.
- [ ] Chia nội dung trong một bảng thành nhiều trang thì dùng `Tabs` (vạch vàng trượt dưới tab đang mở), không làm kiểu tab thứ hai. Bảng có nhiều món để chọn (túi đồ, shop) theo bố cục của `LoadoutDialog`: lưới thẻ chỉ có hình và tên, mô tả nằm ở một khung chi tiết bên cạnh.
- [ ] Hiệu ứng chỉ dùng `transform` và `opacity`, chạy một lần rồi dừng, và tắt khi `prefers-reduced-motion`. Ngoại lệ là vài chuyển động nền chậm ở menu và bảng Chọn Ải (sương, hạt linh khí, huy hiệu "Tiếp theo" ở ải nên đánh tiếp, vệt sáng trên nút chính) và vòng sáng ở tầng hiện tại của bảng Nhân vật: không dùng trong trận.
- [ ] Bảng chọn thẻ (lên cấp `LevelUpModal`, Cơ Duyên `BoonModal`) dùng chung các class `.draft-*` và `DraftParts.tsx`: khung ngọc giữa màn, huy hiệu trận đồ, ba chất liệu thẻ (bạc ngọc: tu vi và Phàm; lam: kỹ năng và Linh; vàng kim có vệt sáng: tối thượng và Tiên; đỏ: Nghịch Thiên). Trận đồ xoay và vệt sáng là ngoại lệ được chuyển động liên tục. Bảng mở rương vẫn không có khung.
- [ ] Hình vẽ nhỏ dùng chung nằm ở `TitleAssets.tsx`. Dự án không dùng Tailwind.
- [ ] Focus bàn phím phải thấy rõ. Nút hình biển dùng quầng sáng ôm theo dáng, không dùng viền chữ nhật.
- [ ] Màu mang nghĩa trong trận (máu, cảnh báo đòn, loại thẻ) được giữ để dễ đọc, nhưng khung và chữ quanh nó theo bộ màu chung.
- [ ] Kiểu chữ theo skill `ui-fonts`. Không thêm bảng màu, kiểu bo góc hay kiểu nút thứ hai.
- [ ] HUD mép dưới (`BattleBar.tsx`) theo bố cục Grim Dawn: hai cầu viền vàng, ô vuông viền `--gilt`, hồi chiêu quét tròn bằng `--sweep`. Ô mới dùng lại `.battle-slot`.
- [ ] Muốn đổi phong cách thì đổi ở nơi dùng chung cho cả game và cập nhật skill này, không đổi riêng một màn hình.

## Chuẩn chuyên nghiệp cho mọi UI mới

Người dùng yêu cầu ngày 2026-12-28: mỗi lần tạo UI phải đạt mức này. Mẫu chuẩn là bảng Nhân vật, Túi đồ và Thương Các (`GoodsScreen.tsx`). Bảng đạt chức năng mà còn trơ (một hộp nhỏ, vài dòng chữ, một nút) thì chưa xong.

- [ ] Màn người chơi ở lại lâu thì mở kín màn hình, theo mục "Màn hình lớn ngoài trận" ở dưới.
- [ ] Thanh đầu có tên màn (kèm biểu tượng khi có), số dư liên quan (Linh Thạch, đồ) và nút đóng.
- [ ] Danh sách hoặc lưới ở bên trái, chi tiết và nút hành động chính ở bên phải. Nền ngọc sẫm, viền vàng.
- [ ] Trạng thái trống, khoá và thiếu điều kiện đều có hình và chữ riêng: thiếu gì, còn bao nhiêu, lấy ở đâu.
- [ ] Hover, focus, món đang chọn thấy rõ; dùng được trọn bằng bàn phím (mũi tên, Enter, Esc).
- [ ] Hành động tốn đồ hoặc khó đảo ngược thì hỏi lại, ghi rõ mất gì và được gì.
- [ ] Trước khi báo xong phải tự chụp màn hình ở 1280x720 và 1920x1080 rồi xem lại: chữ không tràn, không đè, món đang chọn và nút đọc được.

## Màn hình lớn ngoài trận

Người dùng duyệt phong cách này ngày 2026-12-26, và muốn dùng cho các phần UI khác. Mẫu để mở xem và bấm thử: [examples/man-hinh-lon.html](examples/man-hinh-lon.html), bản mẫu của bảng chọn bản đồ, mở thẳng bằng trình duyệt. Bản thật trong game là bảng Chọn Ải (`StageDialog`, `WorldMap`, `StageRoute`) và bảng Nhân vật (`CharacterDialog`, `RealmRoute`, `CharacterSheet`). Bảng nhiều trang thì đưa `Tabs` vào `headerTabs` và mở thẳng vào trang, không cần tầng toàn cảnh. Màn hình lớn mới dùng lại `Dialog` với `isFull` và `back`, biến `--glide`, và các class `stage-panel`, `stage-info`, `stage-hero` trong `global.css`.

Dùng cho màn hình chiếm trọn khung hình và người chơi ở lại lâu: chọn ải, nhân vật, túi đồ, shop, cây bị động, bế quan. Hộp thoại nhỏ (Cài đặt, xác nhận) vẫn dùng `Dialog`. HUD và mọi bảng hiện trong trận không theo mục này.

- [ ] **Tranh làm nền, không phải khung bảng.** Một bức tranh phủ kín màn hình, phủ tối dần ở chỗ có chữ. Không chồng nhiều khung viền lên nhau.
- [ ] **Hai tầng: nhìn toàn cảnh, rồi đi sâu.** Tầng đầu cho thấy quy mô, chỉ có hình, tên và tiến độ. Bấm vào thì hình đó mờ chồng thành tầng sau, không nhảy sang trang khác. Esc và nút góc trái đưa về. Không tự chuyển tầng khi vừa mở bảng: người chơi bấm mới chuyển.
- [ ] **Một khung thông tin cố định bên phải**, nền ngọc sẫm viền vàng. Thứ tự từ trên xuống: hình lớn, tên, một câu dẫn, vài con số, danh sách ngắn, nút son ở đáy. Chọn món khác thì chỉ khung này đổi nội dung.
- [ ] **Hình thoi viền vàng** là dấu của mục chọn được. Nền ngọc là đã xong, xám là khoá, son là boss. Đang chọn thì xoay, to lên và có quầng vàng. Trạng thái luôn có thêm dấu ✓ hoặc ổ khoá, không chỉ dựa vào màu.
- [ ] **Đường chéo và viền vàng mảnh** chia các mảng lớn, thay cho lưới ô vuông đều nhau.
- [ ] Thứ đang khoá vẫn hiện, tối đi, và nút chính ghi rõ cách mở.
- [ ] Đi được bằng phím mũi tên, Enter và Esc như bằng chuột.
- [ ] Báo tin vui (đột phá, sau này là thưởng nhiệm vụ) dùng biển ngang `.breakthrough-plate`: nền ngọc, riêng mốc lớn nhất nền son. Biển tự tắt, không nhận chuột và không chặn nút nào. Gỡ bằng hẹn giờ, không dựa vào `animationend`.

Chuyển động:

- [ ] Một đường cong chung `cubic-bezier(.22, .8, .24, 1)`: nhanh lúc đầu, êm lúc dừng. Phản hồi khi trỏ vào khoảng 0,3 giây, khung trượt vào khoảng 0,7 giây, chuyển tầng dưới 1 giây.
- [ ] Các mục hiện lần lượt, cách nhau 60 tới 90 ms. Không chặn thao tác trong lúc đang chạy: bấm được ngay.
- [ ] Nền sống động nhẹ: sương trôi chậm, linh khí bay lên, tranh lệch vài pixel theo chuột. Dừng hẳn khi màn hình đóng.
- [ ] Không chuyển động `clip-path` hay `filter` trên tranh kín màn hình: giật nặng trên GPU tích hợp. Muốn tối đi thì dùng lớp phủ, đổi tranh thì mờ chồng, tải sẵn tranh từ trước.
- [ ] Riêng lúc chuyển tầng, đoạn đường vừa mở và biển báo đột phá ở trang Tu luyện được dùng thêm `clip-path`, chạy một lần. Còn lại vẫn chỉ `transform` và `opacity`, và tắt hết khi `prefers-reduced-motion`.

## Phần chưa theo phong cách này

Panel góc trái lúc mở ra vẫn dùng bộ màu xanh tím cũ ở `:root` (`--panel`, `--line`, `--accent`). Khi làm lại phần nào thì xoá phần đó khỏi đoạn này.

## Kiểm tra

- [ ] Chụp màn hình vừa sửa cạnh màn hình bắt đầu ở 1280x720 và 1920x1080, bằng cả VI và EN. Hai hình phải trông như cùng một game.
