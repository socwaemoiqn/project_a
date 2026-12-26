/**
 * @file Vẽ các vật tương tác trên sân: mỗi loại một `InstancedMesh`, chung một lớp bóng dưới chân, và các mảnh vỡ văng ra.
 * `EnvironmentSystem` điều khiển, hình lấy từ propArt.ts và debrisArt.ts. Chỉ có hình, không có luật chơi.
 */
import * as THREE from 'three';
import { PROP_IDS, PROPS, type DebrisPart, type DebrisShape, type PropId } from '../../data/environment';
import { DEBRIS_ART } from './debrisArt';
import { PROP_ART } from './propArt';

/** Số vật nhiều nhất của cả sân. */
const MAX_PROPS = 48;
/** Số mảnh vỡ nhiều nhất cùng lúc. Đầy thì mảnh mới thay mảnh cũ nhất. */
const MAX_PIECES = 64;
const GRAVITY = 13;
const PIECE_FLOOR = 0.03;
/** Mảnh nằm lại trên sàn một lúc rồi mới nhỏ dần. */
const PIECE_LIFE = 2.6;
const DEBRIS_SHAPES = Object.keys(DEBRIS_ART) as DebrisShape[];
/** Độ đậm ở tâm bóng. Mép mờ dần, nên đậm hơn bóng bake sẵn của sân thì nhìn mới bằng nhau. */
const SHADOW_OPACITY = 0.6;

/** Phần của một vật mà lớp này cần để vẽ. */
export interface PropView {
  readonly id: PropId;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  /** 0 là đang vỡ, không vẽ. */
  readonly scale: number;
  /** Nghiêng quanh trục z, tính bằng radian. */
  readonly tilt: number;
  /** Góc ngã (radian) về phía (leanX, leanZ), dành cho cây đổ. */
  readonly lean: number;
  readonly leanX: number;
  readonly leanZ: number;
}

interface Piece {
  life: number;
  size: number;
  spin: number;
  shape: DebrisShape;
  color: number;
  hasLanded: boolean;
  readonly axis: THREE.Vector3;
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  readonly rotation: THREE.Quaternion;
  /** Tư thế nằm úp trên sàn. */
  readonly flat: THREE.Quaternion;
}

export class PropRenderer {
  readonly group = new THREE.Group();
  private readonly meshes = {} as Record<PropId, THREE.InstancedMesh>;
  private readonly shadows: THREE.InstancedMesh;
  private readonly debris = {} as Record<DebrisShape, THREE.InstancedMesh>;
  private readonly pieces: Piece[] = Array.from({ length: MAX_PIECES }, () => ({
    life: 0, size: 0, spin: 0, shape: 'shard', color: 0, hasLanded: false,
    axis: new THREE.Vector3(), position: new THREE.Vector3(), velocity: new THREE.Vector3(), rotation: new THREE.Quaternion(), flat: new THREE.Quaternion(),
  }));
  private nextPiece = 0;
  private livePieces = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly place = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly size = new THREE.Vector3();
  private readonly tint = new THREE.Color();
  private readonly topple = new THREE.Quaternion();

  /** @param random số ngẫu nhiên 0..1 riêng của môi trường, để hiệu ứng không làm lệch vết của `npm run trace` */
  constructor(private readonly random: () => number) {
    this.group.name = 'props';
    const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    for (const id of PROP_IDS) this.meshes[id] = this.add(new THREE.InstancedMesh(PROP_ART[id](), solid, MAX_PROPS));
    this.shadows = this.add(new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: paintBlobShadow(), color: 0x000000, transparent: true, opacity: SHADOW_OPACITY, depthWrite: false }),
      MAX_PROPS,
    ));
    this.shadows.receiveShadow = false;
    const chips = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    for (const shape of DEBRIS_SHAPES) {
      const mesh = this.add(new THREE.InstancedMesh(DEBRIS_ART[shape](), chips, MAX_PIECES));
      // Tạo sẵn instanceColor, để shader không phải compile lại ở lần vỡ đầu.
      for (let i = 0; i < MAX_PIECES; i++) mesh.setColorAt(i, this.tint);
      this.debris[shape] = mesh;
    }
  }

  /** Vẽ lại các vật. Chỉ cần gọi khi có vật vừa đổi. `sun` là hướng nắng của sân. */
  draw(props: readonly PropView[], sun: readonly [number, number, number]): void {
    for (const id of PROP_IDS) this.meshes[id].count = 0;
    this.shadows.count = 0;
    const heading = Math.atan2(sun[2], -sun[0]);
    const slope = Math.hypot(sun[0], sun[2]) / sun[1];
    for (const { id, x, z, yaw, scale, tilt, lean, leanX, leanZ } of props) {
      if (scale <= 0 || this.shadows.count >= MAX_PROPS) continue;
      const mesh = this.meshes[id];
      this.turn.setFromEuler(this.euler.set(0, yaw, tilt, 'ZYX'));
      const { radius, height } = PROPS[id];
      if (lean > 0) this.turn.premultiply(this.topple.setFromAxisAngle(this.place.set(leanZ, 0, -leanX), lean));
      mesh.setMatrixAt(mesh.count++, this.matrix.compose(this.place.set(x, Math.sin(lean) * radius * 0.45 * scale, z), this.turn, this.size.setScalar(scale)));
      // Bóng kéo dài ra phía khuất nắng.
      const isDown = lean > 0.8;
      const length = height * scale * (isDown ? Math.sin(lean) : slope * Math.cos(lean));
      const angle = isDown ? Math.atan2(-leanZ, leanX) : heading;
      this.turn.setFromEuler(this.euler.set(0, angle, 0, 'XYZ'));
      this.place.set(x + Math.cos(angle) * length / 2, 0.012, z - Math.sin(angle) * length / 2);
      this.size.set(length + radius * 2.6 * scale, 1, radius * 2.6 * scale);
      this.shadows.setMatrixAt(this.shadows.count++, this.matrix.compose(this.place, this.turn, this.size));
    }
    for (const id of PROP_IDS) this.meshes[id].instanceMatrix.needsUpdate = true;
    this.shadows.instanceMatrix.needsUpdate = true;
  }

  /** Văng mảnh vỡ ra quanh một điểm, lệch về phía (directionX, directionZ) đã chuẩn hoá. */
  shatter(x: number, z: number, height: number, directionX: number, directionZ: number, parts: readonly DebrisPart[], scale: number): void {
    const { random } = this;
    for (const { shape, count, size, colors } of parts) {
      for (let i = 0; i < count; i++) {
        const piece = this.pieces[this.nextPiece];
        this.nextPiece = (this.nextPiece + 1) % MAX_PIECES;
        const angle = ((i + random()) / count) * Math.PI * 2;
        const speed = 0.8 + random() * 1.6;
        piece.position.set(x + Math.cos(angle) * 0.2, height * (0.25 + random() * 0.6), z + Math.sin(angle) * 0.2);
        piece.velocity.set(Math.cos(angle) * speed + directionX * 1.5, 1.6 + random() * 2, Math.sin(angle) * speed + directionZ * 1.5);
        piece.axis.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
        piece.spin = 5 + random() * 8;
        piece.rotation.setFromAxisAngle(piece.axis, random() * 6);
        piece.flat.setFromEuler(this.euler.set(0, random() * Math.PI * 2, 0, 'XYZ'));
        piece.size = size * scale * (0.7 + random() * 0.5);
        piece.life = PIECE_LIFE * (0.75 + random() * 0.25);
        piece.shape = shape;
        piece.color = colors[i % colors.length];
        piece.hasLanded = false;
      }
    }
    this.livePieces = MAX_PIECES;
  }

  clearDebris(): void {
    for (const piece of this.pieces) piece.life = 0;
    this.livePieces = 0;
    for (const shape of DEBRIS_SHAPES) this.debris[shape].count = 0;
  }

  /** Mảnh vỡ bay, nảy một cái, nằm xuống sàn rồi nhỏ dần. */
  update(dt: number): void {
    if (this.livePieces === 0) return;
    this.livePieces = 0;
    for (const shape of DEBRIS_SHAPES) this.debris[shape].count = 0;
    for (const piece of this.pieces) {
      piece.life -= dt;
      if (piece.life <= 0) continue;
      this.livePieces++;
      const { position, velocity, rotation } = piece;
      velocity.y -= GRAVITY * dt;
      position.addScaledVector(velocity, dt);
      if (position.y < PIECE_FLOOR) {
        position.y = PIECE_FLOOR;
        velocity.set(velocity.x * 0.4, Math.abs(velocity.y) * 0.25, velocity.z * 0.4);
        piece.hasLanded = true;
      }
      if (piece.hasLanded) rotation.slerp(piece.flat, Math.min(1, dt * 12));
      else rotation.premultiply(this.turn.setFromAxisAngle(piece.axis, piece.spin * dt));
      const mesh = this.debris[piece.shape];
      mesh.setColorAt(mesh.count, this.tint.set(piece.color));
      mesh.setMatrixAt(mesh.count++, this.matrix.compose(position, rotation, this.size.setScalar(piece.size * Math.min(1, piece.life * 3))));
    }
    for (const shape of DEBRIS_SHAPES) {
      const mesh = this.debris[shape];
      if (mesh.count === 0) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  /** Vật tự có bóng riêng nên không đổ bóng động: khung bóng của mặt trời dời theo người chơi, bóng sẽ hiện mất đột ngột ở rìa. */
  private add(mesh: THREE.InstancedMesh): THREE.InstancedMesh {
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.count = 0;
    this.group.add(mesh);
    return mesh;
  }
}

/** Đốm tròn mờ dần ra mép. */
export function paintBlobShadow(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.6, 'rgba(255,255,255,0.85)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}
