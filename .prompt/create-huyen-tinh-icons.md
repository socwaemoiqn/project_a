# Lời nhắc vẽ icon Huyền Tinh (10 cấp)

Cấp sau phải hoành tráng hơn cấp trước: viên to hơn, nhiều mũi tinh thể hơn, có thêm đế, vòng và hào quang. Màu từng cấp trùng `CRYSTAL_COLORS` trong `src/data/crystalColors.ts`.

## Một câu cho cả 10 icon (dùng cái này)

```text
A sprite sheet of 10 game item icons in a strict 5 columns x 2 rows grid of equal square cells (2560x1024 px), pure flat #00ff00 green background, xianxia cultivation fantasy style, hand-painted 2D with clean bold dark outlines, faceted glowing spirit crystals, each centered in its cell with clear empty space around it, readable at 40 px, no characters, no hands, no text, no numbers, no frames, no grid lines, no shadows on the background. The ten crystals form one upgrade ladder read left to right, top row then bottom row, and each one is clearly grander than the one before: (1) a small rough cloudy grey-white shard, small in its cell; (2) a slightly larger pale mint crystal with two facets chipped clean; (3) a teal hexagonal crystal with one small side shard; (4) a sky-blue crystal with two side shards and a faint inner light; (5) a royal-blue crystal cluster of three points on a small bronze base; (6) a violet crystal cluster on a carved silver base with a glowing rune inside; (7) a magenta crystal held by golden claw mounts, small floating fragments around it; (8) a rose-red crystal with a golden ring orbiting it and bright inner fire; (9) a blazing orange crystal on an ornate golden lotus throne with two rings and floating shards; (10) a radiant gold crystal, the largest of all, on a dragon-carved golden throne with a halo, sunburst rays, orbiting shards and two coiling tiny golden dragons. Nothing green on the crystals except the teal and mint ones, whose green stays muted and bluish.
```

Lưu ảnh thành `raw_sprites/crystal_icons.png`. Nền xanh lá dễ ăn vào viên cấp 2 và 3; nếu công cụ xuất được nền trong suốt thì dùng nền trong suốt.

## Vẽ lại từng viên

Dán khối phong cách rồi thêm dòng của viên đó (lấy trong câu trên), ảnh 1024x1024, tên `crystal_1.png` tới `crystal_10.png`.

```text
Game item icon, xianxia cultivation fantasy, hand-painted 2D with a clean bold dark outline, a faceted spirit crystal centered on the canvas, soft light from the top left, readable at 40 px. Transparent background. No character, no hands, no text, no numbers, no frame, no UI, no ground shadow.
```

## Ghép vào game

```
uv run --with pillow python scripts/build-crystal-icons.py raw_sprites/crystal_icons.png
```

Lệnh này xuất `public/assets/icons/crystal_1.webp` tới `crystal_10.webp`. Sau đó đổi `HAS_CRYSTAL_ART` thành `true` trong `src/data/crystalColors.ts`.
