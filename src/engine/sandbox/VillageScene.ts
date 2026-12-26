/**
 * @file Người trong thôn: vẽ người cha bằng bảng dáng, vòng sáng dưới chân ông, dấu vàng trên đầu khi có chuyện mới, mũi tên chỉ tới ông hoặc cổng thôn, và không cho người chơi đứng chồng lên.
 * Chỉ có hình và khoảng cách, không có luật truyện. `StoryFlow` cập nhật; vị trí và bảng dáng ở `NPCS` trong src/data/story.ts.
 */
import * as THREE from 'three';
import { NPC_FOOT_RINGS } from '../../data/footRings';
import { NPCS, VILLAGE } from '../../data/story';
import { createPartMesh, setCellUv, type Facing } from '../character/CharacterPartsFactory';
import { configureSheetTexture, attemptUrl } from '../core/AssetRegistry';
import { FootRing } from '../entities/FootRing';
import { GoalArrow } from './GoalArrow';

/** Dấu báo có chuyện mới: cao bao nhiêu trên mặt sàn, cỡ, và nhịp nhấp nhô. */
const MARK = { height: 2.95, size: 0.62, bob: 0.09, speed: 3.2 } as const;
/** Lề cắt vào trong mỗi ô, để không lấy nhầm màu của ô bên cạnh. */
const CELL_INSET = 0.001;
/** Hướng mặt chỉ đổi khi người chơi lệch sang bên quá mức này, để không lật qua lật lại lúc đứng ngay trước mặt. */
const TURN_THRESHOLD = 0.4;

export class VillageScene {
  readonly group = new THREE.Group();
  /** Cha có chuyện mới: hiện dấu vàng trên đầu ông và mũi tên chỉ tới ông. Không thì mũi tên chỉ ra cổng. */
  hasNews = false;
  /** Cổng đã khoá thì mũi tên không còn chỗ nào để chỉ. */
  isGateClosed = false;

  private readonly npc = NPCS.father;
  private readonly root = new THREE.Group();
  private readonly billboard = new THREE.Group();
  private readonly mesh = createPartMesh('father');
  private readonly ring = new FootRing(NPC_FOOT_RINGS.father);
  private readonly mark: THREE.Mesh;
  private readonly arrow = new GoalArrow();
  private facing: Facing = -1;
  private time = 0;

  constructor() {
    const { scale, ground, position } = this.npc;
    this.group.name = 'village';
    this.group.visible = false;
    this.mesh.geometry.translate(0, 0.5 - ground, 0);
    this.mesh.scale.setScalar(scale);
    this.mesh.visible = false;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.85).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: paint(64, paintShadow), transparent: true, opacity: 0.4, depthWrite: false }),
    );
    shadow.position.y = 0.05; // Trên mặt đường đất.
    this.mark = new THREE.Mesh(
      new THREE.PlaneGeometry(MARK.size, MARK.size),
      new THREE.MeshBasicMaterial({ map: paint(128, paintMark), transparent: true, depthWrite: false, fog: false }),
    );
    this.billboard.add(this.mesh, this.mark);
    this.root.add(shadow, this.ring.mesh, this.billboard);
    this.root.position.set(position.x, 0, position.z);
    this.group.add(this.root, this.arrow.mesh);
  }

  /** Tải bảng dáng. Hỏng thì trả về false, và người cha chỉ còn dấu trên đầu cùng cái bóng. */
  readonly load = async (attempt: number): Promise<boolean> => {
    try {
      const texture = configureSheetTexture(await new THREE.TextureLoader().loadAsync(attemptUrl(this.npc.sheet, attempt)));
      const { material, customDepthMaterial } = this.mesh;
      material.map?.dispose(); // Lần tải trước về muộn sau khi đã thử lại.
      // Cùng một instance cho cả hai material, để bóng đổ đổi theo từng dáng.
      material.map = customDepthMaterial.map = texture;
      material.needsUpdate = customDepthMaterial.needsUpdate = true;
      this.mesh.visible = true;
      return true;
    } catch {
      return false;
    }
  };

  /** Người chơi đủ gần để nói chuyện. */
  isNear(player: Readonly<THREE.Vector3>): boolean {
    return this.distanceTo(player) <= this.npc.talkRange;
  }

  /** Đẩy người chơi ra khỏi chỗ người cha đang đứng. */
  separate(player: THREE.Vector3, radius: number): void {
    const { x, z } = this.root.position;
    const distance = this.distanceTo(player);
    const minimum = this.npc.radius + radius;
    if (distance >= minimum) return;
    if (distance < 0.001) {
      player.z = z + minimum;
      return;
    }
    const push = minimum / distance;
    player.x = x + (player.x - x) * push;
    player.z = z + (player.z - z) * push;
  }

  update(dt: number, player: Readonly<THREE.Vector3>, orientation: THREE.Quaternion): void {
    this.time += dt;
    this.ring.update(dt);
    this.billboard.quaternion.copy(orientation);
    this.arrow.update(dt, player, this.hasNews ? this.root.position : this.isGateClosed ? null : VILLAGE.gate);
    const isNear = this.isNear(player);
    // Tới gần thì đã có nút nói chuyện, dấu chỉ che mất người chơi đứng phía sau.
    this.mark.visible = this.hasNews && !isNear;
    this.mark.position.y = MARK.height + Math.sin(this.time * MARK.speed) * MARK.bob;
    const { map } = this.mesh.material;
    if (!map) return;
    const hasNoticed = this.distanceTo(player) <= this.npc.noticeRange;
    const { frames, seconds } = hasNoticed ? this.npc.idle : this.npc.work;
    const side = player.x - this.root.position.x;
    if (hasNoticed && Math.abs(side) > TURN_THRESHOLD) this.facing = side > 0 ? 1 : -1;
    setCellUv(map, 4, this.npc.rows, frames[Math.floor(this.time / seconds) % frames.length], this.facing, CELL_INSET);
  }

  private distanceTo({ x, z }: Readonly<THREE.Vector3>): number {
    return Math.hypot(x - this.root.position.x, z - this.root.position.z);
  }
}

function paint(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function paintShadow(ctx: CanvasRenderingContext2D, size: number): void {
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgb(0 0 0 / 100%)');
  gradient.addColorStop(1, 'rgb(0 0 0 / 0%)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
}

/** Dấu chấm than vàng viền sẫm. */
function paintMark(ctx: CanvasRenderingContext2D, size: number): void {
  const x = size / 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 13, 16);
  ctx.lineTo(x + 13, 16);
  ctx.lineTo(x + 7, 76);
  ctx.lineTo(x - 7, 76);
  ctx.closePath();
  ctx.moveTo(x + 11, 98);
  ctx.arc(x, 98, 11, 0, Math.PI * 2);
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#3a2408';
  ctx.stroke();
  ctx.fillStyle = '#ffcf4a';
  ctx.fill();
}
