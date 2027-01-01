/**
 * @file Người qua lại và người bán hàng của Phường thị: bốn người đi dạo theo vòng đường riêng, hai người bán trà và bánh bao.
 * Chỉ để ngắm: không nói chuyện, không mở bảng nào. Hình đứng có vòng sáng và bóng dưới chân như `MarketFolk`.
 * `VillageScene` sở hữu, chỉ hiện và cập nhật ở Phường thị. Đường đi và nhịp ở WALKERS, VENDORS, PEOPLE trong src/data/market.ts;
 * ảnh cắt bằng scripts/build-market-people.py.
 */
import * as THREE from 'three';
import { NPC_FOOT_RINGS } from '../../data/footRings';
import { PEOPLE, VENDORS, WALKERS, type MarketPersonId } from '../../data/market';
import { FootRing } from './FootRing';

type Spot = Readonly<{ x: number; z: number }>;

interface Person {
  readonly root: THREE.Group;
  readonly billboard: THREE.Group;
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly ring: FootRing;
  readonly frames: number;
}

interface Walker extends Person {
  readonly spec: (typeof WALKERS)[number];
  /** Điểm đang đi tới trong `route`. */
  next: number;
  travelled: number;
}

export class MarketPeople {
  readonly group = new THREE.Group();

  private readonly walkers: Walker[];
  private readonly vendors: (Person & { spec: (typeof VENDORS)[number] })[];
  private time = 0;

  constructor() {
    this.walkers = WALKERS.map((spec) => {
      const person = this.create(spec.id, spec.frames, spec.height);
      const [x, z] = spec.route[spec.start];
      person.root.position.set(x, 0, z);
      return { ...person, spec, next: (spec.start + 1) % spec.route.length, travelled: 0 };
    });
    this.vendors = VENDORS.map((spec) => {
      const person = this.create(spec.id, 2, spec.height);
      person.root.position.set(spec.x, 0, spec.z);
      return { ...person, spec };
    });
  }

  /** Đẩy người chơi ra khỏi chỗ người bán. Người đi dạo tự dừng nên không đẩy. */
  separate(player: THREE.Vector3, radius: number): void {
    const minimum = PEOPLE.radius + radius;
    for (const { spec } of this.vendors) {
      const dx = player.x - spec.x;
      const dz = player.z - spec.z;
      const gap = Math.hypot(dx, dz);
      if (gap >= minimum || gap < 0.001) continue;
      player.x = spec.x + (dx / gap) * minimum;
      player.z = spec.z + (dz / gap) * minimum;
    }
  }

  update(dt: number, player: Spot, orientation: THREE.Quaternion): void {
    this.time += dt;
    for (let index = 0; index < this.walkers.length; index++) this.walk(this.walkers[index], index, dt, player, orientation);
    for (let index = 0; index < this.vendors.length; index++) {
      const vendor = this.vendors[index];
      const { x, z, facing } = vendor.spec;
      const isNear = Math.hypot(player.x - x, player.z - z) <= PEOPLE.greet;
      const isCalling = (this.time + index * PEOPLE.every * 0.5) % PEOPLE.every < PEOPLE.invite;
      this.pose(vendor, isNear || isCalling ? 1 : 0, facing, index, dt, orientation);
    }
  }

  private walk(walker: Walker, index: number, dt: number, player: Spot, orientation: THREE.Quaternion): void {
    const { position } = walker.root;
    const { route, speed, stride } = walker.spec;
    const [x, z] = route[walker.next];
    const dx = x - position.x;
    const dz = z - position.z;
    const left = Math.hypot(dx, dz);
    const px = player.x - position.x;
    const pz = player.z - position.z;
    const isBlocked = Math.hypot(px, pz) < PEOPLE.yield && px * dx + pz * dz > 0;
    if (!isBlocked) {
      const step = Math.min(left, speed * dt);
      if (left > 0) {
        position.x += (dx / left) * step;
        position.z += (dz / left) * step;
      }
      walker.travelled += step;
      if (left - step < 0.01) walker.next = (walker.next + 1) % route.length;
    }
    // Đứng chờ thì dùng khung chân khép, và quay mặt về người đang chắn đường.
    const frame = isBlocked ? 1 : Math.floor(walker.travelled / stride) % walker.frames;
    this.pose(walker, frame, (isBlocked ? px : dx) >= 0 ? 1 : -1, index, dt, orientation);
  }

  private pose(person: Person, frame: number, facing: number, index: number, dt: number, orientation: THREE.Quaternion): void {
    const { billboard, mesh, ring, frames } = person;
    ring.update(dt);
    billboard.quaternion.copy(orientation);
    mesh.scale.y = 1 + Math.sin(this.time * PEOPLE.breathSpeed + index * 2) * PEOPLE.breath;
    const { map } = mesh.material;
    if (!map) return;
    // Lật bằng UV, không lật tấm hình.
    map.repeat.x = facing / frames;
    map.offset.x = (frame + (facing < 0 ? 1 : 0)) / frames;
  }

  private create(id: MarketPersonId, frames: number, height: number): Person {
    const root = new THREE.Group();
    // Ẩn tới khi ảnh về, để không có vòng sáng và bóng đứng trơ.
    root.visible = false;
    const geometry = new THREE.PlaneGeometry(1, height).translate(0, height / 2, 0);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide }));
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}assets/npcs/${id}.webp`, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.repeat.x = 1 / frames;
      mesh.material.map = texture;
      mesh.material.needsUpdate = true;
      mesh.scale.x = (texture.image.width / frames / texture.image.height) * height;
      root.visible = true;
    });
    const billboard = new THREE.Group();
    billboard.add(mesh);
    const ring = new FootRing(NPC_FOOT_RINGS[id]);
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(NPC_FOOT_RINGS[id].radius * 0.8, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    shadow.position.y = 0.05;
    root.add(shadow, ring.mesh, billboard);
    this.group.add(root);
    return { root, billboard, mesh, ring, frames };
  }
}
