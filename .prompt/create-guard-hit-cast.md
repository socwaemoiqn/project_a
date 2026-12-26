Đính kèm hai ảnh theo thứ tự: ảnh nhân vật chuẩn (một dáng đứng và một dáng chém đã duyệt) và `guard-hit-cast-poses.png` trong thư mục này. Phần CHARACTER viết cho Vương Lâm bản Phàm Nhân, đổi theo nhân vật. Lưu ảnh kết quả thành `raw_sprites/<nhân vật>_do_trung_chieu.png` rồi ghép bằng `npm run sprites:actions`. Ô 8 chỉ để giữ mạch động tác: Gemini hay đóng dấu mờ lên đó, nên game dùng khung chém thấp nhất thay vào.

---

Image 1 shows the character twice (standing and slashing). Both are the same boy. Match these drawings exactly for proportions, line thickness, colors and shading.
Image 2 is a pose guide with 8 numbered poses: pose 1 is blocking, poses 2 and 3 are getting hit, poses 4 to 8 are one powerful sword technique.
Draw the character from Image 1 in the 8 poses of Image 2, as one game sprite sheet.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, same order and same position inside each cell as Image 2. One full-body character per cell, same scale in every cell. The whole sword stays inside its cell, with empty space around it. Nothing touches or crosses a cell edge.

POSES: copy each pose of Image 2 exactly. Red = the arm and leg nearest the viewer. Blue = the arm and leg farthest away. The near leg is always behind, the far leg is always in front. Both feet stay planted on exactly the same spot in all 8 cells. Do not copy the mannequin's colors, numbers or ground lines.
1: solid guard, knees bent, shield raised in front of chin and chest, eyes looking over the shield, sword low behind him. 2: struck hard, body thrown backward, eyes shut tight, teeth clenched, arms flung out. 3: catching his balance, one eye open, still in pain. 4: sweeping the sword up in front of him. 5: sword held upright in front of him, focused eyes, mouth closed. 6: sword upright and raised higher, body stretched tall. 7: sword pulled back high behind his head, body leaning back, shouting. 8: very deep forward lunge, sword driven down toward the ground in front of him, shouting.

CHARACTER: exactly the same boy in all 8 cells: same face, messy black hair, cream headband, grey-brown patched tunic with blue-grey collar, cloth sash, grey-blue cropped trousers with knee patches, wrapped wrists, sandals. Body in three-quarter view, facing RIGHT in every cell.
The near hand always holds the iron sword, the far arm always holds the round wooden shield. Sword length and shield size never change. The blade never crosses his face, legs or torso.

STYLE: hand-drawn anime cel shading, clean dark brown outlines of even thickness, two flat tones per color, muted earthy colors. The sprite is shown very small in the game, so keep big clear shapes and few folds. Soft, even front light, with no strong light from the left or right.

BACKGROUND: one flat pure green #00FF00 everywhere, including between the legs and arms. No magic effect, glow, impact stars, slash effect, motion lines, shadow, ground, dust, text, numbers or grid lines.
