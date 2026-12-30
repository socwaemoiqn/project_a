# Lời nhắc vẽ icon trang bị (12 món)

## Một câu cho cả 12 icon (dùng cái này)

```text
A sprite sheet of 12 game item icons in a strict 6 columns x 2 rows grid of equal square cells (3072x1024 px), pure flat #00ff00 green background, xianxia cultivation fantasy style, hand-painted 2D with clean bold dark outlines, soft cel shading lit from the top left, each object centered in its cell filling about 80% with clear empty space around it, three-quarter view, readable at 48 px, no characters, no hands, no text, no frames, no grid lines, no shadows on the background, no glow or aura, nothing green on the objects. Columns left to right: straight Chinese jian sword (diagonal), single forearm bracer, Taoist hair crown with hairpin, daoist robe seen from the front with no wearer, pair of cloth boots with upturned toes, round jade pendant with cord and tassel. Top row is the Blazing Fire set in vermilion, orange, gilded bronze and black with flame and vermilion bird motifs. Bottom row is the Abyssal Water set with the same six shapes in deep navy, ice blue, white and silver with wave, frost and black tortoise motifs.
```

Lưu ảnh thành `raw_sprites/gear_icons.png`. Công cụ không xuất được khổ 3:1 thì chọn khổ ngang rộng nhất, giữ lưới 6 x 2. Ảnh nào lệch ô hoặc xấu thì vẽ lại riêng món đó bằng các dòng bên dưới.

## Cách dùng

Mỗi món vẽ một ảnh riêng: dán **khối phong cách chung**, rồi dán thêm **một dòng** của món đó ở bảng dưới.

- Kích thước 1024x1024, PNG nền trong suốt. Công cụ không xuất được nền trong suốt thì dùng nền xanh lá thuần `#00ff00`.
- Lưu vào `raw_sprites/` đúng tên file ở bảng.
- Nên vẽ xong `gear_fire_sword.png` trước, rồi đính kèm ảnh đó làm ảnh mẫu cho 11 món còn lại để đồng nhất nét.

## Khối phong cách chung

```text
Game item icon, xianxia cultivation fantasy (Chinese immortal style), hand-painted 2D with a clean bold dark outline,
clear readable shapes, soft cel shading with one key light from the top left, rich but not noisy detail,
a single object centered and filling about 80% of the square canvas, three-quarter view,
readable when scaled down to 48 px. Transparent background.
No character, no hands, no text, no letters, no frame, no UI, no ground shadow, no outer glow or aura.
```

## Bộ Liệt Hỏa

Màu chung: đỏ son, cam lửa, vàng đồng, đen than. Hoạ tiết ngọn lửa và chim chu tước.

| Món | File | Dòng thêm vào lời nhắc |
| --- | --- | --- |
| Xích Diễm Kiếm (pháp kiếm) | `gear_fire_sword.png` | `A straight Chinese jian sword, diagonal from bottom left to top right, crimson blade with a molten orange core line, bronze flame-shaped guard, black wrapped grip with a red tassel.` |
| Phần Thiên Hộ Uyển (hộ uyển) | `gear_fire_bracer.png` | `One forearm bracer, dark red lacquered leather with bronze bands, a flame crest and a small ruby in the middle, laced on the side.` |
| Liệt Dương Quan (đạo quan) | `gear_fire_crown.png` | `A Taoist hair crown (guan) with a hairpin through it, gilded bronze shaped like a rising sun with flame tips, a red gem at the front.` |
| Xích Diễm Đạo Bào (đạo bào) | `gear_fire_robe.png` | `A daoist robe shown front facing with no wearer, deep vermilion cloth with gold flame embroidery along the collar, wide sleeves, dark sash.` |
| Hỏa Vân Hài (đạo hài) | `gear_fire_boots.png` | `A pair of cloth cultivator boots with upturned toes, black and vermilion with orange cloud-shaped flame patterns and bronze trim.` |
| Chu Tước Bội (ngọc bội) | `gear_fire_pendant.png` | `A round red jade pendant carved with a vermilion bird spreading its wings, gold rim, red cord knot above and a long red tassel below.` |

## Bộ Huyền Thủy

Màu chung: lam sẫm, lam ngọc, trắng băng, bạc. Hoạ tiết sóng nước và huyền vũ.

| Món | File | Dòng thêm vào lời nhắc |
| --- | --- | --- |
| Hàn Uyên Kiếm (pháp kiếm) | `gear_water_sword.png` | `A straight Chinese jian sword, diagonal from bottom left to top right, translucent ice-blue blade with a deep blue spine, silver wave-shaped guard, navy wrapped grip with a white tassel.` |
| Huyền Băng Hộ Uyển (hộ uyển) | `gear_water_bracer.png` | `One forearm bracer, navy leather with silver bands, faceted ice crystals along the top and a wave engraving, laced on the side.` |
| Ngưng Sương Quan (đạo quan) | `gear_water_crown.png` | `A Taoist hair crown (guan) with a hairpin through it, silver filigree shaped like frost and breaking waves, a pale blue pearl at the front.` |
| Hàn Uyên Đạo Bào (đạo bào) | `gear_water_robe.png` | `A daoist robe shown front facing with no wearer, deep navy cloth with silver wave embroidery along the collar, wide sleeves, pale blue sash.` |
| Đạp Lãng Hài (đạo hài) | `gear_water_boots.png` | `A pair of cloth cultivator boots with upturned toes, navy and white with curling wave patterns and silver trim.` |
| Huyền Vũ Bội (ngọc bội) | `gear_water_pendant.png` | `A round dark teal jade pendant carved with a black tortoise entwined by a snake, silver rim, blue cord knot above and a long blue tassel below.` |

## Ghép vào game

Tấm lưới 4x3 hoặc 6x2 (thứ tự: cả bộ Liệt Hỏa rồi cả bộ Huyền Thủy): `py scripts/build-gear-icons.py raw_sprites/gear_sheet.png 4x3`.

### Vẽ lại từng món

Lưu từng ảnh vào `raw_sprites/` đúng tên file ở bảng rồi nhắn "ghép icon trang bị". Khung và hào quang theo phẩm do game vẽ. Ảnh gốc trong `raw_sprites/` không commit.
