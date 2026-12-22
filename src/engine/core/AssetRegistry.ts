import * as THREE from 'three';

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

  /** Được gọi kèm key mỗi khi có asset được thêm hoặc thay. */
  onChange(listener: (key: string) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dispose(): void {
    this.isDisposed = true;
    this.listeners.clear();
    this.assets.forEach((asset) => asset.texture.dispose());
    this.assets.clear();
  }
}
