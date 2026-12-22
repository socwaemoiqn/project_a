/**
 * Toàn bộ dữ liệu nhân vật có thể tinh chỉnh. Engine đọc số từ đây và không bao giờ hard-code
 * cân bằng game, nên nhân vật, quái hay vũ khí mới chỉ cần thêm dưới dạng dữ liệu.
 */

export type CharacterState = 'IDLE' | 'MOVE' | 'ATTACK' | 'BLOCK' | 'HIT' | 'CAST_SKILL';
export type CharacterSubState = 'NONE' | 'BLOCK_IMPACT';
/** Mọi thứ inspector có thể kích hoạt: tất cả trạng thái, cộng thêm sub-state của BLOCK. */
export type TriggerAction = CharacterState | 'BLOCK_IMPACT';
/** `swordCultivator` là Kiếm Tu, `spellCultivator` là Pháp Tu. */
export type PresetId = 'swordCultivator' | 'spellCultivator';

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

export interface WeaponPreset {
  /** Tầm đánh cận chiến theo đơn vị world, đo từ tâm nhân vật. */
  reach: number;
  /** Nửa góc (radian) của hình nón tấn công quanh hướng quay mặt. */
  halfArc: number;
  damage: number;
  slashColor: number;
  skill: { radius: number; damage: number; color: number };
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
}

export const CHARACTER_PRESETS: Readonly<Record<PresetId, CharacterPreset>> = {
  swordCultivator: {
    id: 'swordCultivator',
    maxHp: 120,
    moveSpeed: 4.2,
    radius: 0.36,
    attackMoveFactor: 0.35,
    blockMoveFactor: 0.4,
    blockReduction: 0.9,
    iFrames: 0.6,
    guardColor: 0x4fe3f2,
    weapon: {
      reach: 1.9,
      halfArc: 1.15,
      damage: 14,
      slashColor: 0x5cecff,
      skill: { radius: 3.2, damage: 40, color: 0xffb23a },
    },
  },
  spellCultivator: {
    id: 'spellCultivator',
    maxHp: 80,
    moveSpeed: 4.6,
    radius: 0.34,
    attackMoveFactor: 0.45,
    blockMoveFactor: 0.45,
    blockReduction: 0.9,
    iFrames: 0.6,
    guardColor: 0xffa62b,
    weapon: {
      reach: 2.1,
      halfArc: 1.0,
      damage: 10,
      slashColor: 0x9348ff,
      skill: { radius: 3.8, damage: 55, color: 0xff9f2e },
    },
  },
};

/** Sát thương và lực đẩy lùi dùng cho phím H và nút HIT / BLOCK_IMPACT của inspector. */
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

export const TIME_SCALE = { min: 0.1, max: 1.5, step: 0.05, default: 1 } as const;
