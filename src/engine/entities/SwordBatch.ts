/**
 * @file Vẽ nhiều thanh phi kiếm cùng hình bằng một `InstancedMesh`, hình lấy từ ảnh trong public/assets/effects/trieu_khoi/ (thiếu ảnh thì vẽ bằng canvas), mũi kiếm hướng theo +X.
 * Dùng cho đòn có `art: 'sword'` trong enemies.json (boss Triệu Khôi): đạn bay (`EnemyBulletSystem`), kiếm xoay sau lưng, mưa kiếm (`BossSwordArt`).
 */
import * as THREE from 'three';

/** Màu kiếm khí: tia lửa, vệt bay, vết nứt. */
export const SWORD_COLOR = 0x6f8cff;
/** Chiều dài một thanh khi `scale` bằng 1. */
export const SWORD_LENGTH = 1.5;

/** Màu của một thanh: quầng, sống kiếm, lưỡi, chắn tay, chuôi. */
export interface SwordPalette {
  glow: string;
  edge: string;
  blade: string;
  guard: string;
  grip: string;
}

/** Ảnh của một thanh kiếm, mũi sang phải. `aspect` là dài chia cao của tấm phẳng. */
export interface SwordImage {
  url: string;
  aspect: number;
}

export const FLYING_SWORD: SwordImage = { url: '/assets/effects/trieu_khoi/phi_kiem.webp', aspect: 4 };
export const GREAT_SWORD: SwordImage = { url: '/assets/effects/trieu_khoi/cu_kiem.webp', aspect: 3.2 };

export const JADE_SWORD: SwordPalette = { glow: '#4d7bff', edge: '#8fc6ff', blade: '#eefaff', guard: '#e8c56a', grip: '#1d2a55' };
/** Kiếm bị phản lại: xám trắng, để nhuộm theo màu khiên của người chơi. */
export const PALE_SWORD: SwordPalette = { glow: '#bdbdbd', edge: '#e0e0e0', blade: '#ffffff', guard: '#d0d0d0', grip: '#707070' };

const flatTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const UP = new THREE.Vector3(0, 1, 0);
const ROLL = new THREE.Vector3(0, 0, 1);

/** Góc xoay cho thanh kiếm nằm ngang song song mặt sàn, mũi theo hướng (x, z). */
export function lieFlat(out: THREE.Quaternion, x: number, z: number): THREE.Quaternion {
  return out.setFromAxisAngle(UP, -Math.atan2(z, x)).multiply(flatTurn);
}

const roll = new THREE.Quaternion();

/** Góc xoay cho thanh kiếm dựng trong mặt phẳng nhìn về camera. `angle` 0 là mũi sang phải, -PI/2 là chúc xuống. */
export function standUp(out: THREE.Quaternion, billboard: THREE.Quaternion, angle: number): THREE.Quaternion {
  return out.copy(billboard).multiply(roll.setFromAxisAngle(ROLL, angle));
}

/** Mỗi frame: `add` từng thanh rồi `commit`. Geometry, material và texture nằm trong scene nên `SandboxEngine.dispose` tự giải phóng. */
export class SwordBatch {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();

  constructor(name: string, palette: SwordPalette, private readonly capacity: number, image = FLYING_SWORD) {
    // Kích thước canvas cố định từ đầu, vì texture đã lên GPU thì không đổi cỡ được.
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round(512 / image.aspect);
    canvas.getContext('2d')?.drawImage(paintSword(palette), 0, 0, canvas.width, canvas.height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    loadSword(texture, canvas, image.url, palette);
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(SWORD_LENGTH, SWORD_LENGTH / image.aspect),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.02, toneMapped: false }),
      capacity,
    );
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Tạo sẵn instanceColor, để shader không phải compile lại ở lần vẽ đầu.
    for (let i = 0; i < capacity; i++) this.mesh.setColorAt(i, this.color);
    this.mesh.count = 0;
  }

  add(position: THREE.Vector3, rotation: THREE.Quaternion, scale: number, color = 0xffffff): void {
    if (this.count >= this.capacity) return;
    this.mesh.setMatrixAt(this.count, this.matrix.compose(position, rotation, this.scale.setScalar(scale)));
    this.mesh.setColorAt(this.count, this.color.setHex(color));
    this.count++;
  }

  /** Chốt những thanh đã `add` để vẽ, rồi đếm lại từ đầu cho frame sau. */
  commit(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.count = 0;
  }

  /** Xoá hình đang vẽ. */
  clear(): void {
    this.count = 0;
    this.commit();
  }
}

/** Ảnh tải xong thì vẽ đè lên hình canvas, kèm quầng cùng màu. Kiếm bị phản lại thì bỏ màu để còn nhuộm. */
function loadSword(texture: THREE.CanvasTexture, canvas: HTMLCanvasElement, url: string, palette: SwordPalette): void {
  const picture = new Image();
  picture.onload = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    const pad = 8;
    const drawn = Math.min(height - pad * 2, ((width - pad * 2) * picture.height) / picture.width * 1.7); // Kéo dày hơn ảnh gốc, để nhìn rõ lúc hiện nhỏ.
    ctx.clearRect(0, 0, width, height);
    if (palette === PALE_SWORD) ctx.filter = 'grayscale(1) brightness(1.5)';
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 16;
    for (let i = 0; i < 3; i++) ctx.drawImage(picture, pad, (height - drawn) / 2, width - pad * 2, drawn);
    texture.needsUpdate = true;
  };
  picture.src = url;
}

/** Phi kiếm kiểu tiên hiệp: chuôi tua, chắn tay vàng, lưỡi ngọc có sống giữa, quầng kiếm khí. Canvas 256x64. */
function paintSword({ glow, edge, blade, guard, grip }: SwordPalette): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const shape = (color: string, points: readonly (readonly [number, number])[]): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const outline = [[74, 19], [214, 22], [250, 32], [214, 42], [74, 45]] as const;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  shape(edge, outline);
  shape(edge, outline); // Vẽ hai lần cho quầng đậm.
  ctx.shadowBlur = 0;
  shape(blade, [[76, 25], [212, 27], [238, 32], [212, 37], [76, 39]]);
  shape(edge, [[76, 31], [220, 31.5], [220, 32.5], [76, 33]]);
  // Chuôi và núm chuôi.
  shape(grip, [[28, 27], [66, 27], [66, 37], [28, 37]]);
  for (let x = 34; x < 64; x += 9) shape(guard, [[x, 27], [x + 3, 27], [x - 1, 37], [x - 4, 37]]);
  ctx.fillStyle = guard;
  ctx.beginPath();
  ctx.arc(25, 32, 8, 0, Math.PI * 2);
  ctx.fill();
  // Tua kiếm.
  shape(glow, [[20, 30], [2, 22], [8, 31], [2, 34], [12, 36], [4, 45], [21, 35]]);
  // Chắn tay.
  shape(guard, [[62, 12], [72, 16], [80, 27], [80, 37], [72, 48], [62, 52], [68, 38], [68, 26]]);
  return canvas;
}
