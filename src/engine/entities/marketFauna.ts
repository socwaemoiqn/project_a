/**
 * @file Sinh vật của Phường thị mà `CritterHerd` không lo được: đàn bồ câu bay lên khi có người tới, vịt bơi, hạc đứng rỉa lông và cá nhảy.
 * Hình ghép khối ít mặt như critterArt.ts; mỗi loại dùng `InstancedMesh` nên cả đàn chỉ tốn vài lần vẽ. `MarketLife` sở hữu và cập nhật.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CRANES, DUCKS, FISH, PIGEONS } from '../../data/market';
import { ball, box, cone, solid } from './critterArt';
import { paintBlobShadow } from './PropRenderer';

type Spot = Readonly<{ x: number; z: number }>;
type Random = () => number;

/** Chỗ ghép tạm cho một bản trong `InstancedMesh`, dùng chung để không cấp phát theo frame. */
const POSE = new THREE.Object3D();
POSE.rotation.order = 'YZX';

function place(mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, scale = 1): void {
  POSE.position.set(x, y, z);
  POSE.rotation.set(roll, yaw, pitch);
  POSE.scale.setScalar(scale);
  POSE.updateMatrix();
  mesh.setMatrixAt(index, POSE.matrix);
}

function flock(shapes: THREE.BufferGeometry[], count: number, material: THREE.Material): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(mergeGeometries(shapes), material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return mesh;
}

const between = (random: Random, [low, high]: readonly [number, number]): number => low + random() * (high - low);

interface Pigeon {
  readonly homeX: number;
  readonly homeZ: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  mode: 'feed' | 'walk' | 'fly' | 'gone' | 'land';
  timer: number;
}

const BIRD_SHADOW = 0.03;

export class MarketFauna {
  readonly group = new THREE.Group();

  private readonly pigeons: Pigeon[] = [];
  private readonly bodies: THREE.InstancedMesh;
  private readonly wings: readonly [THREE.InstancedMesh, THREE.InstancedMesh];
  private readonly shadows: THREE.InstancedMesh;
  private readonly ducks: THREE.InstancedMesh;
  private readonly wakes: THREE.InstancedMesh;
  private readonly craneBodies: THREE.InstancedMesh;
  private readonly craneNecks: THREE.InstancedMesh;
  private readonly fish: THREE.Mesh;
  private readonly splash: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private time = 0;
  private wait: number = FISH.wait[0];
  /** Tiến độ cú nhảy 0..1, từ 1 trở lên là đang chờ. */
  private leap = 1;
  private splashAge = 1;
  private readonly leapFrom = { x: 0, z: 0, dir: 0 };

  constructor(material: THREE.Material, private readonly random: Random) {
    const total = PIGEONS.flocks.reduce((sum, { count }) => sum + count, 0);
    for (const home of PIGEONS.flocks) {
      for (let i = 0; i < home.count; i++) {
        const x = home.x + (random() - 0.5) * PIGEONS.spread * 2;
        const z = home.z + (random() - 0.5) * PIGEONS.spread * 2;
        this.pigeons.push({ homeX: home.x, homeZ: home.z, x, y: 0, z, yaw: random() * Math.PI * 2, mode: 'feed', timer: random() * 2 });
      }
    }
    this.bodies = flock([
      solid(ball(), 0x9aa4b4, [0.15, 0.1, 0.09], [0, 0.13, 0]),
      solid(ball(), 0x6f8f8a, [0.065, 0.08, 0.06], [0.11, 0.2, 0]),
      solid(ball(), 0x8d97a8, [0.06, 0.055, 0.055], [0.14, 0.27, 0]),
      solid(cone(), 0xe0a050, [0.02, 0.06, 0.02], [0.215, 0.265, 0], -Math.PI / 2),
      solid(cone(), 0x5d6676, [0.06, 0.17, 0.03], [-0.17, 0.14, 0], Math.PI / 2),
      solid(box(), 0xd0705a, [0.015, 0.07, 0.015], [0.02, 0.035, 0.035]),
      solid(box(), 0xd0705a, [0.015, 0.07, 0.015], [0.02, 0.035, -0.035]),
    ], total, material);
    const wing = (side: number): THREE.InstancedMesh => flock([
      solid(ball(), 0x7c8598, [0.1, 0.018, 0.14], [-0.01, 0, side * 0.13]),
      solid(ball(), 0x4e5666, [0.06, 0.012, 0.07], [-0.05, 0, side * 0.24]),
    ], total, material);
    this.wings = [wing(1), wing(-1)];
    this.shadows = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.4, 0.26).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: paintBlobShadow(), color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
      total,
    );
    this.shadows.frustumCulled = false;

    const duckCount = DUCKS.reduce((sum, { count }) => sum + count, 0);
    this.ducks = flock([
      solid(ball(), 0xf2ead8, [0.3, 0.16, 0.19], [0, 0.1, 0]),
      solid(ball(), 0xd8c9a8, [0.16, 0.1, 0.2], [-0.04, 0.13, 0]),
      solid(cone(), 0xf2ead8, [0.08, 0.2, 0.07], [-0.3, 0.17, 0], 0.9),
      solid(ball(), 0x3f7a5a, [0.11, 0.11, 0.1], [0.24, 0.34, 0]),
      solid(cone(), 0xe8a028, [0.045, 0.12, 0.06], [0.37, 0.32, 0], -Math.PI / 2),
      solid(box(), 0x14100c, [0.025, 0.025, 0.19], [0.29, 0.38, 0]),
    ], duckCount, material);
    this.wakes = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.34, 0.42, 20).rotateX(-Math.PI / 2).scale(1.35, 1, 1),
      new THREE.MeshBasicMaterial({ color: 0xdff6f2, transparent: true, opacity: 0.4, depthWrite: false }),
      duckCount,
    );
    this.wakes.frustumCulled = false;

    this.craneBodies = flock([
      solid(ball(), 0xf4f4ee, [0.32, 0.2, 0.17], [0, 0.78, 0]),
      solid(cone(), 0x23262c, [0.11, 0.3, 0.09], [-0.36, 0.74, 0], 1.9),
      solid(box(), 0x33302c, [0.028, 0.62, 0.028], [0.02, 0.31, 0.06]),
      solid(box(), 0x33302c, [0.028, 0.62, 0.028], [-0.03, 0.31, -0.06]),
      solid(box(), 0x33302c, [0.14, 0.02, 0.07], [0.05, 0.01, 0.06]),
      solid(box(), 0x33302c, [0.14, 0.02, 0.07], [0.0, 0.01, -0.06]),
    ], CRANES.length, material);
    // Gốc của cổ ở chỗ nối thân, để cúi xuống thì xoay quanh đó.
    this.craneNecks = flock([
      solid(box(), 0xf4f4ee, [0.07, 0.46, 0.07], [0.07, 0.2, 0], -0.32),
      solid(ball(), 0xf4f4ee, [0.09, 0.075, 0.07], [0.17, 0.44, 0]),
      solid(ball(), 0xc9342b, [0.045, 0.03, 0.045], [0.17, 0.51, 0]),
      solid(cone(), 0x8a7a40, [0.022, 0.22, 0.022], [0.34, 0.43, 0], -Math.PI / 2),
      solid(box(), 0x14100c, [0.02, 0.02, 0.14], [0.21, 0.46, 0]),
    ], CRANES.length, material);

    this.fish = new THREE.Mesh(mergeGeometries([
      solid(ball(), 0xe8863c, [0.26, 0.1, 0.07], [0, 0, 0]),
      solid(ball(), 0xf4d8a8, [0.18, 0.06, 0.075], [0.03, -0.04, 0]),
      solid(cone(), 0xd0622a, [0.11, 0.18, 0.025], [-0.3, 0, 0], -Math.PI / 2),
    ]), material);
    this.fish.rotation.order = 'YZX';
    this.fish.visible = false;
    this.splash = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 1, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xeafffb, transparent: true, depthWrite: false }),
    );
    this.splash.visible = false;
    this.group.add(this.bodies, ...this.wings, this.shadows, this.ducks, this.wakes, this.craneBodies, this.craneNecks, this.fish, this.splash);
  }

  update(dt: number, player: Spot): void {
    this.time += dt;
    this.updatePigeons(dt, player);
    this.updateDucks();
    this.updateCranes();
    this.updateFish(dt);
  }

  private updatePigeons(dt: number, player: Spot): void {
    const { shy, calm, away, walk, flight, height, spread } = PIGEONS;
    const { random } = this;
    for (const [index, bird] of this.pigeons.entries()) {
      bird.timer -= dt;
      const near = Math.hypot(bird.x - player.x, bird.z - player.z);
      if ((bird.mode === 'feed' || bird.mode === 'walk') && near < shy) {
        bird.mode = 'fly';
        bird.yaw = Math.atan2(player.z - bird.z, bird.x - player.x) + (random() - 0.5) * 1.2;
      }
      if (bird.mode === 'fly' || bird.mode === 'land') {
        const rising = bird.mode === 'fly';
        const speed = rising ? flight : flight * 0.55;
        bird.x += Math.cos(bird.yaw) * speed * dt;
        bird.z -= Math.sin(bird.yaw) * speed * dt;
        bird.y += (rising ? 4.5 : -3.2) * dt;
        if (rising && bird.y >= height) {
          bird.mode = 'gone';
          bird.timer = between(random, away);
        } else if (!rising && bird.y <= 0) {
          bird.y = 0;
          bird.mode = 'feed';
          bird.timer = random() * 2;
        }
      } else if (bird.mode === 'gone') {
        if (bird.timer <= 0 && Math.hypot(bird.homeX - player.x, bird.homeZ - player.z) > calm) {
          // Đáp từ một phía, tính lùi điểm xuất phát để chạm đất gần chỗ cũ.
          const x = bird.homeX + (random() - 0.5) * spread * 2;
          const z = bird.homeZ + (random() - 0.5) * spread * 2;
          const yaw = random() * Math.PI * 2;
          const run = (height * 0.6 / 3.2) * flight * 0.55;
          Object.assign(bird, { mode: 'land', yaw, y: height * 0.6, x: x - Math.cos(yaw) * run, z: z + Math.sin(yaw) * run });
        }
      } else {
        if (bird.mode === 'walk') {
          bird.x += Math.cos(bird.yaw) * walk * dt;
          bird.z -= Math.sin(bird.yaw) * walk * dt;
        }
        if (bird.timer <= 0) {
          bird.mode = bird.mode === 'walk' ? 'feed' : 'walk';
          bird.timer = 0.6 + random() * 1.6;
          const backX = bird.homeX - bird.x;
          const backZ = bird.homeZ - bird.z;
          bird.yaw = Math.hypot(backX, backZ) > spread ? Math.atan2(-backZ, backX) : random() * Math.PI * 2;
        }
      }
      const isAirborne = bird.mode === 'fly' || bird.mode === 'land';
      const size = bird.mode === 'gone' ? 0 : 1.55;
      const peck = bird.mode === 'feed' && Math.sin(this.time * 2.3 + index * 1.7) > 0.2 ? -0.35 - 0.3 * Math.sin(this.time * 14 + index) : 0;
      place(this.bodies, index, bird.x, bird.y, bird.z, bird.yaw, isAirborne ? 0.2 : peck, 0, size);
      const flap = isAirborne ? Math.sin(this.time * 24 + index * 2) * 0.95 : -1.15;
      for (const [side, wing] of this.wings.entries()) {
        const sign = side === 0 ? 1 : -1;
        place(wing, index, bird.x, bird.y + 0.17 * size, bird.z, bird.yaw, isAirborne ? 0.2 : peck, -sign * flap, isAirborne ? size : size * 0.62);
      }
      place(this.shadows, index, bird.x, BIRD_SHADOW, bird.z, bird.yaw, 0, 0, size * Math.max(0, 1 - bird.y / height));
    }
    this.bodies.instanceMatrix.needsUpdate = this.shadows.instanceMatrix.needsUpdate = true;
    for (const wing of this.wings) wing.instanceMatrix.needsUpdate = true;
  }

  private updateDucks(): void {
    let index = 0;
    for (const { x, z, radius, count, speed } of DUCKS) {
      for (let i = 0; i < count; i++) {
        const angle = this.time * speed + (i / count) * Math.PI * 1.3;
        const reach = radius * (1 + 0.12 * Math.sin(this.time * 0.7 + i * 2));
        const px = x + Math.cos(angle) * reach;
        const pz = z + Math.sin(angle) * reach;
        // Mặt quay theo chiều bơi trên đường tròn.
        const yaw = -angle - (Math.sign(speed) * Math.PI) / 2;
        const bob = Math.sin(this.time * 3 + index);
        place(this.ducks, index, px, 0.02 + bob * 0.018, pz, yaw, bob * 0.04);
        place(this.wakes, index, px, 0.02, pz, yaw, 0, 0, 1 + bob * 0.07);
        index++;
      }
    }
    this.ducks.instanceMatrix.needsUpdate = this.wakes.instanceMatrix.needsUpdate = true;
  }

  private updateCranes(): void {
    for (const [index, { x, y, z, yaw }] of CRANES.entries()) {
      // Phần lớn thời gian đứng thẳng, thỉnh thoảng cúi xuống rồi ngẩng lên.
      const dip = Math.max(0, Math.sin(this.time * 0.55 + index * 2.3) - 0.75) * 4;
      place(this.craneBodies, index, x, y, z, yaw);
      place(this.craneNecks, index, x + Math.cos(yaw) * 0.24, y + 0.84, z - Math.sin(yaw) * 0.24, yaw, -dip * 2.1);
    }
    this.craneBodies.instanceMatrix.needsUpdate = this.craneNecks.instanceMatrix.needsUpdate = true;
  }

  private updateFish(dt: number): void {
    const { leap, height, reach } = FISH;
    const from = this.leapFrom;
    this.splashAge += dt / 0.6;
    if (this.leap >= 1) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.leap = 0;
        this.wait = between(this.random, FISH.wait);
        from.x = between(this.random, FISH.x);
        from.z = between(this.random, FISH.z);
        from.dir = this.random() * Math.PI * 2;
        this.ripple(from.x, from.z);
      }
    } else {
      this.leap += dt / leap;
      const t = Math.min(1, this.leap);
      this.fish.position.set(from.x + Math.cos(from.dir) * reach * t, Math.sin(Math.PI * t) * height, from.z - Math.sin(from.dir) * reach * t);
      this.fish.rotation.set(0, from.dir, (0.5 - t) * 2.4);
      if (t >= 1) this.ripple(this.fish.position.x, this.fish.position.z);
    }
    this.fish.visible = this.leap < 1;
    this.splash.visible = this.splashAge < 1;
    this.splash.scale.setScalar(0.15 + this.splashAge * 0.75);
    this.splash.material.opacity = 0.75 * Math.max(0, 1 - this.splashAge);
  }

  private ripple(x: number, z: number): void {
    this.splash.position.set(x, 0.025, z);
    this.splashAge = 0;
  }
}
