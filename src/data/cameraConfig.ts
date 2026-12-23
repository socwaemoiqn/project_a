/** Thông số camera của sandbox. Panel Camera trên màn hình chỉnh trực tiếp các giá trị này khi đang chạy. */
export interface CameraSettings {
  /** Khoảng cách từ điểm nhìn đến camera, theo đơn vị world. Màn hình dọc được lùi thêm. */
  distance: number;
  /** Góc nhìn xuống, tính bằng độ. 0 là ngang mặt sàn, 90 là từ trên đỉnh đầu. */
  pitch: number;
  /** Góc mở dọc của ống kính, tính bằng độ. */
  fov: number;
  /** Độ cao của điểm nhìn so với mặt sàn. Tăng lên thì nhân vật thấp xuống trên màn hình. */
  lookHeight: number;
  /** Tốc độ bám theo nhân vật. Càng lớn càng bám sát. */
  followSpeed: number;
  /** Hệ số rung màn hình khi va chạm. 0 là tắt. */
  shake: number;
}

export type CameraSettingKey = keyof CameraSettings;

export interface CameraRange {
  min: number;
  max: number;
  step: number;
  default: number;
}

/** Giá trị mặc định và khoảng cho phép. `pitch` phải nhỏ hơn 90 để camera không bị lật. */
export const CAMERA_RANGES: Readonly<Record<CameraSettingKey, CameraRange>> = {
  distance: { min: 6, max: 30, step: 0.1, default: 30 },
  pitch: { min: 15, max: 80, step: 0.1, default: 53.3 },
  fov: { min: 20, max: 70, step: 1, default: 36 },
  lookHeight: { min: 0, max: 3, step: 0.1, default: 3 },
  followSpeed: { min: 1, max: 20, step: 0.5, default: 6 },
  shake: { min: 0, max: 2, step: 0.1, default: 1 },
};

/** Sương mù bật hay tắt khi mở game. */
export const DEFAULT_FOG_ENABLED = false;

export const DEFAULT_CAMERA: Readonly<CameraSettings> = {
  distance: CAMERA_RANGES.distance.default,
  pitch: CAMERA_RANGES.pitch.default,
  fov: CAMERA_RANGES.fov.default,
  lookHeight: CAMERA_RANGES.lookHeight.default,
  followSpeed: CAMERA_RANGES.followSpeed.default,
  shake: CAMERA_RANGES.shake.default,
};
