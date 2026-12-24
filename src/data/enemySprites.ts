/**
 * @file Ảnh vẽ của quái và boss, thay cho hình pixel trong enemyArt.ts: ảnh nào, to bao nhiêu, ô nào là dáng nào.
 * `enemyArt` tải ảnh, `enemyPose` chọn ô theo trạng thái. Ảnh tạo bằng `npm run sprites:enemy`.
 */
import type { EnemyId } from './enemies';

/** Số thứ tự ô của từng dáng, đếm từ 0, từ trái sang phải rồi xuống hàng. */
export interface SpritePoses {
  walk: readonly number[];
  /** Thu mình lấy đà cho cú lao. */
  windup: number;
  dash: number;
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
  /** Cạnh của một ô ngoài sân, theo đơn vị world. */
  size: number;
  /** Tâm người và bàn chân trong ô, 0..1 từ góc dưới bên trái. */
  pivotX: number;
  pivotY: number;
  /** Nhân với độ nghiêng của tư thế. Ảnh đã vẽ sẵn dáng chúi thì để nhỏ hơn 1. */
  sway: number;
  /** Nhân với ánh đỏ lúc lấy đà và nổi giận. Đậm quá thì mất nét vẽ. */
  redGlow: number;
  poses: SpritePoses;
  /** Dáng từ lúc nổi giận. Bỏ trống thì dùng `poses`. */
  enraged?: SpritePoses;
}

/** Quái không có trong này, hoặc ảnh không tải được, thì giữ hình pixel. */
export const ENEMY_SPRITES: Readonly<Partial<Record<EnemyId, EnemySprite>>> = {
  cuu_u_yeu_vuong: {
    image: '/assets/enemies/cuu_u_yeu_vuong.webp',
    columns: 4,
    rows: 4,
    size: 4.1,
    pivotX: 0.55,
    pivotY: 0.03,
    sway: 0.4,
    redGlow: 0.45,
    poses: { walk: [0, 1, 2, 3], windup: 4, dash: 5, cast: 6, stun: 7, roar: 6 },
    // Ô 15 bỏ trống. Ô 14 đang há miệng, hai tay giơ cao, nên dùng luôn làm dáng gầm.
    enraged: { walk: [8, 9, 10, 11], windup: 12, dash: 13, cast: 14, stun: 12, roar: 14 },
  },
};
