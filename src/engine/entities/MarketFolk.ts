/**
 * @file Ba người ở Phường thị: chưởng quầy, người giao việc và lão thuyết thư. Vẽ hình đứng có nhịp thở, vòng sáng và bóng dưới chân,
 * dấu vàng trên đầu người giao việc khi có thưởng chưa lĩnh, và cho biết người chơi đang đứng gần ai.
 * `VillageScene` dùng; chỗ đứng và màu ở `MARKET_NPCS` trong src/data/story.ts. Hình hiện là hình tạm vẽ bằng canvas, lời nhắc vẽ ở `.prompt/create-npc-phuong-thi.md`.
 */
import * as THREE from 'three';
import { NPC_FOOT_RINGS } from '../../data/footRings';
import { MARKET_NPC_IDS, MARKET_NPCS, type MarketNpcId } from '../../data/story';
import { FootRing } from './FootRing';

type Spot = Readonly<{ x: number; z: number }>;

const FIGURE = { width: 1.35, height: 2.05, breath: 0.018, speed: 2.1 } as const;
const MARK_HEIGHT = 2.5;

interface Figure {
  id: MarketNpcId;
  billboard: THREE.Group;
  mesh: THREE.Mesh;
  ring: FootRing;
}

export class MarketFolk {
  readonly group = new THREE.Group();
  /** Có thưởng treo chưa lĩnh: hiện dấu vàng trên người giao việc. */
  hasReward = false;

  private readonly figures: Figure[];
  private readonly marker = new THREE.Group();
  private time = 0;

  constructor(markTexture: THREE.Texture) {
    this.figures = MARKET_NPC_IDS.map((id) => {
      const { position } = MARKET_NPCS[id];
      const root = new THREE.Group();
      root.position.set(position.x, 0, position.z);
      const geometry = new THREE.PlaneGeometry(FIGURE.width, FIGURE.height).translate(0, FIGURE.height / 2, 0);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: paintFigure(id), alphaTest: 0.5, side: THREE.DoubleSide }));
      const billboard = new THREE.Group();
      billboard.add(mesh);
      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
      );
      shadow.position.y = 0.05;
      const ring = new FootRing(NPC_FOOT_RINGS[id]);
      root.add(shadow, ring.mesh, billboard);
      this.group.add(root);
      return { id, billboard, mesh, ring };
    });
    const mark = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.62),
      new THREE.MeshBasicMaterial({ map: markTexture, transparent: true, depthWrite: false, fog: false }),
    );
    mark.position.y = MARK_HEIGHT;
    this.marker.position.set(MARKET_NPCS.giao_viec.position.x, 0, MARKET_NPCS.giao_viec.position.z);
    this.marker.add(mark);
    this.group.add(this.marker);
  }

  /** Bảng mà người đứng đủ gần mở ra, người gần nhất thắng. */
  near(player: Spot): (typeof MARKET_NPCS)[MarketNpcId]['opens'] | null {
    let best: (typeof MARKET_NPCS)[MarketNpcId]['opens'] | null = null;
    let closest = Infinity;
    for (const id of MARKET_NPC_IDS) {
      const { position, talkRange, opens } = MARKET_NPCS[id];
      const gap = Math.hypot(player.x - position.x, player.z - position.z);
      if (gap <= talkRange && gap < closest) [best, closest] = [opens, gap];
    }
    return best;
  }

  update(dt: number, orientation: THREE.Quaternion): void {
    this.time += dt;
    for (const [index, { billboard, mesh, ring }] of this.figures.entries()) {
      ring.update(dt);
      billboard.quaternion.copy(orientation);
      mesh.scale.y = 1 + Math.sin(this.time * FIGURE.speed + index * 2) * FIGURE.breath;
    }
    this.marker.visible = this.hasReward;
    this.marker.quaternion.copy(orientation);
    this.marker.position.y = Math.sin(this.time * 3.2) * 0.09;
  }
}

/** Hình tạm: người mặc áo dài, mỗi người một màu áo và một thứ nhận ra được (mũ quả dưa, nón lá, râu bạc cầm quạt). */
function paintFigure(id: MarketNpcId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 132;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;
  const { robe, trim } = MARKET_NPCS[id];
  const shape = (color: string, points: readonly (readonly [number, number])[]): void => {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#1c1410';
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const disc = (color: string, x: number, y: number, radius: number): void => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1c1410';
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  };
  shape('#241a14', [[44, 184], [60, 184], [60, 195], [40, 195]]);
  shape('#241a14', [[72, 184], [88, 184], [92, 195], [72, 195]]);
  shape(robe, [[48, 84], [84, 84], [104, 186], [28, 186]]);
  shape(robe, [[48, 88], [36, 96], [18, 140], [36, 146], [52, 112]]);
  shape(robe, [[84, 88], [96, 96], [114, 140], [96, 146], [80, 112]]);
  shape(trim, [[56, 84], [76, 84], [66, 118]]);
  shape(trim, [[44, 124], [88, 124], [90, 136], [42, 136]]);
  disc('#e8b98c', 27, 146, 7);
  disc('#e8b98c', 105, 146, 7);
  disc('#e8b98c', 66, 62, 24);
  disc('#1c1410', 57, 64, 1);
  disc('#1c1410', 75, 64, 1);
  if (id === 'chuong_quay') {
    shape('#2b1d2a', [[42, 52], [48, 34], [66, 28], [84, 34], [90, 52]]);
    disc(trim, 66, 27, 5);
  } else if (id === 'giao_viec') {
    shape('#b08a4a', [[22, 56], [66, 22], [110, 56]]);
  } else {
    shape('#e9e6dc', [[50, 74], [82, 74], [70, 108]]);
    shape('#d8d4c8', [[44, 52], [52, 36], [80, 36], [88, 52], [66, 44]]);
    shape('#f1e3b8', [[105, 142], [126, 104], [96, 102]]);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
