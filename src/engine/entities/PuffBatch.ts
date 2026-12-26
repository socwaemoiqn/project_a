/**
 * @file Vẽ nhiều cụm khói mềm bằng một `InstancedMesh`, mỗi cụm có màu và độ đục riêng.
 * Khác `GlowBatch` ở chỗ khói che thứ phía sau chứ không làm sáng lên, nên dùng được cho mây đen và bụi. `SerpentAura` đang dùng.
 */
import * as THREE from 'three';

/** Mỗi frame gọi `begin`, `add` cho từng cụm rồi `end`. Mesh nằm trong scene thì `disposeObject` tự giải phóng. */
export class PuffBatch {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly opacity: THREE.InstancedBufferAttribute;
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly spin = new THREE.Quaternion();
  private readonly axis = new THREE.Vector3(0, 0, 1);
  private readonly white = new THREE.Color(1, 1, 1);

  constructor(name: string, private readonly capacity: number) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    this.opacity = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('puffOpacity', this.opacity);
    const material = new THREE.MeshBasicMaterial({ map: paintPuff(), transparent: true, depthWrite: false, toneMapped: false });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float puffOpacity;\nvarying float vPuffOpacity;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPuffOpacity = puffOpacity;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vPuffOpacity;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vPuffOpacity;');
    };
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Tạo sẵn instanceColor, để shader không phải compile lại ở lần vẽ đầu.
    for (let i = 0; i < capacity; i++) this.mesh.setColorAt(i, this.white);
    this.mesh.count = 0;
  }

  begin(): void {
    this.count = 0;
  }

  /** @param angle xoay cụm khói trong mặt phẳng màn hình, để các cụm không giống hệt nhau */
  add(position: THREE.Vector3, billboard: THREE.Quaternion, size: number, angle: number, color: THREE.Color, opacity: number): void {
    if (this.count >= this.capacity) return;
    this.spin.setFromAxisAngle(this.axis, angle).premultiply(billboard);
    this.mesh.setMatrixAt(this.count, this.matrix.compose(position, this.spin, this.scale.setScalar(size)));
    this.mesh.setColorAt(this.count, color);
    this.opacity.setX(this.count, opacity);
    this.count++;
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = this.opacity.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Cụm khói trắng tan ở mép, ghép từ nhiều đốm tròn để mép không tròn đều. */
function paintPuff(): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const lumps = [[48, 48, 34], [30, 44, 22], [66, 42, 24], [40, 28, 20], [60, 66, 22], [34, 64, 20], [58, 26, 17]] as const;
    for (const [x, y, radius] of lumps) {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(255,255,255,0.55)');
      gradient.addColorStop(0.6, 'rgba(255,255,255,0.3)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
