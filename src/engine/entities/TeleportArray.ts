/**
 * @file Phần động của truyền tống trận giữa thôn: trận đồ bát quái xoay chậm trên mặt đài, cột sáng mờ, tinh thể lơ lửng với hai vòng
 * phù văn, và đốm linh khí bay lên. Đài đá và tám trụ nằm trong `props.glb` (scripts/blender/village.py).
 * `VillageScene` sở hữu và cập nhật; vị trí và số liệu ở `PORTAL` trong src/data/story.ts, `VillageHUD` mở bảng Chọn Ải.
 */
import * as THREE from 'three';
import { PORTAL } from '../../data/story';
import { drawTrigrams } from '../core/bagua';

/** Ngay trên mặt đài của thôn, dưới vòng sáng của nhân vật. */
const HEIGHT = 0.045;

type Flat = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

export class TeleportArray {
  readonly group = new THREE.Group();

  private readonly floor: Flat;
  private readonly beam: Flat;
  private readonly crystal: Flat;
  private readonly rings: readonly Flat[];
  private readonly motes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private time = 0;

  constructor() {
    const { position, radius, color, beam, beamWidth, crystal, motes } = PORTAL;
    this.group.name = 'teleportArray';
    this.group.position.set(position.x, HEIGHT, position.z);
    const material = (map: THREE.Texture | null, opacity = 1): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({
      map, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), material(paint(1024, 1024, paintArray)));
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(beamWidth, beam).translate(0, beam / 2, 0), material(paint(128, 256, paintBeam)));
    // Tinh thể đặc, hai sắc mặt sáng tối cho thấy rõ khối.
    const gem = new THREE.OctahedronGeometry(crystal.size).scale(1, 1.8, 1).toNonIndexed();
    const shades = new Float32Array(gem.attributes.position.count * 3);
    for (let i = 0; i < gem.attributes.position.count; i++) shades.fill(0.55 + 0.45 * ((Math.floor(i / 3) * 3) % 8) / 7, i * 3, i * 3 + 3);
    gem.setAttribute('color', new THREE.BufferAttribute(shades, 3));
    this.crystal = new THREE.Mesh(gem, new THREE.MeshBasicMaterial({ color: 0xa8ecff, vertexColors: true, toneMapped: false }));
    this.rings = [[1.25, 0.035, 0.3], [1.7, 0.025, -0.4]].map(([size, tube, tilt]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(size, tube, 6, 64), material(null, 0.85));
      ring.rotation.order = 'YXZ';
      ring.rotation.x = Math.PI / 2 + tilt;
      return ring;
    });
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.BufferAttribute(new Float32Array(motes.count * 3), 3));
    this.motes = new THREE.Points(points, new THREE.PointsMaterial({
      color, size: motes.size, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    this.motes.frustumCulled = false; // Toạ độ đổi mỗi khung hình, khối bao tính sẵn không còn đúng.
    this.group.add(this.floor, this.beam, this.crystal, ...this.rings, this.motes);
    this.moveMotes();
  }

  update(dt: number, orientation: THREE.Quaternion): void {
    const { opacity, spin, beamOpacity, crystal } = PORTAL;
    this.time += dt;
    const pulse = Math.sin(this.time * 1.6);
    this.floor.rotation.y += spin * dt;
    this.floor.material.opacity = opacity * (0.88 + pulse * 0.12);
    this.beam.quaternion.copy(orientation);
    this.beam.material.opacity = beamOpacity * (0.8 + pulse * 0.2);
    const height = crystal.height + Math.sin(this.time * 1.3) * crystal.bob;
    this.crystal.position.y = height;
    this.crystal.rotation.y += dt * 0.8;
    this.rings.forEach((ring, i) => {
      ring.position.y = height;
      ring.rotation.y += dt * (i ? -0.5 : 0.7);
    });
    this.moveMotes();
  }

  /** Đốm thứ `i` đi một vòng từ mặt đài lên đỉnh rồi lặp lại. Vị trí tính theo công thức, không cần giữ trạng thái. */
  private moveMotes(): void {
    const { radius, motes } = PORTAL;
    const position = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < motes.count; i++) {
      const angle = i * 2.39996;
      const reach = radius * 0.95 * Math.sqrt((i + 0.5) / motes.count);
      const rise = (i * 0.618 + (this.time * motes.speed) / motes.height) % 1;
      position.setXYZ(i, Math.cos(angle) * reach, rise * motes.height, Math.sin(angle) * reach);
    }
    position.needsUpdate = true;
  }
}

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function paintArray(ctx: CanvasRenderingContext2D, size: number): void {
  const half = size / 2;
  ctx.translate(half, half);
  ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 12;
  const circle = (radius: number, width: number): void => {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, half * radius, 0, Math.PI * 2);
    ctx.stroke();
  };
  for (const [radius, width] of [[0.96, 8], [0.91, 3], [0.77, 7], [0.29, 6], [0.17, 4]] as const) circle(radius, width);
  drawTrigrams(ctx, half * 0.61, half * 0.2, half * 0.03);
  // Sao sáu cánh: hai tam giác ngược nhau.
  ctx.lineWidth = 4;
  for (const turn of [-Math.PI / 2, Math.PI / 2]) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) ctx.lineTo(Math.cos(turn + (i * Math.PI * 2) / 3) * half * 0.74, Math.sin(turn + (i * Math.PI * 2) / 3) * half * 0.74);
    ctx.closePath();
    ctx.stroke();
  }
}

/** Sáng nhất ở chân, mờ dần lên trên và ra hai bên. */
function paintBeam(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const across = ctx.createLinearGradient(0, 0, width, 0);
  across.addColorStop(0, 'rgb(255 255 255 / 0%)');
  across.addColorStop(0.5, 'rgb(255 255 255 / 100%)');
  across.addColorStop(1, 'rgb(255 255 255 / 0%)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, width, height);
  const up = ctx.createLinearGradient(0, 0, 0, height);
  up.addColorStop(0, 'rgb(0 0 0 / 0%)');
  up.addColorStop(1, 'rgb(0 0 0 / 100%)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = up;
  ctx.fillRect(0, 0, width, height);
}
