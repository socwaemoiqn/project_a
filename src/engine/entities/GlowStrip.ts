/**
 * @file Vẽ các đường phát sáng gấp khúc hoặc cong (tia sét, vệt sáng) trong một mesh cộng màu duy nhất.
 * Mỗi đường là dải liền luôn quay mặt về camera, dày mỏng và sáng tối theo từng điểm. `SerpentAura` đang dùng.
 */
import * as THREE from 'three';

/** Mỗi frame gọi `begin`, `add` cho từng đường rồi `end`. Mesh nằm trong scene thì `disposeObject` tự giải phóng. */
export class GlowStrip {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly position: THREE.BufferAttribute;
  private readonly tint: THREE.BufferAttribute;
  private readonly index: THREE.BufferAttribute;
  private vertices = 0;
  private indices = 0;
  private readonly along = new THREE.Vector3();
  private readonly across = new THREE.Vector3();
  private readonly color = new THREE.Color();

  /** @param capacity tổng số điểm của mọi đường trong một frame */
  constructor(name: string, private readonly capacity: number) {
    const dynamic = (size: number) => new THREE.BufferAttribute(new Float32Array(capacity * 2 * size), size).setUsage(THREE.DynamicDrawUsage);
    const geometry = new THREE.BufferGeometry();
    this.position = dynamic(3);
    this.tint = dynamic(3);
    this.index = new THREE.BufferAttribute(new Uint16Array(capacity * 6), 1).setUsage(THREE.DynamicDrawUsage);
    const uv = new Float32Array(capacity * 4);
    for (let i = 0; i < capacity; i++) uv.set([0.5, 0, 0.5, 1], i * 4);
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('color', this.tint);
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(this.index);
    geometry.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map: paintProfile(), vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    }));
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
  }

  begin(): void {
    this.vertices = this.indices = 0;
  }

  /**
   * Thêm một đường qua `count` điểm đầu của `points`.
   * @param facing hướng từ cảnh về phía camera
   * @param shape độ dày và độ sáng 0..1 của điểm thứ `i`, nhân với `width` và `strength`
   */
  add(points: readonly THREE.Vector3[], count: number, facing: THREE.Vector3, width: number, color: number, strength: number, shape: (i: number, count: number) => number): void {
    if (count < 2 || this.vertices / 2 + count > this.capacity) return;
    const { along, across, position, tint, index } = this;
    for (let i = 0; i < count; i++) {
      along.subVectors(points[Math.min(count - 1, i + 1)], points[Math.max(0, i - 1)]);
      across.crossVectors(facing, along);
      const length = across.length();
      const amount = shape(i, count);
      across.multiplyScalar(length > 1e-6 ? (width * (0.3 + 0.7 * amount)) / 2 / length : 0);
      const { x, y, z } = points[i];
      const at = this.vertices;
      position.setXYZ(at, x - across.x, y - across.y, z - across.z);
      position.setXYZ(at + 1, x + across.x, y + across.y, z + across.z);
      const { r, g, b } = this.color.setHex(color).multiplyScalar(strength * amount);
      tint.setXYZ(at, r, g, b);
      tint.setXYZ(at + 1, r, g, b);
      if (i < count - 1) {
        const corners = index.array;
        corners[this.indices++] = at;
        corners[this.indices++] = at + 1;
        corners[this.indices++] = at + 2;
        corners[this.indices++] = at + 2;
        corners[this.indices++] = at + 1;
        corners[this.indices++] = at + 3;
      }
      this.vertices += 2;
    }
  }

  end(): void {
    this.mesh.geometry.setDrawRange(0, this.indices);
    this.position.needsUpdate = this.tint.needsUpdate = this.index.needsUpdate = true;
  }
}

/** Mặt cắt ngang của đường: sáng ở giữa, tan dần ra hai mép. */
function paintProfile(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,1)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, 32);
  }
  return new THREE.CanvasTexture(canvas);
}
