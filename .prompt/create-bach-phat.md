# Lời nhắc vẽ Vương Lâm bạch phát, bộ Huyết Y Tán Tu (đầy đủ, dán là dùng)

Hình tóc bạc đang dùng trong game là bản đổi màu tạm. Vẽ theo đúng thứ tự dưới đây: ảnh 1 làm chuẩn cho mọi ảnh sau.

## 1. Hình đứng lớn (vẽ đầu tiên)

Đính kèm: `raw_sprites/vuong_lam_pham_nhan.png` và `public/assets/characters/vuong_lam_pham_nhan/figure.webp`
Lưu thành: `raw_sprites/vuong_lam_bach_phat_dung.png`

```text
Redraw the character from the reference images with a new look. His hair is now long loose pure silver-white hair with cool light-gray shadows, reaching past the shoulders (dark eyebrows and dark eyes). His expression is colder and older.
Also change his clothes: he now wears a dark ash-grey wandering cultivator robe with deep blood-red collar trim, a blood-red waist sash with hanging tails, a torn ragged hem that ends at the knees and is split at the sides so both legs stay clearly visible, dark charcoal trousers, black wrapped wrists, dark cloth boots, no headband. Keep the same young face and body proportions.
Full body, standing straight, front view, arms slightly away from the body with open hands, no weapon, same pose as the reference figure. Hand-drawn anime cel shading, clean dark brown outlines. Portrait image 1024x1536, one flat pure white #FFFFFF background, no shadow, no text, no frame.
```


## 2. Bảng 4x4

Đính kèm: `raw_sprites/vuong_lam_bach_phat_dung.png` (ảnh số 1 vừa vẽ) và `raw_sprites/vuong_lam_pham_nhan.png`
Lưu thành: `raw_sprites/vuong_lam_bach_phat.png`

```text
Using the attached character image as the exact reference, generate a uniform 4x4 sprite sheet grid (16 equal square cells, 4 rows x 4 columns) on a pure solid white background (#FFFFFF) for a 2D action RPG game.
Keep the EXACT character design from image 1 (the new look): long loose pure silver-white hair with cool light-gray shadows, reaching past the shoulders (dark eyebrows and dark eyes), dark ash-grey wandering cultivator robe with deep blood-red collar trim, a blood-red waist sash with hanging tails, a torn ragged hem that ends at the knees and is split at the sides so both legs stay clearly visible, dark charcoal trousers, black wrapped wrists, dark cloth boots, no headband, iron sword, and small black iron round shield. Every frame must have identical proportions, same art style (crisp dark outlines, cel-shaded), facing slightly right, feet touching the same invisible bottom line in every cell, NO grid borders, NO text, NO magic/slash VFX:

Row 1 (Idle & Guard):
- Col 1: Idle pose 1 (neutral standing ready).
- Col 2: Idle pose 2 (subtle breathing down).
- Col 3: Block/Guard pose (crouched slightly, holding small black iron round shield firmly in front of chest).
- Col 4: Hit/Hurt pose (recoiling backward, wincing).

Row 2 (Run Cycle - 4 frames):
- Col 1: Run frame 1 (left leg forward, sword back).
- Col 2: Run frame 2 (mid-stride passing).
- Col 3: Run frame 3 (right leg forward, sword forward).
- Col 4: Run frame 4 (mid-stride passing).

Row 3 (Sword Attack - 4 frames):
- Col 1: Attack wind-up (pulling sword behind shoulder).
- Col 2: Attack mid-swing (lunging forward, arm sweeping sword).
- Col 3: Attack follow-through (sword extended forward low).
- Col 4: Attack recovery (returning to stance).

Row 4 (Cast Skill - 2 frames + 2 extra):
- Col 1: Skill channel (sword raised high overhead, focused stance).
- Col 2: Skill release (forceful downward slam pose).
- Col 3: Victory/Ready pose (sword resting lightly at side, confident expression).
- Col 4: Leave blank pure white (or duplicate Idle pose 1).

HAIR: the silver-white hair keeps exactly the same length, shape and color in every cell. No black hair anywhere.
Image 2 shows the sword, the shield and the art style; take only the sword shape and the art style from it, not its black hair, clothes or wooden shield.
```


## 3. Chạy 8 dáng

Đính kèm: `raw_sprites/vuong_lam_bach_phat_dung.png` (ảnh số 1 vừa vẽ) và `.prompt/run-8-frames-poses.png`
Lưu thành: `raw_sprites/vuong_lam_bach_phat_chay.png`

```text
Image 1 is the character. Image 2 is a pose guide with 8 numbered run poses.
Draw the character from Image 1 in the 8 poses of Image 2, as one game sprite sheet.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, same order as Image 2. One full-body character per cell, centered, same size in every cell, with clear empty space around it. Nothing touches or crosses a cell edge.

POSES: copy each pose of Image 2 exactly. All 8 poses are different. Red = the arm and leg nearest the viewer. Blue = the arm and leg farthest away. In the top row the near leg lands in front, in the bottom row the far leg lands in front. Do not copy the mannequin's colors, numbers or ground lines.

CHARACTER: exactly the same boy in all 8 cells: same face, long loose pure silver-white hair with cool light-gray shadows, reaching past the shoulders (dark eyebrows and dark eyes), dark ash-grey wandering cultivator robe with deep blood-red collar trim, a blood-red waist sash with hanging tails, a torn ragged hem that ends at the knees and is split at the sides so both legs stay clearly visible, dark charcoal trousers, black wrapped wrists, dark cloth boots, no headband. Same head-to-body proportions as Image 1. Body in three-quarter view, running to the RIGHT in every cell.
The near hand holds the iron sword pointing BACKWARD, behind the body. The blade never crosses the legs or torso. The far arm holds the small black iron round shield in front. Sword length and shield size never change.

STYLE: same hand-drawn anime cel shading as Image 1, clean dark brown outlines of even thickness, two flat tones per color, muted dark colors with blood-red accents. The sprite is shown very small in the game, so keep big clear shapes, few folds, and a clear gap between the two legs. Soft, even front light, with no strong light from the left or right.

BACKGROUND: one flat pure green #00FF00 everywhere, including between the legs and arms. No shadow, ground, dust, motion lines, glow, text, numbers or grid lines.

HAIR: the silver-white hair keeps exactly the same length, shape and color in every cell. No black hair anywhere.
```


## 4. Đứng và chém

Đính kèm: `raw_sprites/vuong_lam_bach_phat_dung.png` (ảnh số 1 vừa vẽ) và `.prompt/idle-slash-poses.png`
Lưu thành: `raw_sprites/vuong_lam_bach_phat_dung_chem.png`

```text
Image 1 is the character. Match its proportions, line thickness, colors and shading. He holds an iron sword and a small black iron round shield.
Image 2 is a pose guide with 8 numbered poses: pose 1 is standing ready, poses 2 to 8 are one downward sword slash.
Draw the character from Image 1 in the 8 poses of Image 2, as one game sprite sheet.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, same order and same position inside each cell as Image 2. One full-body character per cell, same scale in every cell. The whole sword stays inside its cell, with empty space around it. Nothing touches or crosses a cell edge.

POSES: copy each pose of Image 2 exactly. Red = the arm and leg nearest the viewer. Blue = the arm and leg farthest away. The near leg is always behind, the far leg is always in front. In cells 2 to 8 both feet stay planted flat on exactly the same spot, only the body, arms and sword move. Do not copy the mannequin's colors, numbers or ground lines.
1: calm and alert, sword low behind him. 2: raising the sword behind his shoulder. 3: sword raised high behind his head, body leaning back. 4: the strike, arm reaching forward, blade pointing forward at shoulder height. 5: the blade cuts down in front. 6: lowest point, body leaning forward. 7: rising back up. 8: back to guard, sword low behind him.

CHARACTER: exactly the same boy in all 8 cells: same face, long loose pure silver-white hair with cool light-gray shadows, reaching past the shoulders (dark eyebrows and dark eyes), dark ash-grey wandering cultivator robe with deep blood-red collar trim, a blood-red waist sash with hanging tails, a torn ragged hem that ends at the knees and is split at the sides so both legs stay clearly visible, dark charcoal trousers, black wrapped wrists, dark cloth boots, no headband. Body in three-quarter view, facing RIGHT in every cell. Mouth closed in cells 1, 2, 7 and 8, open in a short shout in cells 3 to 6.
The near hand always holds the iron sword, the far arm always holds the small black iron round shield. Sword length and shield size never change. The blade never crosses his legs or torso.

STYLE: hand-drawn anime cel shading, clean dark brown outlines of even thickness, two flat tones per color, muted dark colors with blood-red accents. The sprite is shown very small in the game, so keep big clear shapes and few folds. Soft, even front light, with no strong light from the left or right.

BACKGROUND: one flat pure green #00FF00 everywhere, including between the legs and arms. No slash effect, motion lines, shadow, ground, dust, glow, text, numbers or grid lines.

HAIR: the silver-white hair keeps exactly the same length, shape and color in every cell. No black hair anywhere.
```


## 5. Đỡ, trúng đòn, tung chiêu

Đính kèm: `raw_sprites/vuong_lam_bach_phat_dung.png` (ảnh số 1 vừa vẽ) và `.prompt/guard-hit-cast-poses.png`
Lưu thành: `raw_sprites/vuong_lam_bach_phat_do_trung_chieu.png`

```text
Image 1 is the character. Match its proportions, line thickness, colors and shading. He holds an iron sword and a small black iron round shield.
Image 2 is a pose guide with 8 numbered poses: pose 1 is blocking, poses 2 and 3 are getting hit, poses 4 to 8 are one powerful sword technique.
Draw the character from Image 1 in the 8 poses of Image 2, as one game sprite sheet.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, same order and same position inside each cell as Image 2. One full-body character per cell, same scale in every cell. The whole sword stays inside its cell, with empty space around it. Nothing touches or crosses a cell edge.

POSES: copy each pose of Image 2 exactly. Red = the arm and leg nearest the viewer. Blue = the arm and leg farthest away. The near leg is always behind, the far leg is always in front. Both feet stay planted on exactly the same spot in all 8 cells. Do not copy the mannequin's colors, numbers or ground lines.
1: solid guard, knees bent, shield raised in front of chin and chest, eyes looking over the shield, sword low behind him. 2: struck hard, body thrown backward, eyes shut tight, teeth clenched, arms flung out. 3: catching his balance, one eye open, still in pain. 4: sweeping the sword up in front of him. 5: sword held upright in front of him, focused eyes, mouth closed. 6: sword upright and raised higher, body stretched tall. 7: sword pulled back high behind his head, body leaning back, shouting. 8: very deep forward lunge, sword driven down toward the ground in front of him, shouting.

CHARACTER: exactly the same boy in all 8 cells: same face, long loose pure silver-white hair with cool light-gray shadows, reaching past the shoulders (dark eyebrows and dark eyes), dark ash-grey wandering cultivator robe with deep blood-red collar trim, a blood-red waist sash with hanging tails, a torn ragged hem that ends at the knees and is split at the sides so both legs stay clearly visible, dark charcoal trousers, black wrapped wrists, dark cloth boots, no headband. Body in three-quarter view, facing RIGHT in every cell.
The near hand always holds the iron sword, the far arm always holds the small black iron round shield. Sword length and shield size never change. The blade never crosses his face, legs or torso.

STYLE: hand-drawn anime cel shading, clean dark brown outlines of even thickness, two flat tones per color, muted dark colors with blood-red accents. The sprite is shown very small in the game, so keep big clear shapes and few folds. Soft, even front light, with no strong light from the left or right.

BACKGROUND: one flat pure green #00FF00 everywhere, including between the legs and arms. No magic effect, glow, impact stars, slash effect, motion lines, shadow, ground, dust, text, numbers or grid lines.

HAIR: the silver-white hair keeps exactly the same length, shape and color in every cell. No black hair anywhere.
```


## 6. Chân dung thoại

Đính kèm: `raw_sprites/vuong_lam_bach_phat_dung.png` (ảnh số 1 vừa vẽ)
Lưu thành: `raw_sprites/vuong_lam_bach_phat_chan_dung.png`

```text
Bust portrait of the character in the reference image, three-quarter view facing right, head and shoulders, long loose pure silver-white hair with cool light-gray shadows, reaching past the shoulders (dark eyebrows and dark eyes), cold calm eyes, no headband, dark ash-grey robe with deep blood-red collar trim. Same hand-drawn anime style. 1024x1024, one flat pure white #FFFFFF background, no text, no frame.
```


Vẽ xong báo Claude gắn vào game.
