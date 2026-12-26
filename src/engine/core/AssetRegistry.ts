/**
 * @file Sở hữu texture của các part và sprite sheet theo key, cho phép thay hình bằng PNG khi đang chạy.
 * Có các hàm cấu hình texture dùng chung (`configurePixelTexture`, `configureSheetTexture`) và `publicUrl`.
 * Dùng bởi các rig, `EnemyRenderer`, `ArenaBuilder` và phần vẽ hình của engine.
 */
import * as THREE from 'three';
import type { EnemySprite } from '../../data/enemySprites';
import { DEFAULT_SPRITE_SHEET, type CharacterState, type SpriteClip, type SpriteSheetData } from '../../data/characterConfig';

/** Một tấm phẳng có texture cho một part của búp bê giấy. Kích thước theo đơn vị world. */
export interface PartAsset {
  texture: THREE.Texture;
  width: number;
  height: number;
  /** Pivot bên trong tấm phẳng, 0..1 từ góc dưới bên trái. */
  pivotX: number;
  pivotY: number;
  /** Lưới của sprite sheet. 1 x 1 nếu là ảnh đơn. */
  columns: number;
  rows: number;
  /** Ảnh có nhiều dáng thì đây là bảng dáng, còn không thì mọi ô là một vòng lặp. */
  sprite?: EnemySprite;
}

/** Sprite sheet của cả nhân vật, mỗi ô là một frame toàn thân. */
export interface CharacterSheetAsset {
  texture: THREE.Texture;
  data: SpriteSheetData;
  /** Số đo của từng ô, cùng chỉ số với frame. */
  frames: readonly FrameMetrics[];
  /** Độ cao của bàn chân trong ô, 0..1 từ đáy. Chung cho mọi frame. */
  ground: number;
}

/** Số đo hình vẽ trong một ô, tính theo tỉ lệ 0..1 của ô từ góc dưới bên trái. */
export interface FrameMetrics {
  /** Trục đứng của nhân vật: trọng tâm nửa thân dưới. Đặt trùng gốc để người không trượt ngang khi đổi frame. */
  anchorX: number;
  /** Điểm cao nhất của hình. Trong frame giơ vũ khí thì đây là mũi vũ khí. */
  topX: number;
  topY: number;
}

export interface SpriteSheetOptions {
  columns?: number;
  rows?: number;
  /** Ghi đè cách đặt part được thay thế. Mặc định giữ giá trị hiện tại. */
  width?: number;
  height?: number;
  pivotX?: number;
  pivotY?: number;
}

/** Pixel art sắc nét: lọc nearest cả hai chiều và không có mipmap. */
export function configurePixelTexture<T extends THREE.Texture>(texture: T): T {
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Tranh vẽ chi tiết: lọc linear để nét mượt khi phóng to, không mipmap để ô bên cạnh không lem sang. */
export function configureSheetTexture<T extends THREE.Texture>(texture: T): T {
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Đổi đường dẫn trong `public/` theo `base` của Vite, để bản build chạy được cả khi không nằm ở gốc host. */
export const publicUrl = (path: string): string => import.meta.env.BASE_URL + path.replace(/^\/+/, '');

/** Địa chỉ cho lần thử lại. Phải khác địa chỉ cũ, vì trình duyệt gộp hai yêu cầu trùng địa chỉ nên yêu cầu đang treo sẽ giữ luôn cả lần thử lại. */
export const attemptUrl = (path: string, attempt: number): string => publicUrl(path) + (attempt > 0 ? `?retry=${attempt}` : '');

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Đọc `spritesheet.json`. Trường nào thiếu hoặc sai thì lấy từ {@link DEFAULT_SPRITE_SHEET}. */
function parseSheetData(raw: unknown): SpriteSheetData {
  const source = isRecord(raw) ? raw : {};
  const clips = isRecord(source.animations) ? source.animations : {};
  const size = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : fallback;
  const cols = size(source.cols, DEFAULT_SPRITE_SHEET.cols);
  const rows = size(source.rows, DEFAULT_SPRITE_SHEET.rows);
  const isFrame = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < cols * rows;
  const clip = (state: CharacterState): SpriteClip => {
    const fallback = DEFAULT_SPRITE_SHEET.animations[state];
    const value = clips[state];
    if (!isRecord(value)) return fallback;
    const { frames, fps } = value;
    return {
      frames: Array.isArray(frames) && frames.length > 0 && frames.every(isFrame) ? frames : fallback.frames,
      fps: typeof fps === 'number' && fps > 0 ? fps : fallback.fps,
    };
  };
  return {
    cols,
    rows,
    frameWidth: size(source.frameWidth, DEFAULT_SPRITE_SHEET.frameWidth),
    frameHeight: size(source.frameHeight, DEFAULT_SPRITE_SHEET.frameHeight),
    anchors: Array.isArray(source.anchors)
      ? source.anchors.map((value: unknown) => (typeof value === 'number' && value >= 0 && value <= 1 ? value : null))
      : undefined,
    animations: {
      IDLE: clip('IDLE'),
      MOVE: clip('MOVE'),
      ATTACK: clip('ATTACK'),
      BLOCK: clip('BLOCK'),
      HIT: clip('HIT'),
      CAST_SKILL: clip('CAST_SKILL'),
    },
  };
}

/** Đo vị trí nhân vật trong từng ô bằng kênh alpha, nên thay ảnh khác không phải sửa số nào trong code. */
function measureFrames(image: CanvasImageSource, { cols, rows, frameWidth, frameHeight, anchors }: SpriteSheetData) {
  const canvas = document.createElement('canvas');
  canvas.width = cols * frameWidth;
  canvas.height = rows * frameHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  const frames: FrameMetrics[] = [];
  let lowest = 0;
  for (let frame = 0; frame < cols * rows; frame++) {
    const left = (frame % cols) * frameWidth;
    const top = Math.floor(frame / cols) * frameHeight;
    const isOpaque = (x: number, y: number): boolean => data[((top + y) * canvas.width + left + x) * 4 + 3] >= 128;
    let topX = -1;
    let topY = 0;
    let bottom = 0;
    for (let y = 0; y < frameHeight; y++) {
      for (let x = 0; x < frameWidth; x++) {
        if (!isOpaque(x, y)) continue;
        if (topX < 0) {
          topX = x;
          topY = y;
        }
        bottom = y + 1;
      }
    }
    if (topX < 0) {
      frames.push({ anchorX: 0.5, topX: 0.5, topY: 1 }); // ô trống
      continue;
    }
    lowest = Math.max(lowest, bottom);
    let sum = 0;
    let count = 0;
    for (let y = Math.floor((topY + bottom) / 2); y < bottom; y++) {
      for (let x = 0; x < frameWidth; x++) {
        if (!isOpaque(x, y)) continue;
        sum += x + 0.5;
        count++;
      }
    }
    frames.push({
      // Vũ khí hạ thấp làm lệch số đo, nên sheet có thể ghi sẵn tâm người.
      anchorX: anchors?.[frame] ?? (count > 0 ? sum / count / frameWidth : 0.5),
      topX: (topX + 0.5) / frameWidth,
      topY: 1 - topY / frameHeight,
    });
  }
  return { frames, ground: lowest > 0 ? 1 - lowest / frameHeight : 0 };
}

/**
 * Sở hữu texture của các part. Rig tìm part theo key (`"swordCultivator/body"`), nên có thể thay một part
 * procedural bằng PNG bất cứ lúc nào và mọi rig đang chạy sẽ tự cập nhật.
 *
 * @example
 * await assets.loadSpriteSheet('swordCultivator/body', '/sprites/sword-cultivator-body.png', { columns: 4 });
 * rig.setPartFrame('body', 2);
 */
export class AssetRegistry {
  private readonly assets = new Map<string, PartAsset>();
  private readonly sheets = new Map<string, CharacterSheetAsset>();
  private readonly abort = new AbortController();
  private readonly listeners = new Set<(key: string) => void>();
  private isDisposed = false;

  /** Thêm hoặc thay một asset. Registry nhận quyền sở hữu texture. */
  register(key: string, asset: PartAsset): void {
    const previous = this.assets.get(key);
    this.assets.set(key, asset);
    this.listeners.forEach((listener) => listener(key));
    if (previous && previous.texture !== asset.texture) previous.texture.dispose();
  }

  get(key: string): PartAsset {
    const asset = this.assets.get(key);
    if (!asset) throw new Error(`AssetRegistry: unknown asset "${key}"`);
    return asset;
  }

  /** Thay một part có sẵn bằng PNG hoặc sprite sheet. */
  async loadSpriteSheet(key: string, url: string, options: SpriteSheetOptions = {}): Promise<void> {
    const current = this.get(key);
    const texture = configurePixelTexture(await new THREE.TextureLoader().loadAsync(url));
    if (this.isDisposed) {
      texture.dispose();
      return;
    }
    this.register(key, {
      texture,
      columns: options.columns ?? 1,
      rows: options.rows ?? 1,
      width: options.width ?? current.width,
      height: options.height ?? current.height,
      pivotX: options.pivotX ?? current.pivotX,
      pivotY: options.pivotY ?? current.pivotY,
    });
  }

  /** Thay hình của một loại quái bằng ảnh vẽ. Không bao giờ reject: thiếu ảnh thì giữ hình đang có và trả về false. */
  async loadEnemySprite(key: string, sprite: EnemySprite, attempt = 0): Promise<boolean> {
    const texture = await new THREE.TextureLoader().loadAsync(attemptUrl(sprite.image, attempt)).catch(() => null);
    if (this.isDisposed) {
      texture?.dispose();
      return true;
    }
    if (!texture) {
      console.warn(`AssetRegistry: could not load "${sprite.image}", keeping the pixel art`);
      return false;
    }
    const { columns, rows, size, pivotX, pivotY } = sprite;
    const { width, height } = texture.image as HTMLImageElement;
    const tall = (size * height * columns) / (width * rows);
    this.register(key, { texture: configureSheetTexture(texture), width: size, height: tall, pivotX, pivotY, columns, rows, sprite });
    return true;
  }

  /**
   * Tải sprite sheet của cả nhân vật. Không bao giờ reject: thiếu ảnh thì không có gì được đăng ký và
   * rig giữ búp bê giấy và kết quả là false; thiếu JSON thì dùng {@link DEFAULT_SPRITE_SHEET}.
   */
  async loadCharacterSheet(key: string, imagePath: string, dataPath: string, attempt = 0): Promise<boolean> {
    const [texture, data] = await Promise.all([
      new THREE.TextureLoader().loadAsync(attemptUrl(imagePath, attempt)).catch(() => null),
      this.fetchSheetData(attemptUrl(dataPath, attempt)),
    ]);
    if (this.isDisposed) {
      texture?.dispose();
      return true;
    }
    if (!texture) {
      console.warn(`AssetRegistry: could not load "${imagePath}", keeping the modular rig`);
      return false;
    }
    const previous = this.sheets.get(key);
    this.sheets.set(key, { texture: configureSheetTexture(texture), data, ...measureFrames(texture.image, data) });
    this.listeners.forEach((listener) => listener(key));
    previous?.texture.dispose();
    return true;
  }

  /** Trả về undefined nếu sheet chưa tải xong hoặc không có. */
  getCharacterSheet(key: string): CharacterSheetAsset | undefined {
    return this.sheets.get(key);
  }

  /** Được gọi kèm key mỗi khi có asset được thêm hoặc thay. */
  onChange(listener: (key: string) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dispose(): void {
    this.isDisposed = true;
    this.abort.abort();
    this.listeners.clear();
    this.assets.forEach((asset) => asset.texture.dispose());
    this.assets.clear();
    this.sheets.forEach((sheet) => sheet.texture.dispose());
    this.sheets.clear();
  }

  private async fetchSheetData(url: string): Promise<SpriteSheetData> {
    try {
      const response = await fetch(url, { signal: this.abort.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return parseSheetData(await response.json());
    } catch (error) {
      if (!this.isDisposed) console.warn(`AssetRegistry: could not read "${url}", using the default 4x4 layout`, error);
      return DEFAULT_SPRITE_SHEET;
    }
  }
}
