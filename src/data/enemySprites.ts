/**
 * @file Ảnh vẽ của quái và boss, thay cho hình pixel trong enemyArt.ts: ảnh nào, to bao nhiêu, ô nào là dáng nào.
 * `enemyArt` tải ảnh, `enemyPose` chọn ô theo trạng thái. Bóng Tâm ma mượn ảnh nhân vật rồi nhuộm tối (`shade`, `rim`). Ảnh tạo bằng `npm run sprites:enemy` (bảng 4x4) hoặc `npm run sprites:poses` (ghép từ nhiều ảnh).
 */
import type { EnemyLook } from './champions';

/** Số thứ tự ô của từng dáng, đếm từ 0, từ trái sang phải rồi xuống hàng. */
export interface SpritePoses {
  walk: readonly number[];
  /** Nhịp thở lúc đứng yên. Bỏ trống thì đứng ở ô đi đầu tiên. */
  stand?: readonly number[];
  /** Thu mình lấy đà cho cú lao. */
  windup: number;
  dash: number;
  /** Dậm đất: vươn người lên trước khi dậm. Bỏ trống thì dùng `cast`. */
  rear?: number;
  /** Vừa đáp xuống sau cú lao hoặc cú dậm, giữ trong `LANDING_TIME`. Bỏ trống thì đi tiếp ngay. */
  land?: number;
  /** Vận chiêu tại chỗ: toả đạn, Huyết Trận. */
  cast: number;
  /** Choáng, và lúc chết. */
  stun: number;
  roar: number;
}

export interface EnemySprite {
  /** Đường dẫn trong `public/`. */
  image: string;
  columns: number;
  rows: number;
  /** Bề ngang của một ô ngoài sân, theo đơn vị world. Bề cao theo đúng tỉ lệ của ảnh. */
  size: number;
  /** Tâm người và bàn chân trong ô, 0..1 từ góc dưới bên trái. */
  pivotX: number;
  pivotY: number;
  /** Nhân với độ nghiêng của tư thế. Ảnh đã vẽ sẵn dáng chúi thì để nhỏ hơn 1. */
  sway: number;
  /** Nhân với ánh đỏ lúc lấy đà và nổi giận. Đậm quá thì mất nét vẽ. */
  redGlow: number;
  /** Nhuộm cả hình bằng màu này, như cái bóng của một nhân vật. Bỏ trống là giữ màu vẽ. */
  shade?: number;
  /** Viền sáng quanh hình màu này, để hình nhuộm tối vẫn nổi trên nền. */
  rim?: number;
  poses: SpritePoses;
  /** Dáng từ lúc nổi giận. Bỏ trống thì dùng `poses`. */
  enraged?: SpritePoses;
}

/** Yêu Lang và Huyết Lang Vương vẽ cùng tám dáng. Choáng thì thu mình, vồ xong cũng thu mình rồi mới chạy tiếp. */
const WOLF_POSES: SpritePoses = { walk: [0, 1, 2, 3, 4, 5], stand: [6, 7, 8, 9], windup: 10, dash: 11, land: 10, cast: 10, stun: 10, roar: 10 };

/**
 * Quái không có trong này, hoặc ảnh không tải được, thì giữ hình pixel. Tinh anh cũng khai báo ở đây bằng mã của nó,
 * và `size` là cỡ trước khi nhân với `size` trong champions.json.
 */
export const ENEMY_SPRITES: Readonly<Partial<Record<EnemyLook, EnemySprite>>> = {
  yeu_lang: {
    image: '/assets/enemies/yeu_lang.webp',
    columns: 4,
    rows: 3,
    size: 2.45,
    pivotX: 0.5,
    pivotY: 0.04,
    sway: 0.25,
    redGlow: 0.6,
    poses: WOLF_POSES,
  },
  // Huyết Lang Vương. `size` trong champions.json phóng to thêm.
  lang_vuong: {
    image: '/assets/enemies/huyet_lang_vuong.webp',
    columns: 4,
    rows: 3,
    size: 2.2,
    pivotX: 0.5,
    pivotY: 0.04,
    sway: 0.25,
    redGlow: 0.6,
    poses: WOLF_POSES,
  },
  // Tâm Ma là bóng đen của Vương Lâm: mượn sprite sheet Phàm Nhân rồi nhuộm tối.
  tam_ma: {
    image: '/assets/characters/vuong_lam_pham_nhan/spritesheet.png',
    columns: 4,
    rows: 10,
    size: 2.7,
    pivotX: 0.539,
    pivotY: 0.055,
    sway: 0.3,
    redGlow: 0.45,
    shade: 0x3d2a5c,
    rim: 0xa77bff,
    poses: { walk: [0, 1, 2, 3, 4, 5, 6, 7], stand: [8, 9, 10, 11, 12, 13, 14, 15], windup: 16, dash: 18, rear: 17, land: 20, cast: 35, stun: 31, roar: 36 },
  },
  yeu_lang_vuong: {
    image: '/assets/enemies/yeu_lang_vuong.webp',
    columns: 4,
    rows: 4,
    size: 5.6,
    pivotX: 0.5,
    pivotY: 0.04,
    sway: 0.25,
    redGlow: 0.45,
    // Lúc nổi giận vẫn dùng bộ này, chỉ thêm ánh đỏ và lửa quanh người.
    poses: { walk: [0, 1, 2, 3, 4, 5], stand: [6, 7, 8, 9], windup: 10, dash: 11, rear: 12, land: 13, cast: 14, stun: 15, roar: 14 },
  },
  cuu_u_yeu_vuong: {
    image: '/assets/enemies/cuu_u_yeu_vuong.webp',
    columns: 4,
    rows: 8,
    size: 4.1,
    pivotX: 0.55,
    pivotY: 0.03,
    sway: 0.4,
    redGlow: 0.45,
    poses: { walk: [0, 1, 2, 3, 4, 5, 6, 7], stand: [16, 17, 18, 19], windup: 24, dash: 25, cast: 26, stun: 27, roar: 26 },
    // Ô 31 bỏ trống. Ô 30 đang há miệng, hai tay giơ cao, nên dùng luôn làm dáng gầm.
    enraged: { walk: [8, 9, 10, 11, 12, 13, 14, 15], stand: [20, 21, 22, 23], windup: 28, dash: 29, cast: 30, stun: 28, roar: 30 },
  },
  // Trong trận `SerpentDragon` vẽ cả con. Ảnh cái đầu này cho bảng Chọn Ải, và để thay thế nếu hình rồng không tải được.
  thanh_moc_giao_long: {
    image: '/assets/enemies/thanh_moc_giao_long/head.webp',
    columns: 1,
    rows: 1,
    size: 3,
    pivotX: 0.5,
    pivotY: -0.1,
    sway: 0.4,
    redGlow: 0.6,
    poses: { walk: [0], windup: 0, dash: 0, cast: 0, stun: 0, roar: 0 },
  },
};
