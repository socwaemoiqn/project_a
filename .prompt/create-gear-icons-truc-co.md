# Lời nhắc vẽ icon trang bị Trúc Cơ (12 món: Phượng Diệm và Thương Hải)

## Một câu cho cả 12 icon (dùng cái này)

```text
A sprite sheet of 12 high-tier game item icons in a strict 6 columns x 2 rows grid of equal square cells (3072x1024 px), pure flat #00ff00 green background, xianxia cultivation fantasy style, hand-painted 2D with clean bold dark outlines, soft cel shading lit from the top left, each object centered in its cell filling about 80% with clear empty space around it, three-quarter view, readable at 48 px. These are legendary second-realm artifacts: clearly grander than ordinary gear, with layered ornaments, winged or finned silhouettes, inlaid gems and fine gold or silver filigree. No characters, no hands, no text, no frames, no grid lines, no shadows on the background, no outer glow or aura, nothing green on the objects. Columns left to right: straight Chinese jian sword (diagonal), single forearm bracer, Taoist hair crown with hairpin, daoist robe seen from the front with no wearer, pair of cultivator boots, jade pendant with cord and tassel. Top row is the Phoenix Flame set in crimson, white-gold and black lacquer with spread phoenix wings, long tail feathers and sun gems. Bottom row is the Vast Ocean set with the same six shapes in teal-blue, deep indigo, pearl white and silver with flood dragon heads, scales, curling tides and large pearls.
```

Lưu ảnh thành `raw_sprites/gear_truc_co.png` (hoặc gửi ảnh vào luồng). Công cụ không xuất được khổ 3:1 thì chọn khổ ngang rộng nhất, giữ lưới 6 x 2.
Nên đính kèm tấm icon Ngưng Khí cũ làm ảnh mẫu, và dặn thêm: `Same art style as the reference, but far more ornate, and different silhouettes.`

## Từng món (vẽ lại khi một ô bị xấu)

| Món | Ô | Dòng thêm vào lời nhắc |
| --- | --- | --- |
| Phượng Diệm Kiếm | 1 | `A jian sword with a white-gold blade edged in crimson flame, guard shaped as two spread phoenix wings, long feathered tassel.` |
| Xích Vũ Hộ Uyển | 2 | `A forearm bracer of layered crimson feathers over black lacquer, white-gold trim and a sun gem.` |
| Niết Bàn Quan | 3 | `A tall hair crown shaped as a rising phoenix with a spread tail, white-gold filigree and a red sun gem.` |
| Phượng Diệm Đạo Bào | 4 | `A crimson daoist robe with no wearer, winged shoulder pieces, a large gold phoenix embroidered down the front, long feathered hem.` |
| Đạp Hỏa Hài | 5 | `A pair of black and crimson boots with small wing ornaments at the ankles and flame-shaped gold soles.` |
| Hỏa Phượng Bội | 6 | `A ring-shaped red jade pendant with a curled phoenix in gold, three long feather tassels.` |
| Thương Hải Kiếm | 7 | `A jian sword with a deep teal wavy-edged blade, guard shaped as a flood dragon head holding a pearl, indigo tassel.` |
| Giao Lân Hộ Uyển | 8 | `A forearm bracer of overlapping blue dragon scales with silver fin ridges and a pearl.` |
| Triều Âm Quan | 9 | `A silver hair crown of curling tides and coral branches holding a large white pearl.` |
| Thương Hải Đạo Bào | 10 | `An indigo daoist robe with no wearer, scale-patterned shoulder guards, silver dragon and wave embroidery.` |
| Lăng Ba Hài | 11 | `A pair of indigo and pearl-white boots with fin ornaments and wave-shaped silver soles.` |
| Giao Châu Bội | 12 | `A large pearl held by a coiled silver flood dragon, teal cord knot and long blue tassel.` |

## Ghép vào game

`uv run --with pillow python scripts/build-gear-icons.py raw_sprites/gear_truc_co.png 6x2 phoenix,ocean`, rồi đổi `SET_ART` trong `src/data/gear.ts` để hai bộ này trỏ tới ảnh của chính chúng.
