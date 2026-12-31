/**
 * @file Ảnh vẽ của quái và boss, thay cho hình pixel trong enemyArt.ts: ảnh nào, to bao nhiêu, ô nào là dáng nào.
 * `enemyArt` tải ảnh, `enemyPose` chọn ô theo trạng thái. Bóng Tâm ma mượn ảnh nhân vật rồi nhuộm tối (`shade`, `rim`). Ảnh tạo bằng `npm run sprites:enemy` (bảng 4x4) hoặc `npm run sprites:poses` (ghép từ nhiều ảnh).
 */
import type { EnemyLook } from './champions';
import type { SpecialKind } from './enemies';

/** Ba ô của một đòn: lúc lấy đà, lúc đang ra đòn, và một nhịp ngắn sau khi đòn xong (bỏ trống thì đi tiếp ngay). */
export interface MovePoses {
  windup: number;
  active: number;
  after?: number;
}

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
  /** Lúc bỏ chạy, cho con có `flees`. Bỏ trống thì dùng `stun`. */
  flee?: number;
  /** Cho con có `ridesSword`: đứng trên kiếm lúc bay xuống và bỏ chạy, rồi nhảy khỏi kiếm khi gần chạm đất. */
  ride?: number;
  leap?: number;
  /** Nửa đầu tiếng gầm, lúc xé trấn phù. */
  tear?: number;
  /** Đòn `greatSword`: giơ tay gọi kiếm và bổ xuống. Bỏ trống thì dùng `cast`. */
  raise?: number;
  cleave?: number;
  /** Đòn `boneWhip` lúc đang quét, và đòn `soulDrain` lúc đang hút. Bỏ trống thì dùng `cast`. */
  sweep?: number;
  devour?: number;
  /** Đòn `soulMaw` (hút), `soulRing` (nhả), `burrow`: chúi đầu đào và vọt lên. Bỏ trống thì dùng `cast`. */
  inhale?: number;
  spit?: number;
  dig?: number;
  emerge?: number;
  /** Lúc bị hạ. Bỏ trống thì dùng `stun`. */
  fallen?: number;
  /** Dáng riêng theo kiểu đòn, thay cho các luật chung ở trên. */
  moves?: Readonly<Partial<Record<SpecialKind, MovePoses>>>;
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
  /** Dáng từ lúc nhập thể, tức giai đoạn có `miasma`. */
  possessed?: SpritePoses;
  /** Các ô đã vẽ sẵn yêu khí, để quầng vẽ bằng code nhạt đi. */
  glowing?: readonly number[];
}

/** Yêu Lang và Huyết Lang Vương vẽ cùng tám dáng. Choáng thì thu mình, vồ xong cũng thu mình rồi mới chạy tiếp. */
const WOLF_POSES: SpritePoses = { walk: [0, 1, 2, 3, 4, 5], stand: [6, 7, 8, 9], windup: 10, dash: 11, land: 10, cast: 10, stun: 10, roar: 10 };

/** Đệ tử và khôi lỗi vẽ cùng tám dáng: đi, thở, thu mình, đâm, vận chiêu, choáng. */
const HUMAN_POSES: SpritePoses = { walk: [0, 1, 2, 3], stand: [4, 5, 6, 7], windup: 8, dash: 9, cast: 10, stun: 11, roar: 10 };

/** Một ảnh quái Chương 2: 12 khung cùng thứ tự HUMAN_POSES (ô 8 tới 11 là bốn dáng ra đòn và choáng). */
function mob(id: string, size: number, moves?: SpritePoses['moves'], extra?: Partial<SpritePoses>): EnemySprite {
  return { image: `/assets/enemies/${id}.webp`, columns: 4, rows: 3, size, pivotX: 0.5, pivotY: 0.03, sway: 0.3, redGlow: 0.55, poses: { ...HUMAN_POSES, ...extra, moves } };
}

/** Quăng vũ khí hoặc bắn: ô 8 lấy đà, ô 9 tung ra. */
const THROW: MovePoses = { windup: 8, active: 9, after: 9 };

/**
 * Quái không có trong này, hoặc ảnh không tải được, thì giữ hình pixel. Tinh anh cũng khai báo ở đây bằng mã của nó,
 * và `size` là cỡ trước khi nhân với `size` trong champions.json.
 */
const DRAWN_SPRITES: Readonly<Partial<Record<EnemyLook, EnemySprite>>> = {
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
  // Đệ tử ngoại môn; Đệ tử chấp pháp mượn ảnh này rồi phóng to theo `size` trong champions.json.
  de_tu: {
    image: '/assets/enemies/de_tu.webp',
    columns: 4,
    rows: 3,
    size: 3,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.3,
    redGlow: 0.55,
    poses: HUMAN_POSES,
  },
  khoi_loi: {
    image: '/assets/enemies/khoi_loi.webp',
    columns: 4,
    rows: 3,
    size: 2.3,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.3,
    redGlow: 0.55,
    poses: HUMAN_POSES,
  },
  // Khôi lỗi nỏ và Đệ tử phù lục tạm mượn ảnh khôi lỗi gỗ và đệ tử rồi nhuộm màu. Có ảnh riêng (.prompt/create-quai-xa-chuong1.md)
  // thì đổi `image` và bỏ `shade`.
  no_khoi: {
    image: '/assets/enemies/khoi_loi.webp',
    columns: 4,
    rows: 3,
    size: 2.1,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.3,
    redGlow: 0.55,
    shade: 0x8fc4ff,
    poses: HUMAN_POSES,
  },
  phu_de_tu: {
    image: '/assets/enemies/de_tu.webp',
    columns: 4,
    rows: 3,
    size: 3,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.3,
    redGlow: 0.55,
    shade: 0xff9c6a,
    poses: HUMAN_POSES,
  },
  // Quái Chương 2 (.prompt/create-quai-chuong2.md). Gia tướng dùng luật chung: đâm thương là lấy đà và lao, tung lưới là vận chiêu.
  hon_no: mob('hon_no', 2.4, { bolt: THROW }),
  tan_tu_cuop: mob('tan_tu_cuop', 2.75, { bolt: THROW }),
  gia_tuong: mob('gia_tuong', 3.1),
  // Xoè bùa, giơ hai ngón giữ trận, rồi vẩy bùa khi trận nổ.
  phu_su: mob('phu_su', 3, { talismans: { windup: 8, active: 10, after: 9 } }),
  // Bắn xong loạt tên thì lắp lại nỏ.
  no_thu: mob('no_thu', 2.75, { bolt: { windup: 8, active: 9, after: 10 } }),
  thiet_khoi: mob('thiet_khoi', 3.4, { bolt: THROW }),
  // Đáp xuống là phồng túi độc.
  chuong_thiem: mob('chuong_thiem', 3, undefined, { land: 10 }),
  // Lặn vào sương, hiện ra cuộn mình, rồi quất.
  vu_xa: mob('vu_xa', 2.8, { blink: { windup: 10, active: 8, after: 9 } }),
  oan_hoa: mob('oan_hoa', 1.7, { swoop: { windup: 8, active: 9, after: 10 } }),
  cot_ma: mob('cot_ma', 4.1, { spikes: THROW }),
  huyet_lang: { ...mob('huyet_lang', 2.7), pivotY: 0.04, sway: 0.25, redGlow: 0.6, poses: WOLF_POSES },
  // Cả toả phi kiếm lẫn mưa kiếm đều dùng dáng chỉ kiếm. Gục đầu chống kiếm lúc choáng, ôm ngực quay đi lúc bỏ chạy.
  trieu_khoi: {
    image: '/assets/enemies/trieu_khoi.webp',
    columns: 4,
    rows: 7,
    size: 4.4,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.3,
    redGlow: 0.2,
    poses: { walk: [0, 1, 2, 3, 4, 5, 6, 7], stand: [8, 9, 10, 11], windup: 12, dash: 13, cast: 15, stun: 16, roar: 17, flee: 18, ride: 19, leap: 20 },
    // Nhập thể: đi vẫn dùng ảnh cũ, còn đứng, gầm, bổ cự kiếm và kiệt sức có hình riêng.
    possessed: {
      walk: [0, 1, 2, 3, 4, 5, 6, 7], stand: [23], windup: 12, dash: 13, cast: 15, stun: 26, roar: 22, tear: 21, raise: 24, cleave: 25,
      flee: 18, ride: 19, leap: 20,
    },
    glowing: [21, 22, 23],
  },
  // Vung roi ra sau là lấy đà, quất ngang là `sweep`, dang tay hút hồn là `devour`, quỳ gối lúc bị hạ.
  dang_le: {
    image: '/assets/enemies/dang_le.webp',
    columns: 4,
    rows: 5,
    size: 3.7,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.3,
    redGlow: 0.2,
    poses: { walk: [0, 1, 2, 3, 4, 5, 6, 7], stand: [8, 9, 10, 11], windup: 12, dash: 13, sweep: 14, cast: 15, devour: 16, roar: 17, stun: 18, fallen: 19 },
    glowing: [16, 17],
  },
  // Lơ lửng, giơ tay gọi Cửu U Chưởng rồi ấn xuống, cầm phiên quét, bắt quyết, gầm, ôm mặt khi choáng, chỉ tay tung xích.
  dang_hoa_nguyen: {
    image: '/assets/enemies/dang_hoa_nguyen.webp',
    columns: 4,
    rows: 5,
    size: 4.4,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.2,
    redGlow: 0.2,
    poses: {
      walk: [0, 1, 2, 3, 4, 5, 6, 7], stand: [8, 9, 10, 11], windup: 12, dash: 13, cast: 15, sweep: 14, roar: 16, stun: 17, fallen: 17,
      moves: {
        ghostPalm: { windup: 12, active: 13 }, bannerSweep: { windup: 14, active: 14 }, soulRing: { windup: 15, active: 15 },
        stoneSpikes: { windup: 18, active: 18 }, skyDevour: { windup: 12, active: 12 }, soulBanner: { windup: 16, active: 19 },
      },
    },
  },
  // Há miệng hút, ngóc đầu nhả hồn, chúi đầu đào xuống và chồm lên khi trồi khỏi đất.
  thon_hon_thu: {
    image: '/assets/enemies/thon_hon_thu.webp',
    columns: 4,
    rows: 5,
    size: 6,
    pivotX: 0.5,
    pivotY: 0.03,
    sway: 0.2,
    redGlow: 0.25,
    poses: { walk: [0, 1, 2, 3, 4, 5, 6, 7], stand: [8, 9, 10, 11], windup: 12, dash: 13, inhale: 14, spit: 15, dig: 16, cast: 15, roar: 17, stun: 18, emerge: 19 },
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


export const ENEMY_SPRITES: Readonly<Partial<Record<EnemyLook, EnemySprite>>> = {
  ...DRAWN_SPRITES,
};
