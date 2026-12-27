/**
 * @file Bảng khai báo các hiệu ứng vẽ bằng sprite sheet: ảnh, lưới frame, tốc độ và cỡ. Đang thử nghiệm.
 * `SpriteEffects` phát, `VFXManager` chọn giữa chúng và hiệu ứng shader, `AnimationInspector` có công tắc bật tắt.
 */

/**
 * Hiệu ứng vẽ sẵn thành sprite sheet. Ba cái đầu lấy từ thư viện pixelfx (MIT), nguồn và cách xuất lại:
 * public/assets/effects/pixelfx/README.md. `soulBlast` và `soulCracks` (Cửu U Trấn Hồn) dựng bằng scripts/blender/soul_blast.py.
 */
export type SpriteEffectId = 'lightning' | 'groundSlam' | 'dragonBlast' | 'soulBlast' | 'soulCracks';

export interface SpriteEffectDefinition {
  /** Đường dẫn ảnh trong `public/`. */
  image: string;
  /** Cỡ một frame, tính bằng pixel của ảnh. */
  frameWidth: number;
  frameHeight: number;
  columns: number;
  frames: number;
  /** Điểm chạm sàn trong frame, tính từ góc trên bên trái. */
  pivotX: number;
  pivotY: number;
  fps: number;
  /** Frame ra đòn. Đòn gây sát thương ngay thì phát từ đây, bỏ phần tụ lực phía trước. */
  impactFrame: number;
  /** Cỡ một pixel của ảnh, theo đơn vị world. */
  pixelSize: number;
  /** Số bản hiện cùng lúc. */
  pool: number;
  /** Nằm phẳng trên sàn thay vì dựng đứng quay về camera. Vẽ dưới các tấm trong suốt khác. */
  isFlat?: boolean;
}

export const SPRITE_EFFECTS: Readonly<Record<SpriteEffectId, SpriteEffectDefinition>> = {
  lightning: {
    image: 'assets/effects/pixelfx/lightning-strike.png',
    frameWidth: 240, frameHeight: 264, columns: 11, frames: 91, pivotX: 120, pivotY: 228,
    fps: 45, impactFrame: 22, pixelSize: 0.024, pool: 16,
  },
  groundSlam: {
    image: 'assets/effects/pixelfx/ground-slam.png',
    frameWidth: 288, frameHeight: 208, columns: 9, frames: 97, pivotX: 144, pivotY: 164,
    fps: 36, impactFrame: 0, pixelSize: 0.024, pool: 4,
  },
  dragonBlast: {
    image: 'assets/effects/pixelfx/dragon-blast.png',
    frameWidth: 224, frameHeight: 200, columns: 7, frames: 52, pivotX: 112, pivotY: 132,
    fps: 30, impactFrame: 0, pixelSize: 0.038, pool: 2,
  },
  // Cỡ ảnh làm cho bán kính nổ 3: pixelSize = 7 / 256.
  soulBlast: {
    image: 'assets/effects/soul_seal/soul-blast.png',
    frameWidth: 256, frameHeight: 240, columns: 8, frames: 32, pivotX: 128, pivotY: 139,
    fps: 30, impactFrame: 0, pixelSize: 7 / 256, pool: 2,
  },
  soulCracks: {
    image: 'assets/effects/soul_seal/soul-cracks.png',
    frameWidth: 256, frameHeight: 256, columns: 8, frames: 32, pivotX: 128, pivotY: 128,
    fps: 18, impactFrame: 0, pixelSize: 7 / 256, pool: 2, isFlat: true,
  },
};

export const SPRITE_EFFECT_IDS = Object.keys(SPRITE_EFFECTS) as SpriteEffectId[];

/** Dùng sprite sheet thay hiệu ứng vẽ bằng shader cho Thiên Lôi Phù, cú dậm của Thạch Ma và cú nổ của Giáng Long Chưởng. */
export const DEFAULT_SPRITE_EFFECTS_ENABLED = true;
/** Nút thử cho hiệu ứng nổ cách người chơi chừng này về phía trước. */
export const SPRITE_EFFECT_PREVIEW_DISTANCE = 3;
