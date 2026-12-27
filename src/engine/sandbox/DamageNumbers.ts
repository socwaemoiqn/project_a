/**
 * @file Số sát thương bay lên, mọi chữ số vẽ chung một draw call từ một ảnh 0-9.
 * Gọi từ `CombatSystem`, `PlayerActions` và `ItemEffects`. Kiểu chữ theo skill ui-fonts.
 * `clear` xoá mọi số khi đặt lại ván, để số không đứng lại ở thôn hay lọt sang ván mới.
 */
import * as THREE from 'three';

const MAX_NUMBERS = 96;
/** Các ô đầu dành riêng cho số nổi bật, để số của kỹ năng thường không đẩy chúng đi. */
const MAIN_NUMBERS = 32;
/** Số của kỹ năng thường nhỏ và mờ hơn, để đòn chém tay nổi bật. */
const MINOR_STYLE = { scale: 0.62, alpha: 0.5 } as const;
const MAX_DIGITS = 4;
const CELL_WIDTH = 40;
const CELL_HEIGHT = 56;
const LIFETIME = 0.8;

interface FloatingNumber {
  age: number;
  value: number;
  scale: number;
  alpha: number;
  position: THREE.Vector3;
  driftX: number;
}

/**
 * Số sát thương bay lên. Tất cả chữ số vẽ bằng một instanced mesh từ một atlas 0-9, nên chỉ tốn
 * một draw call và không cấp phát bộ nhớ khi đang chơi.
 */
export class DamageNumbers {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  private readonly numbers: FloatingNumber[] = [];
  private readonly glyphs = new THREE.InstancedBufferAttribute(new Float32Array(MAX_NUMBERS * MAX_DIGITS), 1);
  private readonly alphas = new THREE.InstancedBufferAttribute(new Float32Array(MAX_NUMBERS * MAX_DIGITS), 1);
  private readonly right = new THREE.Vector3();
  private readonly digitPosition = new THREE.Vector3();
  private readonly digitScale = new THREE.Vector3();
  private readonly matrix = new THREE.Matrix4();
  private readonly color = new THREE.Color();
  private nextMain = 0;
  private nextMinor = 0;

  constructor() {
    const atlas = new THREE.CanvasTexture(paintDigits());
    atlas.generateMipmaps = false;
    atlas.minFilter = THREE.LinearFilter;
    const material = new THREE.ShaderMaterial({
      uniforms: { uAtlas: { value: atlas } },
      vertexShader: /* glsl */ `
        attribute float aGlyph;
        attribute float aAlpha;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vAlpha;
        void main() {
          vUv = vec2((uv.x + aGlyph) / 10.0, uv.y);
          vTint = instanceColor;
          vAlpha = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uAtlas;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vAlpha;
        void main() {
          // Kênh đỏ của atlas phân biệt ruột chữ (1) với viền tối (0).
          vec4 texel = texture2D(uAtlas, vUv);
          gl_FragColor = vec4(mix(vec3(0.01, 0.01, 0.03), vTint, texel.r), texel.a * vAlpha);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const geometry = new THREE.PlaneGeometry(CELL_WIDTH / CELL_HEIGHT, 1);
    geometry.setAttribute('aGlyph', this.glyphs);
    geometry.setAttribute('aAlpha', this.alphas);
    this.mesh = new THREE.InstancedMesh(geometry, material, MAX_NUMBERS * MAX_DIGITS);
    this.mesh.name = 'damageNumbers';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    for (let i = 0; i < this.mesh.count; i++) this.mesh.setColorAt(i, this.color);
    for (let i = 0; i < MAX_NUMBERS; i++) {
      this.numbers.push({ age: LIFETIME, value: 0, scale: 1, alpha: 1, position: new THREE.Vector3(), driftX: 0 });
    }
  }

  /**
   * Hiện một số tại vị trí cho trước; 0 là mục tiêu miễn nhiễm. Khi hết chỗ, số cũ nhất cùng loại bị thay.
   * @param isMinor số phụ: nhỏ, mờ và không chiếm chỗ của số chính
   */
  spawn(x: number, y: number, z: number, amount: number, color: number, scale = 1, isMinor = false): void {
    let index: number;
    if (isMinor) {
      index = MAIN_NUMBERS + this.nextMinor;
      this.nextMinor = (this.nextMinor + 1) % (MAX_NUMBERS - MAIN_NUMBERS);
    } else {
      index = this.nextMain;
      this.nextMain = (this.nextMain + 1) % MAIN_NUMBERS;
    }
    const item = this.numbers[index];
    item.age = 0;
    item.value = Math.min(10 ** MAX_DIGITS - 1, amount > 0 ? Math.max(1, Math.round(amount)) : 0);
    item.scale = scale * (isMinor ? MINOR_STYLE.scale : 1);
    item.alpha = isMinor ? MINOR_STYLE.alpha : 1;
    item.position.set(x + (Math.random() - 0.5) * 0.35, y, z);
    item.driftX = (Math.random() - 0.5) * 0.8;
    this.color.setHex(color);
    for (let d = 0; d < MAX_DIGITS; d++) this.mesh.setColorAt(index * MAX_DIGITS + d, this.color);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** Cất mọi số đang bay và xoá hình của chúng ngay, kể cả khi `update` không còn được gọi. */
  clear(): void {
    for (const item of this.numbers) item.age = LIFETIME;
    this.update(0, this.mesh.quaternion);
  }

  update(dt: number, facing: THREE.Quaternion): void {
    this.right.set(1, 0, 0).applyQuaternion(facing);
    for (let i = 0; i < MAX_NUMBERS; i++) this.updateNumber(i, dt, facing);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.glyphs.needsUpdate = true;
    this.alphas.needsUpdate = true;
  }

  private updateNumber(index: number, dt: number, facing: THREE.Quaternion): void {
    const item = this.numbers[index];
    item.age += dt;
    const t = Math.min(1, item.age / LIFETIME);
    const isAlive = t < 1;
    // Bật to lúc xuất hiện, bay chậm dần rồi mờ đi.
    const pop = 1 + 0.7 * Math.max(0, 1 - t * 6);
    const size = isAlive ? 0.42 * item.scale * pop : 0;
    const rise = 0.9 * (1 - (1 - t) ** 2);
    const alpha = Math.min(1, (1 - t) * 2.5) * item.alpha;

    const digits = item.value < 10 ? 1 : item.value < 100 ? 2 : item.value < 1000 ? 3 : 4;
    let rest = item.value;
    for (let d = 0; d < MAX_DIGITS; d++) {
      const slot = index * MAX_DIGITS + d;
      const isUsed = d < digits;
      // Đi từ hàng đơn vị (bên phải) sang trái.
      const offset = ((digits - 1) / 2 - d) * size * 0.56 + item.driftX * t;
      this.digitPosition.copy(item.position).addScaledVector(this.right, offset);
      this.digitPosition.y += rise;
      this.digitScale.setScalar(isUsed ? size : 0);
      this.mesh.setMatrixAt(slot, this.matrix.compose(this.digitPosition, facing, this.digitScale));
      this.glyphs.setX(slot, rest % 10);
      this.alphas.setX(slot, alpha);
      rest = Math.floor(rest / 10);
    }
  }
}

function paintDigits(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_WIDTH * 10;
  canvas.height = CELL_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.font = `800 46px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#fff';
  for (let digit = 0; digit < 10; digit++) {
    const x = (digit + 0.5) * CELL_WIDTH;
    ctx.strokeText(String(digit), x, CELL_HEIGHT / 2 + 2);
    ctx.fillText(String(digit), x, CELL_HEIGHT / 2 + 2);
  }
  return canvas;
}
