# Prompt vẽ Cửu U Yêu Vương bằng ứng dụng Gemini

Làm cả ba bước trong cùng một cuộc trò chuyện, để Gemini giữ đúng một thiết kế. Nền xanh lá vì tóc và sừng của boss màu trắng, nền trắng sẽ bị xoá lẫn.

## Bước 1: thiết kế gốc

Đính kèm `raw_sprites/vuong_lam_pham_nhan.png` để Gemini theo nét vẽ của nhân vật chính.

```
Use the attached sprite sheet ONLY as the art style reference (crisp dark outlines, cel-shaded anime game sprite, same line weight). Do NOT copy its character.

Design a boss for a 2D xianxia action RPG: "Nine Nether Demon King", a towering demon warlord. Draw ONE full-body character, standing, body turned three-quarters to the RIGHT.

Design (keep it simple enough to redraw many times):
- Huge heavy build, broad shoulders, about 5 heads tall, large clawed hands with bone-colored claws. No weapon.
- Dark crimson demon face, glowing yellow-orange eyes, two short lower fangs.
- Two big ribbed bone horns curving upward, a small gold crown with one red gem on the forehead.
- Long ash-white mane flowing behind the back.
- Black-purple plate armor with gold trim, layered spiked shoulder plates, a gold belt with a small demon skull.
- A round glowing red demon core in the middle of the chest.
- Tattered dark crimson cape and a crimson waist cloth.

Background: one flat solid pure green (#00FF00), nothing else. Do not use any green on the character. No shadow on the ground, no aura, no smoke, no particles, no text, no border. The whole body including horns, claws and cape must be inside the image with empty space around it.
```

## Bước 2: dáng nổi giận

```
Now draw the ENRAGED form of this exact same character. Same body, same proportions, same size, same armor design, same direction, same flat pure green (#00FF00) background.

Only change these things:
- Glowing red-orange cracks spread from the chest core across the armor, arms and face.
- The chest core and the eyes burn much brighter, white-hot in the center.
- The mane stands up wildly and its tips turn blood red.
- The mouth is open in a snarl showing the fangs.
- The body leans forward, claws spread.

No aura, no fire, no smoke, no particles, no text.
```

## Bước 3: bảng 16 khung hình

Tỉ lệ 1:1, độ phân giải cao nhất chọn được.

```
Using the two designs above as the exact reference, generate ONE square image: a uniform 4x4 sprite sheet (16 equal square cells, 4 rows x 4 columns).

Strict rules for every cell:
- One flat solid pure green (#00FF00) background across the whole image. NO grid lines, NO borders, NO text, NO numbers.
- Exactly one full-body character per cell, always facing RIGHT, same scale and same proportions in all 16 cells.
- Feet touch the same invisible bottom line in every cell. The character is centered in its cell.
- Leave a clear green margin around the character. Horns, claws and cape must never touch or cross into another cell.
- NO aura, NO fire, NO energy balls, NO motion lines, NO dust, NO ground shadow.

Row 1, NORMAL form, heavy walk cycle:
1. Left foot forward, touching the ground. 2. Legs passing each other. 3. Right foot forward, touching the ground. 4. Legs passing each other, opposite side.

Row 2, NORMAL form, actions:
1. Crouched low, pulling back, ready to charge. 2. Charging forward, body stretched low, claws reaching to the right. 3. Standing firm, both arms raised high, chest pushed out, casting. 4. Staggered backward, stunned, head lowered.

Row 3, ENRAGED form, heavy walk cycle: the same four steps as row 1.

Row 4, ENRAGED form, actions:
1. Crouched low, pulling back, ready to charge. 2. Charging forward, body stretched low, claws reaching to the right. 3. Standing firm, both arms raised high, casting. 4. Roaring at the sky, chest out, arms spread wide.
```

## Bước 4: dáng đi 8 khung

Hai ảnh trong một cuộc trò chuyện mới. Lưu kết quả vào `raw_sprites/` thành `cuu_u_yeu_vuong_di.png` và `cuu_u_yeu_vuong_noi_gian_di.png`, rồi ghép bằng `npm run sprites:poses -- cuu_u_yeu_vuong`. Các dáng còn lại lấy từ bảng 4x4 của bước 3, giữ ở `raw_sprites/cuu_u_yeu_vuong.webp`. Vẽ lại ảnh thì xem lại `cuuUWalk` trong `scripts/build-pose-sheet.mjs`, vì nó xếp lại tay theo đúng hai ảnh hiện tại.

Ảnh thường: đính kèm `demon-king-reference.png` rồi `demon-king-walk-poses.png`.

```
Image 1 shows one demon king in two forms: normal (left) and enraged (right).
Image 2 is a pose guide with 8 numbered poses of one looping, slow, heavy walk.
Draw the NORMAL form (left) in the 8 poses of Image 2, as one game sprite sheet.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, same order and same position inside each cell as Image 2. One full-body character per cell, same scale in every cell, with empty space around him. Horns, mane, claws and cape never touch or cross a cell edge.

POSES: copy the legs and arms of each pose exactly. Red = the arm and leg nearest the viewer. Blue = the arm and leg farthest away, drawn slightly darker. In poses 1 to 4 the near leg is on the ground and moves backward while the far leg is lifted and swings forward. In poses 5 to 8 the legs swap roles. All 8 leg positions must be clearly different. The arms swing opposite to the legs. The head stays level, eyes forward. The cape and mane sway only a little. Copy only the poses from the guide, not its thin body, colors, numbers or ground lines.

CHARACTER: exactly the same as the left figure of Image 1 in all 8 cells: same huge heavy build, dark crimson face, two ribbed horns, small gold crown with a red gem, long ash-white mane, black-purple armor with gold trim, spiked shoulders, skull belt, round red core in the chest, tattered crimson cape and waist cloth. The waist cloth is short, so both legs are always clearly visible. Body in three-quarter view, facing RIGHT in every cell.

STYLE: same drawing style as Image 1: crisp dark outlines, cel shading, same colors.

BACKGROUND: one flat pure green #00FF00 everywhere, including between the legs and arms. No green on the character. No aura, fire, smoke, shadow, ground, dust, motion lines, text, numbers or grid lines.
```

Ảnh nổi giận: nhắn tiếp, không đính kèm thêm.

```
Now draw the ENRAGED form (the right figure of Image 1) in the same 8 poses. Keep the same layout, the same scale, the same position in each cell and exactly the same legs and arms as the sheet you just made. Only change what makes him enraged: glowing red-orange cracks on the armor and arms, brighter white-hot chest core and eyes, red tips on the mane, mouth open in a snarl. Same flat pure green #00FF00 background, no aura, fire, smoke, shadow, text or numbers.
```

## Khi ảnh chưa đạt

Gửi tiếp một trong các câu này, thay vì viết lại từ đầu.

```
Keep everything the same, but make all 16 characters exactly the same size and put their feet on the same line in each row.
```

```
Keep everything the same, but shrink every character a little so that no horn, claw or cape touches the edge of its cell.
```

```
Keep everything the same, but every character must face RIGHT. Fix the ones facing left.
```

```
Keep everything the same, but in rows 1 and 3 the legs must be clearly different in each of the 4 walking frames.
```
