/**
 * @file Vẽ nhiều quầng sáng cộng màu cùng hình bằng một `InstancedMesh`: vệt bay, ánh sao và chớp sáng, cùng các hàm vẽ hình của chúng.
 * Dùng cho Linh Khí trong `PickupSystem` và tia văng trong `HitSpray`. Tấm pixel art không phát sáng thì dùng `SpriteBatch`. `clear` xoá hình đang vẽ.
 */
import * as THREE from 'three';
import { configureSheetTexture } from '../core/AssetRegistry';

/**
 * Nhiều tấm phát sáng cùng một hình. Mỗi frame gọi `begin`, `add` hoặc `addStreak` cho từng tấm rồi `end`.
 * Geometry, material và texture nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
export class GlowBatch {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly center = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly axisX = new THREE.Vector3();
  private readonly axisY = new THREE.Vector3();
  private readonly axisZ = new THREE.Vector3();
  private readonly color = new THREE.Color();

  constructor(name: string, canvas: HTMLCanvasElement, private readonly capacity: number) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: configureSheetTexture(new THREE.CanvasTexture(canvas)),
        side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        // Sương cộng vào màu thì tấm đã mờ hẳn vẫn sáng lên.
        fog: false,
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

  /**
   * Tấm vuông quay về phía camera.
   * @param strength độ sáng, 0..1
   * @param toCamera dời về phía camera chừng này; số âm là lùi ra sau
   */
  add(position: THREE.Vector3, billboard: THREE.Quaternion, size: number, color: number, strength: number, toCamera = 0): void {
    this.center.set(0, 0, toCamera).applyQuaternion(billboard).add(position);
    this.push(this.matrix.compose(this.center, billboard, this.scale.setScalar(size)), color, strength);
  }

  /** Vệt dài kéo từ `head` ngược hướng `velocity`. Đầu sáng của hình nằm ở cạnh phải của canvas. */
  addStreak(head: THREE.Vector3, velocity: THREE.Vector3, billboard: THREE.Quaternion, length: number, width: number, color: number, strength: number): void {
    const { axisX, axisY, axisZ } = this;
    axisZ.set(0, 0, 1).applyQuaternion(billboard);
    axisX.copy(velocity).normalize();
    axisY.crossVectors(axisZ, axisX);
    // Bay thẳng vào camera thì không có hướng để kéo vệt.
    if (axisY.lengthSq() < 1e-4) return;
    axisY.normalize();
    axisZ.crossVectors(axisX, axisY);
    this.center.copy(head).addScaledVector(axisX, -length / 2);
    this.matrix.makeBasis(axisX, axisY, axisZ).scale(this.scale.set(length, width, 1)).setPosition(this.center);
    this.push(this.matrix, color, strength);
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private push(matrix: THREE.Matrix4, color: number, strength: number): void {
    if (this.count >= this.capacity) return;
    this.mesh.setMatrixAt(this.count, matrix);
    this.mesh.setColorAt(this.count, this.color.setHex(color).multiplyScalar(strength));
    this.count++;
  }
}

/** Vẽ hình trắng có độ đục theo từng pixel. `alphaAt` nhận toạ độ -1..1, y hướng lên. */
function paintGlow(width: number, height: number, alphaAt: (x: number, y: number) => number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const image = ctx.createImageData(width, height);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = ((column + 0.5) / width) * 2 - 1;
      const y = 1 - ((row + 0.5) / height) * 2;
      const index = (row * width + column) * 4;
      image.data.fill(255, index, index + 3);
      image.data[index + 3] = Math.round(255 * Math.min(1, Math.max(0, alphaAt(x, y))));
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Vệt thon: đầu phải sáng và dày, đuôi trái nhọn và tắt dần. */
export function paintStreak(): HTMLCanvasElement {
  return paintGlow(64, 16, (x, y) => {
    const along = (x + 1) / 2;
    return along ** 1.6 * Math.max(0, 1 - Math.abs(y) / Math.max(0.05, along ** 0.7)) ** 1.3;
  });
}

/** Ánh sao bốn cánh nhọn với lõi sáng ở giữa. */
export function paintStar(): HTMLCanvasElement {
  return paintGlow(48, 48, (x, y) => {
    const ray = (along: number, across: number): number => Math.max(0, 1 - Math.abs(along)) ** 2 * Math.max(0, 1 - Math.abs(across) * 14);
    return ray(x, y) + ray(y, x) + Math.max(0, 1 - Math.hypot(x, y) * 3.2) ** 2;
  });
}

/** Quầng tròn tan dần ra mép. */
export function paintHalo(): HTMLCanvasElement {
  return paintGlow(64, 64, (x, y) => Math.max(0, 1 - Math.hypot(x, y)) ** 1.5);
}
