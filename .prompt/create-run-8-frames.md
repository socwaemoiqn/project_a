Đính kèm hai ảnh: ảnh nhân vật chuẩn (đứng, thấy đủ trang phục, thêm hình đầu và ngực góc 3/4) và `run-8-frames-poses.png` trong thư mục này. Phần CHARACTER dưới đây viết cho Vương Lâm bản Phàm Nhân, đổi theo nhân vật. Ghép vào game bằng `npm run sprites:actions`, ảnh kết quả lưu thành `raw_sprites/<nhân vật>_chay.png`.

---

Image 1 is the character. Image 2 is a pose guide with 8 numbered run poses.
Draw the character from Image 1 in the 8 poses of Image 2, as one game sprite sheet.

LAYOUT: wide 16:9 image, 4 columns x 2 rows, 8 equal cells, same order as Image 2. One full-body character per cell, centered, same size in every cell, with clear empty space around it. Nothing touches or crosses a cell edge.

POSES: copy each pose of Image 2 exactly. All 8 poses are different. Red = the arm and leg nearest the viewer. Blue = the arm and leg farthest away. In the top row the near leg lands in front, in the bottom row the far leg lands in front. Do not copy the mannequin's colors, numbers or ground lines.

CHARACTER: exactly the same boy in all 8 cells: same face, messy black hair, cream headband with its tails flying behind, grey-brown patched tunic with blue-grey collar, cloth sash, grey-blue cropped trousers, wrapped wrists, sandals. Same head-to-body proportions as Image 1. Body in three-quarter view, running to the RIGHT in every cell.
The near hand holds the iron sword pointing BACKWARD, behind the body. The blade never crosses the legs or torso. The far arm holds the round wooden shield in front. Sword length and shield size never change.

STYLE: same hand-drawn anime cel shading as Image 1, clean dark brown outlines of even thickness, two flat tones per color, muted earthy colors. The sprite is shown very small in the game, so keep big clear shapes, few folds, and a clear gap between the two legs. Soft, even front light, with no strong light from the left or right.

BACKGROUND: one flat pure green #00FF00 everywhere, including between the legs and arms. No shadow, ground, dust, motion lines, glow, text, numbers or grid lines.
