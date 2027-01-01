# Lời nhắc vẽ mọi icon còn đang là hình tạm

Rà ngày 2027-01-01. Kỹ năng, thẻ, vật phẩm, trang bị và Huyền Tinh đã đủ ảnh. Còn đang vẽ bằng code: linh dược và đan của luyện đan, cuộn đan phương, ấn Cực Cảnh, ấn Truy nã, ấn thử thách. Vẽ xong lưu đúng tên vào `raw_sprites/` rồi báo Claude gắn vào game.

## 1. Linh dược và đan (một tấm) → `raw_sprites/alchemy_icons.png`

```text
A sprite sheet of 10 game item icons in a strict 5 columns x 2 rows grid of equal square cells (2560x1024 px), pure flat magenta #ff00ff background, xianxia cultivation fantasy style, hand-painted 2D with clean bold dark outlines, soft light from the top left, each item centered in its cell with clear empty space around it, readable at 40 px, no characters, no hands, no text, no numbers, no frames, no grid lines, no shadows on the background. Top row, four spirit herbs and one pill: (1) blood ginseng, a forked deep red root with a few leaves and a red berry; (2) frostheart grass, pale ice-blue blades with frost crystals; (3) netherbloom, a dark violet lotus-like flower with faint ghostly wisps; (4) crimson sun fruit, a glowing orange-gold fruit on a short twig; (5) rejuvenation pill, a glossy coral-red round pill with a swirl pattern. Bottom row, five pills, each a glossy round pill with its own engraved pattern and faint aura: (6) sky-blue with a calm water ripple; (7) fiery vermilion with jagged flame veins; (8) gold with a hexagonal armor pattern; (9) jade-green with a feather swirl; (10) luminous violet with a taiji symbol and a thin golden ring, clearly the grandest of all.
```

## 2. Ấn Cực Cảnh (bốn ảnh riêng, mỗi ảnh 1024x1024)

Bốn lớp chồng lên nhau trong game nên phải cùng tâm, cùng cỡ. Vẽ ảnh 2a trước, rồi gửi kèm nó làm tham chiếu cho ba ảnh sau. Khối chung, dán trước mỗi lời nhắc:

```text
Game UI emblem for a forbidden killing-intent technique in a xianxia cultivation game, hand-painted 2D with clean bold dark outlines, palette of black iron, dried-blood crimson and a little tarnished gold, perfectly circular and perfectly centered, seen straight from the front, readable at 100 px. Pure flat #00ff00 green background, no text, no numbers, no characters, no drop shadow.
```

- 2a, vành ấn → `raw_sprites/cuc_canh_vanh.png`:

```text
Only an ornate octagonal-round frame ring: black forged iron with eight sharp demon-fang studs, crimson inlaid runes and thin gold edges. The ring occupies 90% of the canvas. The inside of the ring, 62% of the canvas width, is completely empty flat #00ff00 green.
```

- 2b, mắt đang ngủ → `raw_sprites/cuc_canh_mat_toi.png`:

```text
Only a round disc filling 62% of the canvas width, same center as the reference ring: near-black obsidian with faint dried-blood cracks and a half-closed demonic eye in dim dark red. No outer frame.
```

- 2c, huyết nhãn đã mở → `raw_sprites/cuc_canh_mat_mo.png`:

```text
Only a round disc filling 62% of the canvas width, same center as the reference ring: a wide-open demonic blood eye with a vertical slit pupil, glowing scarlet iris, swirling blood-red energy and bright hot highlights. No outer frame.
```

- 2d, lửa sát khí → `raw_sprites/cuc_canh_lua.png` (nền đen để tách lửa mượt hơn):

```text
Only a ring of violent crimson and black flames licking outward, rising mostly upward, around an empty circular center that is 62% of the canvas width. Pure flat black #000000 background instead of green, no frame, no eye.
```

- Chữ "Tử" khi tung sét (không bắt buộc) → `raw_sprites/cuc_canh_tu.png`. Công cụ hay viết sai dấu, sai thì cứ giữ chữ hiện tại:

```text
One single Vietnamese word "Tử" (letter T, letter u with horn and hook above: ử) written in fierce xianxia brush calligraphy, thick crimson ink with black core, dry-brush splatters and thin lightning cracks, centered, 1536x1024, pure flat #00ff00 green background, nothing else.
```

## 3. Đan phương, Truy nã, thử thách (một tấm) → `raw_sprites/misc_icons.png`

```text
A sprite sheet of 4 game UI icons in a strict 4 columns x 1 row grid of equal square cells (2048x512 px), pure flat magenta #ff00ff background, xianxia cultivation fantasy style, hand-painted 2D with clean bold dark outlines, soft light from the top left, each centered in its cell with clear empty space around it, readable at 40 px, no characters, no hands, no text, no letters, no numbers, no grid lines, no shadows on the background. (1) an ancient alchemy recipe scroll, half unrolled, aged paper with a drawing of a pill furnace, jade roller ends and a red tassel; (2) a clan hunting warrant token: a black iron tablet shaped like a shield with a snarling beast head, crossed blades behind it and a torn blood-red ribbon; (3) an unfinished achievement seal: an octagonal medallion of plain dull grey stone with a faint carved eight-pointed star; (4) the same octagonal medallion completed: polished jade and bright gold, the eight-pointed star glowing, with a thin halo.
```

Hình Vương Lâm tóc bạc không phải icon, lời nhắc ở `create-bach-phat.md`.
