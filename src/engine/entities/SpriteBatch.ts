/**
 * @file Vẽ nhiều tấm pixel art cùng hình bằng một `InstancedMesh`, và hàm `paintPixels` vẽ hình từ các dòng chữ.
 * Dùng cho kỹ năng thường (`SkillSprites`), đạn của quái, Linh Khí, vật phẩm và rương. `clear` xoá hình đang vẽ.
 */
import * as THREE from 'three';
import { configurePixelTexture } from '../core/AssetRegistry';

/**
 * Nhiều tấm phẳng cùng một hình, vẽ bằng một `InstancedMesh` tự phát sáng. Mỗi frame gọi `begin`, `add` cho
 * từng tấm rồi `end`. Geometry, material và texture nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
export class SpriteBatch {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();

  /** @param width,height kích thước world khi `scale` bằng 1 */
  constructor(name: string, canvas: HTMLCanvasElement, width: number, height: number, private readonly capacity: number) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        map: configurePixelTexture(new THREE.CanvasTexture(canvas)), side: THREE.DoubleSide, alphaTest: 0.5,
      }),
      capacity,
    );
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Tạo sẵn instanceColor, để shader không phải compile lại ở lần vẽ đầu.
    for (let i = 0; i < capacity; i++) this.mesh.setColorAt(i, this.color);
    this.mesh.count = 0;
  }

  begin(): void {
    this.count = 0;
  }

  /** Xoá hình đang vẽ. Gọi khi bên dùng không còn chạy `update` để vẽ lại, ví dụ lúc về thôn. */
  clear(): void {
    this.begin();
    this.end();
  }

  add(position: THREE.Vector3, rotation: THREE.Quaternion, scale: number, color: number): void {
    if (this.count >= this.capacity) return;
    this.mesh.setMatrixAt(this.count, this.matrix.compose(position, rotation, this.scale.setScalar(scale)));
    this.mesh.setColorAt(this.count, this.color.setHex(color));
    this.count++;
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Vẽ pixel art từ các dòng chữ, mỗi ký tự là một pixel tra trong `palette`. Ký tự lạ là trong suốt. */
export function paintPixels(rows: readonly string[], palette: Readonly<Record<string, string>>): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  return canvas;
}
