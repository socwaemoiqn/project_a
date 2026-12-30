/**
 * @file Đồ hoạ: hai mức Cao và Cân bằng (`GRAPHICS`), tone mapping của cảnh (`TONE`), quầng sáng (`BLOOM`) và phản chiếu môi trường (`ENVIRONMENT`).
 * Mức Cao có thêm bóng soi ở sân Tâm Hải. `GraphicsPipeline` dùng khi vẽ, `CameraRig` lấy cỡ bản đồ bóng, `arenaModel` lấy độ nhám và phản chiếu. Người chơi đổi mức trong `SettingsDialog`.
 */
export const GRAPHICS_IDS = ['high', 'balanced'] as const;
export type GraphicsId = (typeof GRAPHICS_IDS)[number];

export interface GraphicsQuality {
  /** Cạnh của bản đồ bóng động, tính bằng pixel. */
  shadowMap: number;
  /** Màn hình mật độ cao chỉ được vẽ tới chừng này pixel cho mỗi pixel CSS. */
  pixelRatio: number;
  /** Quầng sáng quanh vật phát sáng. */
  hasBloom: boolean;
  /** Số đèn thật quanh người chơi ở sân có đèn lồng. */
  lamps: number;
  /** Bóng soi trên sàn của sân Tâm Hải, tốn thêm một lần vẽ. */
  hasReflection: boolean;
}

export const GRAPHICS: Readonly<Record<GraphicsId, GraphicsQuality>> = {
  high: { shadowMap: 2048, pixelRatio: 2, hasBloom: true, lamps: 4, hasReflection: true },
  balanced: { shadowMap: 1024, pixelRatio: 1.5, hasBloom: false, lamps: 2, hasReflection: false },
};

/** Chỉ áp dụng cho sân và cảnh vật. Nhân vật, quái và chiêu giữ nguyên màu gốc. */
export const TONE = { curve: 'neutral' as 'neutral' | 'aces', exposure: 1.05 };

/**
 * Cảnh vật đi qua tone mapping nên không bao giờ sáng quá 1. Vì vậy với ngưỡng này chỉ đèn (`emitters`) và chỗ chiêu
 * chồng sáng lên nhau mới có quầng.
 */
export const BLOOM = { threshold: 1, strength: 0.28, radius: 0.4 } as const;

export const ENVIRONMENT = {
  /** Ánh sáng và phản chiếu từ môi trường, so với bản gốc. */
  intensity: 0.35,
  /** Độ nhám của từng loại vật thể, 0 là bóng như gương. Loại không có tên thì lấy `default`. */
  roughness: { default: 0.92, stone: 0.72, wood: 0.78, floor: 0.88 },
  /** Đèn lồng, đèn đá sáng gấp chừng này lần màu gốc, để vượt ngưỡng của `BLOOM`. */
  emitters: 1.5,
} as const;
