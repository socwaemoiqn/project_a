/**
 * @file Toàn bộ dữ liệu nhân vật có thể tinh chỉnh: preset, vũ khí, thời lượng animation, linh lực, lướt né và hình nộm.
 * Tốc độ chạy cơ bản lúc Ngưng Khí là `moveSpeed` của preset (4.2); mức Trúc Cơ ở `FOUNDATION_BASE_SPEED` trong foundation.ts phải khớp.
 * Engine đọc số từ đây và không hard-code cân bằng game, nên nhân vật mới chỉ cần thêm dưới dạng dữ liệu.
 * Dùng nhiều nhất ở `CharacterController`, `CharacterAnimator`, các rig và `TrainingDummy`.
 */

export type CharacterState = 'IDLE' | 'MOVE' | 'ATTACK' | 'BLOCK' | 'HIT' | 'CAST_SKILL';
export type CharacterSubState = 'NONE' | 'BLOCK_IMPACT';
/** Mọi thứ inspector có thể kích hoạt: tất cả trạng thái, cộng thêm sub-state của BLOCK. */
export type TriggerAction = CharacterState | 'BLOCK_IMPACT';
/** Các skin của nhân vật chính, đều dùng sprite sheet: `phamNhan` là Phàm Nhân, `bachBao` là Bạch Bào, `hacBao` là Hắc Bào. */
export type PresetId = 'phamNhan' | 'bachBao' | 'hacBao';

/** Số lớn hơn thắng. Một trạng thái chỉ bị ngắt bởi trạng thái có ưu tiên cao hơn hẳn. */
export const STATE_PRIORITY: Readonly<Record<CharacterState, number>> = {
  IDLE: 0,
  MOVE: 1,
  ATTACK: 2,
  BLOCK: 3,
  CAST_SKILL: 4,
  HIT: 5,
};

/** Thời lượng tính bằng giây; mốc frame là tỉ lệ 0..1 của thời lượng trạng thái. */
export const ANIMATION_TIMING = {
  attack: { duration: 0.35, hitFrame: 0.35 },
  blockImpact: { duration: 0.26 },
  hit: { duration: 0.36 },
  cast: { duration: 0.7, channelEnd: 0.55, releaseFrame: 0.62 },
  /** Thời gian không có đòn mới trước khi bộ đếm combo về 0. */
  comboWindow: 0.6,
  /** Thời gian ghi nhớ một lần nhấn tấn công/chiêu khi chưa thể thực hiện ngay. */
  inputBuffer: 0.25,
  hitFlash: 0.1,
} as const;

/** Khinh công: lướt một đoạn ngắn, xuyên qua quái. Dùng chung cho mọi nhân vật, thời gian tính bằng giây. */
export const DASH = {
  distance: 2.88,
  duration: 0.18,
  /** Bất tử tính từ lúc bắt đầu lướt. Dài hơn `duration` một chút để kịp đứng vững. */
  invulnerable: 0.28,
  cooldown: 1.8,
  /** Giữ phím thì lướt thêm tối đa chừng này phần của `distance`, cùng tốc độ. Thời gian bất tử dài thêm theo. */
  stretch: 0.5,
  /** Linh lực cần có và tiêu hao cho một cú lướt ngắn. Mỗi cú lướt cũng ngừng hồi linh lực trong `GUARD.regenDelay` giây. */
  cost: 35,
  /** Linh lực tốn thêm khi lướt hết phần kéo dài. Lướt thêm nửa chừng thì tốn theo tỉ lệ. */
  stretchCost: 15,
} as const;

/** Máu còn từ tỉ lệ này trở xuống thì màn hình hiện viền đỏ. */
export const LOW_HP_RATIO = 0.3;

/** Máu tự hồi mỗi giây trong trận, chung cho mọi nhân vật. Nhân với chỉ số `regen`. */
export const HP_REGEN = 0.2;

/** Linh lực, dùng cho trận hộ thân và lướt né, chung cho mọi nhân vật. Đỡ đến cạn thì trận vỡ và không đỡ được một lúc. */
export const GUARD = {
  /** Linh lực tối đa lúc chưa tu luyện. `regen` và `recoverAt` tính trên mức này rồi co giãn theo linh lực tối đa đang có; các giá là điểm cố định. */
  max: 100,
  /** Tiêu hao mỗi giây khi giữ đỡ, và mỗi lần đỡ trúng đòn: phần cố định cộng với sát thương gốc nhân hệ số. */
  holdCost: 9,
  hitCost: 8,
  hitCostPerDamage: 0.8,
  /** Hồi bao nhiêu mỗi giây, sau khi đã hạ trận hoặc bắt đầu lướt được chừng này giây. */
  regen: 24,
  regenDelay: 0.6,
  /** Trận vỡ phải hồi đến mức này mới dựng lại được. */
  recoverAt: 45,
  /** Đòn tới trong khoảng này sau khi vừa dựng trận là đỡ hoàn hảo: không mất máu, không tốn linh lực. */
  perfectWindow: 0.2,
  /** Phải hạ trận ít nhất chừng này giây thì lần dựng sau mới được tính hoàn hảo, để bấm liên tục không có lợi. */
  perfectRearm: 0.8,
} as const;

export interface WeaponPreset {
  /** Tầm đánh cận chiến theo đơn vị world, đo từ tâm nhân vật. */
  reach: number;
  /** Nửa góc (radian) của hình quạt tấn công quanh hướng chém. */
  halfArc: number;
  damage: number;
  slashColor: number;
  /** Chiêu Q (kiểu theo skin ở skinSkills.ts). `damage` là tổng sát thương lên một con lúc đầy máu, phần cộng thêm khi máu thấp ở unyieldingFist.ts. `cooldown` tính bằng giây từ lúc chiêu nổ. Chiêu bị ngắt khi còn đang niệm thì không phải hồi. */
  slam: { radius: number; damage: number; cooldown: number; color: number };
}

/** Chuỗi frame của một trạng thái. Frame đánh số theo từng hàng, bắt đầu từ 0 ở góc trên bên trái. */
export interface SpriteClip {
  frames: readonly number[];
  /** Tốc độ của trạng thái lặp (IDLE, MOVE, BLOCK). Trạng thái chạy một lần đi theo ANIMATION_TIMING. */
  fps: number;
}

/** Nội dung `spritesheet.json` do `build_spritesheet.py` tạo ra. */
export interface SpriteSheetData {
  cols: number;
  rows: number;
  /** Kích thước một ô, tính bằng pixel ảnh. */
  frameWidth: number;
  frameHeight: number;
  animations: Readonly<Record<CharacterState, SpriteClip>>;
  /** Tâm người của từng ô theo bề ngang, 0..1. Bỏ trống, hoặc ô ghi null, thì tự đo từ nửa dưới của hình. */
  anchors?: readonly (number | null)[];
}

/** Thay cho phần bị thiếu hoặc sai trong `spritesheet.json`. */
export const DEFAULT_SPRITE_SHEET: SpriteSheetData = {
  cols: 4,
  rows: 4,
  frameWidth: 256,
  frameHeight: 256,
  animations: {
    IDLE: { frames: [0, 1], fps: 3 },
    BLOCK: { frames: [2], fps: 1 },
    HIT: { frames: [3], fps: 1 },
    MOVE: { frames: [4, 5, 6, 7], fps: 10 },
    ATTACK: { frames: [8, 9, 10, 11], fps: 12 },
    CAST_SKILL: { frames: [12, 13], fps: 4 },
  },
};

/** Vẽ nhân vật bằng một sprite sheet thay cho búp bê giấy. Vị trí bàn chân và mũi vũ khí tự đo từ ảnh khi tải. */
export interface SpriteSheetPreset {
  /** Đường dẫn trong `public/`. */
  image: string;
  data: string;
  /** Chiều cao của cả ô theo đơn vị world, gồm cả phần trống. */
  scale: number;
  /** Đặt true nếu hình gốc quay mặt sang trái. */
  flipDefault?: boolean;
}

export interface CharacterPreset {
  id: PresetId;
  maxHp: number;
  moveSpeed: number;
  /** Bán kính va chạm trên mặt sàn. */
  radius: number;
  /** Hệ số tốc độ khi đang ở các trạng thái này. */
  attackMoveFactor: number;
  blockMoveFactor: number;
  /** Tỉ lệ sát thương được giảm khi đỡ thành công. */
  blockReduction: number;
  /** Thời gian bất tử sau khi trúng đòn mà không đỡ, tính bằng giây (gồm cả animation HIT). */
  iFrames: number;
  guardColor: number;
  weapon: WeaponPreset;
  /** Bỏ trống thì dùng búp bê giấy. Có mà không tải được ảnh thì cũng quay về búp bê giấy. */
  spriteSheet?: SpriteSheetPreset;
  /** Hình đứng lớn cho bảng Nhân vật, trong `public/`, tạo bằng `build-story-art.mjs figure`. Bỏ trống thì bảng dùng hình trong sprite sheet. */
  figure?: string;
}

export const CHARACTER_PRESETS: Readonly<Record<PresetId, CharacterPreset>> = {
  phamNhan: {
    id: 'phamNhan',
    maxHp: 80,
    moveSpeed: 4.2,
    radius: 0.36,
    attackMoveFactor: 0.35,
    blockMoveFactor: 0.4,
    blockReduction: 0.85,
    iFrames: 0.6,
    guardColor: 0xffc766,
    weapon: {
      reach: 1.8,
      halfArc: 1.1,
      damage: 11,
      slashColor: 0xa8dcff,
      slam: { radius: 2.8, damage: 32, cooldown: 4, color: 0xffb23a },
    },
    spriteSheet: {
      image: '/assets/characters/vuong_lam_pham_nhan/spritesheet.png',
      data: '/assets/characters/vuong_lam_pham_nhan/spritesheet.json',
      scale: 2.5,
    },
    figure: 'assets/characters/vuong_lam_pham_nhan/figure.webp',
  },
  // Skin chỉ khác `phamNhan` ở máu gốc (`maxHp`: Phàm Nhân 80, Bạch Bào 90, Hắc Bào 100, người dùng chốt ngày 2026-12-29),
  // hình, màu và nội tại trong skins.ts. Mọi chỉ số khác phải giống hệt.
  bachBao: {
    id: 'bachBao',
    maxHp: 90,
    moveSpeed: 4.2,
    radius: 0.36,
    attackMoveFactor: 0.35,
    blockMoveFactor: 0.4,
    blockReduction: 0.85,
    iFrames: 0.6,
    guardColor: 0x5fe0b8,
    weapon: {
      reach: 1.8,
      halfArc: 1.1,
      damage: 11,
      slashColor: 0x7dffd9,
      slam: { radius: 2.8, damage: 32, cooldown: 4, color: 0x8fdcff },
    },
    figure: 'assets/characters/vuong_lam_bach_bao/figure.webp',
    spriteSheet: {
      image: '/assets/characters/vuong_lam_bach_bao/spritesheet.png',
      data: '/assets/characters/vuong_lam_bach_bao/spritesheet.json',
      scale: 2.4, // Người trong ô cao hơn Phàm Nhân (tính cả búi tóc), nên nhỏ lại một chút
    },
  },
  // Skin của Phàm Nhân: ngoài `maxHp`, mọi chỉ số ảnh hưởng tới cân bằng phải giống hệt `phamNhan`.
  hacBao: {
    id: 'hacBao',
    maxHp: 100,
    moveSpeed: 4.2,
    radius: 0.36,
    attackMoveFactor: 0.35,
    blockMoveFactor: 0.4,
    blockReduction: 0.85,
    iFrames: 0.6,
    guardColor: 0xb4b8ff, // Không dùng đỏ, vì đỏ là màu vùng cảnh báo của quái
    weapon: {
      reach: 1.8,
      halfArc: 1.1,
      damage: 11,
      slashColor: 0xc9ccff,
      slam: { radius: 2.8, damage: 32, cooldown: 4, color: 0x8f8cff },
    },
    figure: 'assets/characters/vuong_lam_hac_bao/figure.webp',
    spriteSheet: {
      image: '/assets/characters/vuong_lam_hac_bao/spritesheet.png',
      data: '/assets/characters/vuong_lam_hac_bao/spritesheet.json',
      scale: 2.8, // Ô chứa cả ngọn phiên giơ cao hơn đầu, nên phải to hơn để người cao bằng Phàm Nhân
    },
  },
};

/** Skin khi mở game. Phải là skin không khoá (skins.ts). */
export const DEFAULT_PRESET: PresetId = 'phamNhan';

/** Mọi skin, kể cả skin đang khoá. Skin nào khoá thì khai báo ở skins.ts. */
export const PRESET_IDS = Object.keys(CHARACTER_PRESETS) as PresetId[];

/** Sát thương và lực đẩy lùi dùng cho nút HIT / BLOCK_IMPACT của inspector. */
export const DEBUG_HIT = { damage: 15, knockback: 6.5 } as const;

/** Hình nộm tập luyện. Thời gian tính bằng giây, khoảng cách theo đơn vị world. */
export const TRAINING_DUMMY = {
  maxHp: 200,
  radius: 0.45,
  /** Khoảng cách giữa hai đòn, đã gồm thời gian cảnh báo. */
  interval: 3.5,
  /** Thời gian cảnh báo đỏ trên sàn trước khi ra đòn. */
  telegraph: 1,
  respawnDelay: 1.6,
  /** Không bị đánh trong khoảng này thì hình nộm về chỗ cũ. */
  returnDelay: 1.5,
  /** Dùng khi người chơi đứng trong bán kính này. */
  slash: { radius: 2.4, damage: 18, knockback: 7 },
  /** Dùng khi người chơi đứng xa hơn. `radius` là nửa bề rộng làn đạn. */
  projectile: { range: 10, radius: 0.35, speed: 13, damage: 12, knockback: 5 },
} as const;

export const TIME_SCALE = { min: 0.1, max: 2, step: 0.05, default: 1 } as const;
