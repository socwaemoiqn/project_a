Ảnh cho hai quái đánh xa mới. Chưa có ảnh thì game mượn ảnh khôi lỗi gỗ và đệ tử rồi nhuộm màu.

| Lưu thành | Đính kèm ảnh tham chiếu | Ghép |
| --- | --- | --- |
| `raw_sprites/no_khoi.png` | `raw_sprites/khoi_loi.png` | thêm `no_khoi: fighter('no_khoi', 256, 0.9)` vào `RECIPES` của `scripts/build-pose-sheet.mjs`, chạy `npm run sprites:poses -- no_khoi` |
| `raw_sprites/phu_de_tu.png` | `raw_sprites/de_tu.png` | thêm `phu_de_tu: fighter('phu_de_tu', 256, 0.72)`, chạy `npm run sprites:poses -- phu_de_tu` |

Ghép xong thì đổi `image` và bỏ `shade` trong `src/data/enemySprites.ts`.

## 1. Khôi lỗi nỏ

```
Use the attached image as the style and design reference: same line thickness, flat cel shading, level of detail, same kind of wooden puppet.

Draw one game sprite sheet of a wooden puppet crossbowman of a xianxia mountain sect: jointed dark-wood body with iron bands, a yellow paper talisman on the forehead, a large repeating crossbow mounted on its right arm, a quiver of bolts on its back.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells. One full-body character per cell, same scale, feet on the same height in every cell, centred, facing RIGHT in three-quarter view, with empty space around it. Nothing touches or crosses a cell edge.

POSES in order:
1-4: a looping stiff walk cycle, crossbow held low.
5: braced, crossbow raised and aiming right.
6: firing, strong recoil, bolt leaving the crossbow.
7: cranking the crossbow to reload.
8: stunned, head tilted, arms hanging loose.

BACKGROUND: flat pure green #00FF00, no shadow, no ground, no text, no grid lines.
```

## 2. Đệ tử phù lục

```
Use the attached image as the style and design reference: same line thickness, flat cel shading, level of detail, same sect uniform.

Draw one game sprite sheet of a talisman disciple of a xianxia mountain sect: young cultivator, about 4 heads tall, black hair in a topknot with a red ribbon, grey-blue robe with a dark red sleeveless vest, a satchel of paper talismans at the hip, holding yellow talismans between two fingers, no sword.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells. One full-body character per cell, same scale, feet on the same height in every cell, centred, facing RIGHT in three-quarter view, with empty space around. Nothing touches or crosses a cell edge.

POSES in order:
1-4: a looping walk cycle, talismans in hand.
5: crouched, arm drawn back with three talismans fanned.
6: flinging the three talismans to the right.
7: two fingers raised before the face, chanting, talismans glowing orange.
8: stunned, staggering, talismans slipping from the hand.

BACKGROUND: flat pure green #00FF00, no shadow, no ground, no text, no grid lines.
```
