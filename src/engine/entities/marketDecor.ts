/**
 * @file Đồ vật cử động của Phường thị: thuyền bập bềnh, dây đèn lồng đung đưa, cờ phướn bay, hơi nước từ quán trà và lò bánh,
 * và tu sĩ ngự kiếm bay ngang. `MarketLife` sở hữu và cập nhật; số liệu ở src/data/market.ts.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BANNERS, BOATS, LANTERN_STRINGS, STEAM, SWORD_FLIGHT } from '../../data/market';
import { ball, box, cone, solid } from './critterArt';

type Spot = Readonly<{ x: number; z: number }>;

const WOOD = 0x553a27;
const DECK = 0xa37b4f;
const THATCH = 0xb59a5c;

/** Chấm tròn mờ dần ra mép, dùng cho quầng đèn và hơi nước. */
function paintPuff(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

function paintBanner(text: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(128, 0);
    ctx.lineTo(128, 320);
    ctx.lineTo(64, 278);
    ctx.lineTo(0, 320);
    ctx.fill();
    ctx.strokeStyle = '#d6b466';
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, 108, 252);
    ctx.fillStyle = '#f3e4b8';
    ctx.font = '700 72px "Noto Serif", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [...text].forEach((char, i) => ctx.fillText(char, 64, 86 + i * 104));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function boat(material: THREE.Material): THREE.Mesh {
  // Lòng thuyền sáu cạnh, mui tranh cong bắc ngang ở giữa.
  const hull = new THREE.CylinderGeometry(1, 0.62, 0.45, 6).toNonIndexed();
  const shapes = [
    solid(hull, WOOD, [2.9, 1, 1.5], [0, 0.18, 0]),
    solid(new THREE.CylinderGeometry(1, 1, 0.06, 6).toNonIndexed(), DECK, [2.6, 1, 1.28], [0, 0.42, 0]),
  ];
  // Nửa ống nằm dọc thuyền, ba vành tre ôm bên ngoài.
  const arch = (radius: number, length: number): THREE.BufferGeometry =>
    new THREE.CylinderGeometry(radius, radius, length, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).toNonIndexed();
  shapes.push(solid(arch(0.8, 1.9), THATCH, [1, 1, 1], [0, 0.42, 0]));
  for (const x of [-0.9, 0, 0.9]) shapes.push(solid(arch(0.85, 0.12), WOOD, [1, 1, 1], [x, 0.42, 0]));
  return new THREE.Mesh(mergeGeometries(shapes), material);
}

interface Banner {
  geometry: THREE.PlaneGeometry;
  phase: number;
}

export class MarketDecor {
  readonly group = new THREE.Group();

  private readonly boats: THREE.Mesh[];
  /** Mỗi dây một nhóm đặt trên đường nối hai cột, xoay quanh đường đó để đung đưa. */
  private readonly strings: THREE.Group[] = [];
  private readonly banners: Banner[] = [];
  private readonly steam: THREE.Sprite[] = [];
  private readonly flyer = new THREE.Group();
  private readonly trail: THREE.Mesh;
  private time = 0;
  private flightWait: number = SWORD_FLIGHT.first;
  private flightX = 0;
  private flightSide = 1;
  private isFlying = false;

  constructor(material: THREE.Material, private readonly random: () => number) {
    const puff = paintPuff();
    this.boats = BOATS.map(({ x, z }) => {
      const mesh = boat(material);
      mesh.position.set(x, 0, z);
      this.group.add(mesh);
      return mesh;
    });
    this.buildStrings(material, puff);
    this.buildBanners(material);
    for (const spot of STEAM.spots) {
      for (let i = 0; i < STEAM.puffs; i++) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xf4f0e8, transparent: true, depthWrite: false }));
        sprite.userData = { spot, offset: i / STEAM.puffs };
        this.steam.push(sprite);
        this.group.add(sprite);
      }
    }
    this.trail = new THREE.Mesh(
      // Dải sáng nhọn dần về đuôi, mũi nằm ở gốc.
      new THREE.ConeGeometry(0.22, 4.5, 8, 1, true).rotateZ(Math.PI / 2).translate(-2.25, 0, 0),
      new THREE.MeshBasicMaterial({ color: SWORD_FLIGHT.trail, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.flyer.add(
      this.trail,
      new THREE.Mesh(mergeGeometries([
        solid(box(), 0xcfefff, [1.5, 0.05, 0.14], [0.1, 0, 0]),
        solid(cone(), 0xcfefff, [0.07, 0.32, 0.03], [0.99, 0, 0], -Math.PI / 2),
        solid(box(), 0xd6b466, [0.06, 0.07, 0.3], [-0.66, 0, 0]),
        solid(cone(), 0x3d5f86, [0.22, 0.62, 0.2], [0, 0.36, 0]),
        solid(ball(), 0xf0c9a0, [0.11, 0.12, 0.11], [0.02, 0.76, 0]),
        solid(ball(), 0x1d1712, [0.12, 0.09, 0.12], [-0.02, 0.84, 0]),
        solid(ball(), 0x2d4868, [0.3, 0.05, 0.08], [-0.28, 0.48, 0], -0.25),
      ]), material),
    );
    this.flyer.visible = false;
    this.group.add(this.flyer);
  }

  private buildStrings(material: THREE.Material, puff: THREE.Texture): void {
    const { height, sag, count, color, glow, spans } = LANTERN_STRINGS;
    const poles: THREE.BufferGeometry[] = [];
    const lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const halo = new THREE.SpriteMaterial({ map: puff, color: glow, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
    const cord = new THREE.LineBasicMaterial({ color: 0x2a1c14 });
    const lantern = mergeGeometries([
      solid(ball(), color, [0.19, 0.22, 0.19], [0, -0.27, 0]),
      solid(box(), 0xd6b466, [0.15, 0.05, 0.15], [0, -0.06, 0]),
      solid(box(), 0xd6b466, [0.13, 0.05, 0.13], [0, -0.49, 0]),
      solid(box(), 0xd6b466, [0.025, 0.16, 0.025], [0, -0.58, 0]),
    ]);
    for (const [[ax, az], [bx, bz]] of spans) {
      for (const [x, z] of [[ax, az], [bx, bz]]) {
        poles.push(solid(box(), WOOD, [0.16, height, 0.16], [x, height / 2, z]), solid(box(), 0xd6b466, [0.24, 0.12, 0.24], [x, height, z]));
      }
      const dx = bx - ax;
      const dz = bz - az;
      const length = Math.hypot(dx, dz);
      const pivot = new THREE.Group();
      pivot.position.set((ax + bx) / 2, height, (az + bz) / 2);
      pivot.rotation.order = 'YXZ';
      pivot.rotation.y = Math.atan2(-dz, dx);
      const drop = (t: number): number => -sag * 4 * t * (1 - t);
      const points = Array.from({ length: 17 }, (_, i) => new THREE.Vector3((i / 16 - 0.5) * length, drop(i / 16), 0));
      pivot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), cord));
      for (let i = 0; i < count; i++) {
        const t = (i + 1) / (count + 1);
        const mesh = new THREE.Mesh(lantern, lit);
        mesh.position.set((t - 0.5) * length, drop(t), 0);
        const shine = new THREE.Sprite(halo);
        shine.position.set(mesh.position.x, mesh.position.y - 0.27, 0);
        shine.scale.setScalar(0.95);
        pivot.add(mesh, shine);
      }
      this.strings.push(pivot);
      this.group.add(pivot);
    }
    this.group.add(new THREE.Mesh(mergeGeometries(poles), material));
  }

  private buildBanners(material: THREE.Material): void {
    const posts: THREE.BufferGeometry[] = [];
    for (const [index, { x, z, text, color }] of BANNERS.entries()) {
      posts.push(
        solid(box(), WOOD, [0.12, 3.5, 0.12], [x, 1.75, z]),
        solid(box(), WOOD, [0.82, 0.08, 0.08], [x + 0.36, 3.38, z]),
        solid(ball(), 0xd6b466, [0.1, 0.1, 0.1], [x, 3.56, z]),
      );
      // Mép trên cờ nằm ở gốc, để chỉ phần dưới bay.
      const geometry = new THREE.PlaneGeometry(0.68, 1.7, 4, 8).translate(0, -0.85, 0);
      const cloth = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: paintBanner(text, color), alphaTest: 0.5, side: THREE.DoubleSide }));
      cloth.position.set(x + 0.42, 3.33, z);
      cloth.frustumCulled = false;
      this.banners.push({ geometry, phase: index * 1.9 });
      this.group.add(cloth);
    }
    this.group.add(new THREE.Mesh(mergeGeometries(posts), material));
  }

  update(dt: number, player: Spot): void {
    this.time += dt;
    for (const [index, mesh] of this.boats.entries()) {
      const t = this.time * 1.3 + BOATS[index].phase;
      mesh.position.y = Math.sin(t) * 0.05;
      mesh.rotation.set(Math.sin(t * 0.8) * 0.035, 0, Math.sin(t * 0.6 + 1) * 0.018);
    }
    for (const [index, pivot] of this.strings.entries()) pivot.rotation.x = Math.sin(this.time * 1.4 + index * 2.1) * LANTERN_STRINGS.sway;
    this.waveBanners();
    this.puffSteam();
    this.fly(dt, player);
  }

  private waveBanners(): void {
    for (const { geometry, phase } of this.banners) {
      const position = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        const hang = -position.getY(i) / 1.7; // 0 ở xà treo, 1 ở đuôi cờ
        position.setZ(i, Math.sin(this.time * 2.6 + phase + hang * 4 + position.getX(i) * 2) * 0.16 * hang);
      }
      position.needsUpdate = true;
    }
  }

  private puffSteam(): void {
    const { rise, seconds, size, strength } = STEAM;
    for (const sprite of this.steam) {
      const { spot: [x, y, z], offset } = sprite.userData as { spot: readonly [number, number, number]; offset: number };
      const t = (this.time / seconds + offset) % 1;
      sprite.position.set(x + Math.sin(t * 5 + offset * 9) * 0.12 + t * 0.2, y + t * rise, z);
      sprite.scale.setScalar(size[0] + (size[1] - size[0]) * t);
      sprite.material.opacity = strength * Math.sin(Math.PI * t);
    }
  }

  private fly(dt: number, player: Spot): void {
    const { wait, speed, span, height, behind } = SWORD_FLIGHT;
    if (!this.isFlying) {
      this.flightWait -= dt;
      if (this.flightWait > 0) return;
      this.isFlying = this.flyer.visible = true;
      this.flightSide = this.random() < 0.5 ? 1 : -1;
      this.flightX = -span * this.flightSide;
      this.flyer.position.set(player.x + this.flightX, height, player.z - behind);
      this.flyer.rotation.y = this.flightSide > 0 ? 0 : Math.PI;
    }
    this.flightX += speed * this.flightSide * dt;
    this.flyer.position.x += speed * this.flightSide * dt;
    this.flyer.position.y = height + Math.sin(this.time * 2.2) * 0.25;
    this.trail.scale.x = 0.85 + Math.sin(this.time * 17) * 0.15;
    if (this.flightX * this.flightSide < span) return;
    this.isFlying = this.flyer.visible = false;
    this.flightWait = wait[0] + this.random() * (wait[1] - wait[0]);
  }
}
