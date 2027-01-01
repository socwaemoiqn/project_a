/**
 * @file Người và chỗ bấm được trong thôn: vẽ người cha bằng bảng dáng, vòng sáng dưới chân ông, dấu vàng trên người đang có chuyện mới, mũi tên chỉ tới việc cần làm, và không cho người chơi đứng chồng lên.
 * Viên châu của Tư Đồ Nam vẽ ở `SpiritPearl`, đài bế quan ở `SeclusionAltar`, gian Thương Các ở `MarketStall`, ba người ở Phường thị ở `MarketFolk`, sinh vật và đồ cử động của chợ ở `MarketLife`, người qua lại và người bán hàng ở `MarketPeople`, truyền tống trận ở `TeleportArray`.
 * Chỉ có hình và khoảng cách, không có luật truyện. `StoryFlow` cập nhật; vị trí và bảng dáng ở `NPCS` trong src/data/story.ts.
 */
import * as THREE from 'three';
import { NPC_FOOT_RINGS } from '../../data/footRings';
import { BOARD, HUBS, MARKET_NPC_IDS, MARKET_NPCS, NPCS, PEARL, PORTAL, SECLUSION, SHOP, VILLAGE, type HubId, type NpcId } from '../../data/story';
import { createPartMesh, setCellUv, type Facing } from '../character/CharacterPartsFactory';
import { configureSheetTexture, attemptUrl } from '../core/AssetRegistry';
import { FootRing } from '../entities/FootRing';
import { MarketFolk } from '../entities/MarketFolk';
import { MarketLife } from '../entities/MarketLife';
import { MarketPeople } from '../entities/MarketPeople';
import { MarketStall } from '../entities/MarketStall';
import { SeclusionAltar } from '../entities/SeclusionAltar';
import { SpiritPearl } from '../entities/SpiritPearl';
import { TeleportArray } from '../entities/TeleportArray';
import { GoalArrow } from './GoalArrow';

/** Dấu báo có chuyện mới: cao bao nhiêu trên mặt sàn, cỡ, và nhịp nhấp nhô. */
const MARK = { height: { father: 2.95, situ_nan: 2.15 }, size: 0.62, bob: 0.09, speed: 3.2 } as const;
/** Lề cắt vào trong mỗi ô, để không lấy nhầm màu của ô bên cạnh. */
const CELL_INSET = 0.001;
/** Hướng mặt chỉ đổi khi người chơi lệch sang bên quá mức này, để không lật qua lật lại lúc đứng ngay trước mặt. */
const TURN_THRESHOLD = 0.4;

export class VillageScene {
  readonly group = new THREE.Group();
  /** Người có chuyện mới: hiện dấu vàng trên đầu và mũi tên chỉ tới đó. Null thì mũi tên chỉ ra cổng, hoặc truyền tống trận. */
  news: NpcId | null = null;
  /** Cổng đã khoá thì mũi tên chỉ tới truyền tống trận. */
  isGateClosed = false;
  /** Chưa nhặt được Thiên Nghịch Châu thì sân không có viên châu: không vẽ, không nói chuyện, không cản đường. */
  hasPearl = false;

  private readonly npc = NPCS.father;
  private readonly root = new THREE.Group();
  private readonly billboard = new THREE.Group();
  private readonly mesh = createPartMesh('father');
  private readonly ring = new FootRing(NPC_FOOT_RINGS.father);
  private readonly mark: THREE.Mesh;
  /** Giữ dấu vàng quay về camera, dời tới người đang có chuyện mới. */
  private readonly marker = new THREE.Group();
  private readonly arrow = new GoalArrow();
  private readonly pearl = new SpiritPearl();
  private readonly portal = new TeleportArray();
  private readonly altar = new SeclusionAltar();
  private readonly stall = new MarketStall();
  private readonly folk = new MarketFolk(paint(128, paintMark));
  private readonly life = new MarketLife();
  private readonly people = new MarketPeople();
  private hub: HubId = 'village';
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
    this.billboard.add(this.mesh);
    this.marker.add(this.mark);
    this.root.add(shadow, this.ring.mesh, this.billboard);
    this.root.position.set(position.x, 0, position.z);
    this.group.add(this.root, this.marker, this.pearl.group, this.portal.group, this.altar.group, this.stall.group, this.folk.group, this.life.group, this.people.group, this.arrow.mesh);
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

  /** Dời mọi thứ tới chỗ của nơi nghỉ này. Người cha và động phủ chỉ có ở thôn. */
  setHub(hub: HubId): void {
    this.hub = hub;
    const { portal, shop, pearl } = HUBS[hub];
    this.root.visible = this.altar.group.visible = hub === 'village';
    this.folk.group.visible = this.life.group.visible = this.people.group.visible = hub === 'market';
    for (const [group, spot] of [[this.portal.group, portal], [this.stall.group, shop], [this.pearl.group, pearl]] as const) {
      group.position.set(spot.x, group.position.y, spot.z);
    }
  }

  /** Còn thưởng treo chưa lĩnh, `StoryFlow` đặt. */
  set hasReward(value: boolean) {
    this.folk.hasReward = value;
  }

  /** Người hoặc trận mà người chơi đứng đủ gần để bấm F, chọn cái gần nhất. */
  nearest(player: Readonly<THREE.Vector3>): NpcId | 'portal' | 'seclusion' | 'shop' | 'board' | 'memory' | null {
    const { portal, shop, pearl: orb, board } = HUBS[this.hub];
    const isVillage = this.hub === 'village';
    const father = isVillage ? distance(player, this.npc.position) : Infinity;
    const pearl = this.hasPearl ? distance(player, orb) : Infinity;
    if (father <= this.npc.talkRange && father <= pearl) return 'father';
    const altar = isVillage ? distance(player, SECLUSION.position) : Infinity;
    if (pearl <= PEARL.talkRange && pearl <= altar) return 'situ_nan';
    if (altar <= SECLUSION.talkRange) return 'seclusion';
    const folk = this.hub === 'market' ? this.folk.near(player) : null;
    if (folk) return folk;
    if (distance(player, shop) <= SHOP.talkRange) return 'shop';
    if (board && distance(player, board) <= BOARD.talkRange) return 'board';
    return distance(player, portal) <= PORTAL.radius ? 'portal' : null;
  }

  /** Đẩy người chơi ra khỏi chỗ người cha, viên châu và gian Thương Các. */
  separate(player: THREE.Vector3, radius: number): void {
    const { shop, pearl } = HUBS[this.hub];
    if (this.hub === 'village') pushOut(player, this.npc.position, this.npc.radius + radius);
    if (this.hasPearl) pushOut(player, pearl, PEARL.radius + radius);
    pushOut(player, shop, SHOP.radius + radius);
    if (this.hub !== 'market') return;
    for (const id of MARKET_NPC_IDS) pushOut(player, MARKET_NPCS[id].position, MARKET_NPCS[id].radius + radius);
    this.people.separate(player, radius);
  }

  update(dt: number, player: Readonly<THREE.Vector3>, orientation: THREE.Quaternion): void {
    this.time += dt;
    this.ring.update(dt);
    this.billboard.quaternion.copy(orientation);
    this.pearl.group.visible = this.hasPearl;
    this.pearl.update(dt);
    this.portal.update(dt, orientation);
    this.folk.update(dt, orientation);
    if (this.hub === 'market') {
      this.life.update(dt, player);
      this.people.update(dt, player, orientation);
    }
    this.altar.update(dt);
    const { news } = this;
    const { portal, pearl } = HUBS[this.hub];
    const teller = news && (news === 'situ_nan' ? pearl : this.npc.position);
    this.arrow.update(dt, player, teller ?? (this.hub === 'market' || this.isGateClosed ? portal : VILLAGE.gate));
    // Tới gần thì đã có nút nói chuyện, dấu chỉ che mất người chơi đứng phía sau.
    this.mark.visible = news !== null && this.nearest(player) !== news;
    if (news && teller) {
      this.marker.position.set(teller.x, 0, teller.z);
      this.marker.quaternion.copy(orientation);
      this.mark.position.y = MARK.height[news] + Math.sin(this.time * MARK.speed) * MARK.bob;
    }
    const { map } = this.mesh.material;
    if (!map || this.hub !== 'village') return;
    const hasNoticed = distance(player, this.npc.position) <= this.npc.noticeRange;
    const { frames, seconds } = hasNoticed ? this.npc.idle : this.npc.work;
    const side = player.x - this.root.position.x;
    if (hasNoticed && Math.abs(side) > TURN_THRESHOLD) this.facing = side > 0 ? 1 : -1;
    setCellUv(map, 4, this.npc.rows, frames[Math.floor(this.time / seconds) % frames.length], this.facing, CELL_INSET);
  }
}

type Spot = Readonly<{ x: number; z: number }>;

const distance = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

function pushOut(player: THREE.Vector3, { x, z }: Spot, minimum: number): void {
  const gap = distance(player, { x, z });
  if (gap >= minimum) return;
  if (gap < 0.001) {
    player.z = z + minimum;
    return;
  }
  const push = minimum / gap;
  player.x = x + (player.x - x) * push;
  player.z = z + (player.z - z) * push;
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
