/**
 * @file Đường dẫn ảnh icon vẽ. UI (`ArtIcon`) và vật phẩm trên sân (`ItemSystem`) dùng chung.
 * Ảnh 256x256 ở public/assets/icons/, tên file trùng mã trong code. Danh sách đã có và còn thiếu: docs/icons.md (`npm run check:icons`).
 */

/** Hình chiêu Q theo skin: thường và bản đủ ngũ hành. */
export const Q_ICONS = { fist: ['slam', 'fiveFist'], banner: ['banner', 'fiveBanner'], frostSword: ['frostSword', 'fiveSword'] } as const;

/** `BASE_URL` để đường dẫn đúng cả khi game nằm trong thư mục con trên host. */
export const iconUrl = (name: string): string => `${import.meta.env.BASE_URL}assets/icons/${name}.webp`;
