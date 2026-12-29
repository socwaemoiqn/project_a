Hình cần vẽ cho đợt 2 Chương 1 (ải 3, ải 4, boss Triệu Khôi). Lưu đúng tên file, đúng chỗ. Đã nhận đủ 10 ảnh và ghép ở 0.145.1; chân dung Đệ tử chấp pháp cắt từ ảnh bước 1.

| # | Lưu thành | Đính kèm ảnh tham chiếu | Ghép bằng |
| --- | --- | --- | --- |
| 1 | `raw_sprites/de_tu.png` | `raw_sprites/vuong_lam_pham_nhan.png` | `npm run sprites:poses -- de_tu` |
| 2 | `raw_sprites/trieu_khoi_di.png` | `raw_sprites/vuong_lam_pham_nhan.png` | làm cùng bước 3 |
| 3 | `raw_sprites/trieu_khoi_ra_don.png` | ảnh kết quả bước 2 | `npm run sprites:poses -- trieu_khoi` |
| 4 | `raw_sprites/khoi_loi.png` | `raw_sprites/vuong_lam_pham_nhan.png` | `npm run sprites:poses -- khoi_loi` |
| 5 | `raw_sprites/chap_su_portrait.png` | `public/assets/npcs/vuong_lam-portrait.webp` | `node scripts/build-story-art.mjs portrait raw_sprites/chap_su_portrait.png chap_su 0,0,1` |
| 6 | `raw_sprites/trieu_khoi_portrait.png` | `vuong_lam-portrait.webp` và ảnh bước 2 | `node scripts/build-story-art.mjs portrait raw_sprites/trieu_khoi_portrait.png trieu_khoi 0,0,1` |
| 7 | `raw_sprites/son_mon_ganh_nuoc.png` | `public/assets/story/nui_nut.webp`, `vuong_lam-portrait.webp` | `node scripts/build-story-art.mjs scene raw_sprites/son_mon_ganh_nuoc.png son_mon_ganh_nuoc` |
| 8 | `raw_sprites/trieu_khoi_bay_nam.png` | `nui_nut.webp`, ảnh bước 6 | như bước 7, đổi tên `trieu_khoi_bay_nam` |
| 9 | `raw_sprites/trieu_khoi_tran_phu.png` | `nui_nut.webp`, ảnh bước 6 | như bước 7, đổi tên `trieu_khoi_tran_phu` |
| 10 | `raw_sprites/trieu_khoi_doi_chau.png` | `nui_nut.webp`, ảnh bước 6, `vuong_lam-portrait.webp` | như bước 7, đổi tên `trieu_khoi_doi_chau` |

---

## 1. Đệ tử ngoại môn (quái; phóng to thành Đệ tử chấp pháp)

```
Use the attached image ONLY as the art style reference: line thickness, flat cel shading, level of detail. Do NOT draw that character.

Draw one game sprite sheet of an outer-sect disciple of a xianxia mountain sect: young man, about 4 heads tall, black hair in a topknot with a grey-blue ribbon, grey-blue robe with white collar, dark sash, dark trousers, cloth boots, holding a plain straight sword in the near hand. Stern face.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells. One full-body character per cell, same scale, feet on the same height in every cell, centred in the cell, facing RIGHT in three-quarter view, with empty space around him. Nothing touches or crosses a cell edge.

POSES in order:
1-4: a looping walk cycle, sword held low (1: near leg forward, 2: legs passing, 3: far leg forward, 4: legs passing).
5: crouched, sword pulled back, about to lunge.
6: lunging forward, sword thrust to the right.
7: standing, sword raised overhead, casting.
8: stunned, knees bent, head hanging.

STYLE: hand-drawn anime cel shading, clean dark outlines of even thickness, two flat tones per color. Shown very small in the game, so use big clear shapes. Soft even front light.

BACKGROUND: one flat pure green #00FF00 everywhere, including between legs and arms. No green on the character. No shadow, ground, motion lines, aura, text, numbers or grid lines.
```

## 2. Triệu Khôi, bảng đi

```
Use the attached image ONLY as the art style reference. Do NOT draw that character.

Design and draw Zhao Kui, a boss: senior outer-sect disciple, about 25 years old, tall and broad, 4.5 heads tall, sharp narrow eyes, thin smirk, black hair in a high topknot with a dark bronze hairpin and two loose strands, deep indigo robe with dull gold trim, wide dark red sash, black bracers and boots. A long straight sword with a red tassel in the near hand. A torn yellow talisman paper tucked into his sash.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells. One full body per cell, same scale, feet on the same height, centred, facing RIGHT in three-quarter view. Nothing touches or crosses a cell edge.

POSES: one looping, confident walk cycle in 8 steps. Legs clearly different in every cell, the sword held low behind him, the sash and tassel swaying.

STYLE: hand-drawn anime cel shading, clean dark outlines, two flat tones per color, big clear shapes. Soft even front light.

BACKGROUND: one flat pure green #00FF00. No green on the character. No shadow, ground, aura, text, numbers or grid lines.
```

## 3. Triệu Khôi, bảng ra đòn (cùng cuộc trò chuyện với bước 2)

```
Exactly the same man, style and scale. Same layout: wide 16:9, 4 columns x 2 rows, 8 equal cells, facing RIGHT, nothing crossing a cell edge, pure green #00FF00 background.

POSES in order:
1: standing at ease, sword point down, chin raised in contempt.
2: crouched low, sword pulled back behind him, about to lunge.
3: lunging far forward, sword thrust to the right.
4: sword raised high overhead with the near hand, other hand forming a seal, calling down swords.
5: far hand thrust forward with two fingers extended, sword floating beside him.
6: stunned, down on one knee, leaning on the sword.
7: roaring in rage, hair and robe blown upward, both fists clenched.
8: turning half away, clutching his chest, about to flee.

No effects, glow, flying swords other than the one described, shadow, text or grid lines.
```

## 4. Khôi lỗi gỗ

```
Use the attached image ONLY as the art style reference. Do NOT draw that character.

Draw one game sprite sheet of a wooden training puppet: a squat humanoid made of old brown wooden blocks and joints, rope bindings, iron bands, a yellow paper talisman on its forehead, two small glowing amber eyes, thick club-like forearms. About 2.5 heads tall.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, one full body per cell, same scale, feet on the same height, centred, facing RIGHT in three-quarter view.

POSES in order: 1-4: stiff looping walk. 5: leaning back, arms raised, about to strike. 6: slamming both arms down to the right. 7: arms spread, talisman lifting. 8: falling apart slightly, head drooping.

STYLE: hand-drawn anime cel shading, clean dark outlines, two flat tones. Soft even front light.

BACKGROUND: one flat pure green #00FF00. No shadow, ground, aura, text, numbers or grid lines.
```

## 5. Chân dung Đệ tử chấp sự

```
Match exactly the art style, framing and lighting of the attached portrait. Draw a different character: a sect steward disciple, about 30 years old, calm tired face, half-closed eyes, neat black topknot with a wooden hairpin, grey-blue robe with white collar, holding a bamboo-slip ledger against his chest. Square 1:1 image, head and shoulders, facing slightly LEFT, plain pure white background. No text, no border.
```

## 6. Chân dung Triệu Khôi

```
Match exactly the art style, framing and lighting of the first attached portrait. Draw the man from the second attached sheet (Zhao Kui): arrogant smirk, narrow sharp eyes, high topknot with bronze hairpin, deep indigo robe with dull gold trim. Square 1:1 image, head and shoulders, facing slightly LEFT, plain pure white background. No text, no border.
```

## 7 đến 10. Bốn cảnh phim

Dán đoạn chung trước, rồi tới đoạn của từng cảnh.

```
Painted 16:9 cinematic background for a xianxia game story scene, same painting style, palette and brushwork as the attached landscape. Keep the bottom third calm and dark enough for subtitles: no faces or important objects there. No text, no watermark, no border.
```

Cảnh 7 (`son_mon_ganh_nuoc`):

```
A mountain sect courtyard in the morning: stone stairs, a tall sect gate with blue tiled roofs far behind. The young village boy from the attached portrait walks with a shoulder pole carrying two full wooden water buckets; a pile of split firewood beside him. Robed disciples in the background look down on him.
```

Cảnh 8 (`trieu_khoi_bay_nam`):

```
Zhao Kui (attached portrait) alone on a training platform at dusk, sitting cross-legged, face tense with frustration, a faint weak blue spiritual light sputtering and breaking apart around his hands. Cracked practice dummies around him.
```

Cảnh 9 (`trieu_khoi_tran_phu`):

```
Night behind the mountain: Zhao Kui seen from the side, tearing a glowing yellow seal talisman off an ancient cracked stone pillar, dark purple demonic mist and streams of blue spiritual energy leaking from the crack and flowing into his hand. Cold moonlight.
```

Cảnh 10 (`trieu_khoi_doi_chau`):

```
Sect courtyard in evening red light: Zhao Kui in the upper middle, sword drawn, reaching out his open hand, demonic purple aura. Facing him, seen from behind, the young village boy clutching something hidden inside his collar, a faint pale light leaking between his fingers.
```
