/**
 * @file Ba người ở Phường thị: chưởng quầy, người giao việc và lão thuyết thư. Vẽ hình đứng có nhịp thở, vòng sáng và bóng dưới chân,
 * dấu vàng trên đầu người giao việc khi có thưởng chưa lĩnh, và cho biết người chơi đang đứng gần ai.
 * `VillageScene` dùng; chỗ đứng và màu ở `MARKET_NPCS` trong src/data/story.ts. Hình là `public/assets/npcs/<mã>.webp` (cắt bằng `build-story-art.mjs npc`), lời nhắc vẽ ở `.prompt/create-npc-phuong-thi.md`.
 */
import * as THREE from 'three';
import { NPC_FOOT_RINGS } from '../../data/footRings';
import { MARKET_NPC_IDS, MARKET_NPCS, type MarketNpcId } from '../../data/story';
import { FootRing } from './FootRing';

type Spot = Readonly<{ x: number; z: number }>;

/** Cao bằng nhau, bề ngang theo tỉ lệ của ảnh. */
const FIGURE = { height: 2, breath: 0.018, speed: 2.1 } as const;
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
      const geometry = new THREE.PlaneGeometry(1, FIGURE.height).translate(0, FIGURE.height / 2, 0);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide }));
      // Ẩn tới khi ảnh về, để không hiện một tấm trắng.
      mesh.visible = false;
      new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}assets/npcs/${id}.webp`, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        mesh.material.map = texture;
        mesh.material.needsUpdate = true;
        mesh.scale.x = (texture.image.width / texture.image.height) * FIGURE.height;
        mesh.visible = true;
      });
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
