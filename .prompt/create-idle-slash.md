Đính kèm hai ảnh theo thứ tự: ảnh nhân vật chuẩn (đứng, thêm một dáng chạy đã duyệt để giữ đúng tỉ lệ và nét vẽ) và `idle-slash-poses.png` trong thư mục này. Phần CHARACTER viết cho Vương Lâm bản Phàm Nhân, đổi theo nhân vật. Lưu ảnh kết quả thành `raw_sprites/<nhân vật>_dung_chem.png` rồi ghép bằng `npm run sprites:actions`.

---

Image 1 shows the character twice (standing and running). Both are the same boy. Match the drawing on the RIGHT for proportions, line thickness, colors and shading.
Image 2 is a pose guide with 8 numbered poses: pose 1 is standing ready, poses 2 to 8 are one downward sword slash.
Draw the character from Image 1 in the 8 poses of Image 2, as one game sprite sheet.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, same order and same position inside each cell as Image 2. One full-body character per cell, same scale in every cell. The whole sword stays inside its cell, with empty space around it. Nothing touches or crosses a cell edge.

POSES: copy each pose of Image 2 exactly. Red = the arm and leg nearest the viewer. Blue = the arm and leg farthest away. The near leg is always behind, the far leg is always in front. In cells 2 to 8 both feet stay planted flat on exactly the same spot, only the body, arms and sword move. Do not copy the mannequin's colors, numbers or ground lines.
1: calm and alert, sword low behind him. 2: raising the sword behind his shoulder. 3: sword raised high behind his head, body leaning back. 4: the strike, arm reaching forward, blade pointing forward at shoulder height. 5: the blade cuts down in front. 6: lowest point, body leaning forward. 7: rising back up. 8: back to guard, sword low behind him.

CHARACTER: exactly the same boy in all 8 cells: same face, messy black hair, cream headband, grey-brown patched tunic with blue-grey collar, cloth sash, grey-blue cropped trousers, wrapped wrists, sandals. Body in three-quarter view, facing RIGHT in every cell. Mouth closed in cells 1, 2, 7 and 8, open in a short shout in cells 3 to 6.
The near hand always holds the iron sword, the far arm always holds the round wooden shield. Sword length and shield size never change. The blade never crosses his legs or torso.

STYLE: hand-drawn anime cel shading, clean dark brown outlines of even thickness, two flat tones per color, muted earthy colors. The sprite is shown very small in the game, so keep big clear shapes and few folds. Soft, even front light, with no strong light from the left or right.

BACKGROUND: one flat pure green #00FF00 everywhere, including between the legs and arms. No slash effect, motion lines, shadow, ground, dust, glow, text, numbers or grid lines.
