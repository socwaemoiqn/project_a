# Lời nhắc vẽ thẻ nhiệm vụ treo thưởng (3 thẻ)

Mỗi loại việc săn một tranh đứng cho tấm bia trên Bảng treo thưởng (`BountyDialog`). Vẽ mỗi thẻ một ảnh.

## Cách dùng

- Khổ đứng 3:4, ít nhất 768 x 1024 px, PNG hoặc JPG, không cần nền trong suốt.
- Dán **khối phong cách chung** rồi dán tiếp **một đoạn** của thẻ đó.
- Lưu vào `raw_sprites/` đúng tên file. Nên vẽ `bounty_hunt.png` trước, rồi đính kèm làm ảnh mẫu cho hai thẻ còn lại để đồng nhất nét và màu.
- Phần dưới của tranh phải tối và ít chi tiết, vì game đặt tên việc, thanh tiến độ và phần thưởng đè lên đó.

## Khối phong cách chung

```text
Vertical bounty card illustration for a xianxia cultivation game (Chinese immortal fantasy), 3:4 portrait, hand-painted 2D
with soft cel shading and confident ink-like outlines, dramatic single warm light against a deep jade-green and teal night
atmosphere, muted gold accents, thin drifting mist. The main subject sits in the upper two thirds, centered, with a strong
readable silhouette. The bottom third is dark, calm and nearly empty so interface text can be placed over it.
No text, no letters, no numbers, no frame, no border, no UI, no watermark, no logo.
```

## Diệt yêu (`bounty_hunt.png`)

```text
A pack of demon beasts seen at night on a misty mountain path: a huge horned wolf demon in front, glowing amber eyes,
bared fangs, smaller shadow beasts behind it, faint dark purple demonic qi rising around them, broken stone lanterns.
A talisman paper drifts across the foreground.
```

## Trảm tinh anh (`bounty_champions.png`)

```text
A towering demon general in cracked black armor with a horned skull mask, holding a massive cleaver, crimson aura,
standing over shattered ground. Two cultivator flying swords cross in front of him, gleaming pale blue, ready to strike.
```

## Trấn một phương (`bounty_victory.png`)

```text
A tall war banner of deep red cloth with a plain golden cloud emblem, planted on a carved stone seal at the summit of a
cliff, overlooking a river valley with a small cultivator market town and lantern lights below. Dawn light breaking behind
the mountains, a lone cultivator seen from behind beside the banner.
```

## Sau khi có ảnh

Xoá dấu của công cụ vẽ bằng `scripts/erase-mark.mjs`, rồi `node scripts/build-story-art.mjs bounty <ảnh> <hunt|champions|victory>`. Ra `public/assets/bounties/`, bảng treo thưởng tự dùng.
