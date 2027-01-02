# Lời nhắc vẽ icon cho thẻ Cơ Duyên và tu vi mới

Viết ngày 2027-01-02 (bản 0.230.0). Đã vẽ và gắn vào game ở 0.230.1; giữ lại lời nhắc để vẽ lại khi cần. Cắt bằng `scripts/build-item-icons.py co_duyen_tu_vi_icons`.

## Một tấm bảy icon → `raw_sprites/co_duyen_tu_vi_icons.png`

Lưới 4 cột x 2 hàng, ô cuối bỏ trống. Gửi kèm vài icon đang có trong `public/assets/icons/` (ví dụ `van_kiem.webp`, `co_thu.webp`, `damage.webp`) để công cụ vẽ theo đúng nét.

```text
A sprite sheet of game skill icons in a strict 4 columns x 2 rows grid of equal square cells (2048x1024 px), pure flat magenta #ff00ff background, xianxia cultivation fantasy style, hand-painted 2D with clean bold dark outlines, rich saturated colors, soft light from the top left, each icon centered in its cell with clear empty space around it, readable at 40 px, no text, no letters, no numbers, no frames, no grid lines, no shadows on the background. Match the style of the reference icons. Top row: (1) a heavy golden spearhead piercing and cracking a dark horned demon mask, red sparks; (2) a translucent golden dome of protective qi shaped like an octagonal talisman shield, a small cultivator silhouette inside, one incoming claw mark deflecting off it; (3) five small orbs of metal white-gold, wood green, water blue, fire red and earth amber linked in a pentagon by glowing threads, a bright burst where they meet in the center; (4) a raised paper talisman with a golden seal drawing down a twisting double helix lightning bolt, one strand gold and one strand magenta-violet, unlike ordinary blue lightning. Bottom row: (5) a ring of six jade-gold flying swords circling a still center, blades following the circle, with a faint dome of sword light; (6) a fierce crimson eye inside a heart-shaped flame with a thin sword-light slash across it; (7) a calm deep-cyan ocean of spiritual energy swirling into a luminous pearl, small wave crests; (8) empty, plain magenta.
```

Thứ tự và tên file khi cắt:

| Ô | File | Tên trong game |
| --- | --- | --- |
| 1 | `pha_dich.webp` | Phá Địch |
| 2 | `ho_the.webp` | Hộ Thể Cương Khí |
| 3 | `cong_minh.webp` | Ngũ Hành Cộng Minh |
| 4 | `loi_dan.webp` | Lôi Dẫn |
| 5 | `kiem_vuc.webp` | Kiếm Vực |
| 6 | `critChance.webp` | Sát Tâm Quyết |
| 7 | `spirit.webp` | Linh Hải Quyết |

Dị tượng Mưa Sét và Linh Triều dùng hình vẽ bằng code (`AnomalyBadge.tsx`), không cần ảnh.
