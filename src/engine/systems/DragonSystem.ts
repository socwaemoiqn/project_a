/**
 * @file Giáng Long Chưởng: cho rồng bay uốn lượn, gây sát thương khi xuyên qua quái và nổ ở cuối đường.
 * `PlayerActions` khởi động, sát thương đi qua `CombatSystem`. Hình ở dragonArt.ts, số liệu ở src/data/dragonPalm.ts.
 */
import * as THREE from 'three';
import { DRAGON_PALM } from '../../data/dragonPalm';
import {
  paintDragonBody, paintDragonGlow, paintDragonHead, paintDragonLeg, paintDragonTail, type DragonPart,
} from '../entities/dragonArt';
import { Projectile } from '../entities/Projectile';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import { Telegraph, type VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface DragonContext {
  arena: ArenaBuilder;
  vfx: VFXManager;
  combat: CombatSystem;
  /** Rồng vừa nổ ở cuối đường bay. */
  onBlast(): void;
}

/** Cỡ một pixel của hình rồng, theo đơn vị world. */
const PIXEL = 0.046;
/** Số vòng của dải thân. Càng nhiều thì khúc uốn càng mượt. */
const RINGS = 56;
const HALF_WIDTH = 0.5;
const GLOW_WIDTH = 0.85;
/** Một ảnh đốt thân phủ chừng này đơn vị world. */
const SCALE_LENGTH = 1.1;
/** Vị trí hai cặp chân, theo phần chiều dài thân tính từ đầu. */
const LEGS = [0.2, 0.27, 0.6, 0.67] as const;
const FLY_HEIGHT = 1.05;
const TRAIL_INTERVAL = 0.018;
/** Độ đậm của vệt chỉ hướng. Phải mờ hơn hẳn cảnh báo đòn của quái. */
const AIM_LANE_STRENGTH = 0.32;

type PartMesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

/**
 * Rồng của Giáng Long Chưởng. Thân là một dải lưới uốn theo đường bay và luôn quay về phía camera; đầu, chân, đuôi là
 * các tấm phẳng gắn lên dải đó. Mỗi lúc chỉ có một con, vì hồi chiêu dài hơn cả chuyến bay.
 */
export class DragonSystem implements GameSystem {
  readonly group = new THREE.Group();
  /** Vệt chỉ hướng trên sàn trong lúc vận chưởng. Nằm ngoài `group` vì hiện khi chưa có rồng. */
  readonly aimLane = new Telegraph(DRAGON_PALM.color, false, AIM_LANE_STRENGTH);
  private readonly body: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly glow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly head = createPart(paintDragonHead());
  private readonly tail = createPart(paintDragonTail());
  private readonly legs: readonly PartMesh[];

  private isFlying = false;
  private hasBlasted = false;
  /** Quãng đường đầu rồng đã bay, tiếp tục tăng sau khi nổ để thân lao nốt vào tâm nổ. */
  private travelled = 0;
  private distance = 0;
  private damage = 1;
  private trailTime = 0;
  private clock = 0;
  /** 1 nếu rồng bay sang phải, -1 nếu sang trái, để lưng luôn ở phía trên. */
  private upright: 1 | -1 = 1;
  /** Đầu rồng: xuyên qua mọi thứ, mỗi con trúng một lần. */
  private readonly fang = new Projectile();

  private readonly origin = new THREE.Vector3();
  private readonly aim = new THREE.Vector3(1, 0, 0);
  private readonly point = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();
  private readonly tangent = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  constructor(private readonly context: DragonContext) {
    this.group.name = 'dragonPalm';
    this.group.visible = false;
    this.body = new THREE.Mesh(
      createRibbon(),
      new THREE.MeshBasicMaterial({ map: paintDragonBody(), alphaTest: 0.5, side: THREE.DoubleSide }),
    );
    this.glow = new THREE.Mesh(
      createRibbon(),
      new THREE.MeshBasicMaterial({
        map: paintDragonGlow(), color: DRAGON_PALM.color, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.body.frustumCulled = this.glow.frustumCulled = false;
    const leg = paintDragonLeg();
    this.legs = LEGS.map(() => createPart(leg));
    this.group.add(this.glow, this.body, this.tail, ...this.legs, this.head);
  }

  /**
   * Thả rồng từ một điểm trên sàn.
   * @param aimX,aimZ hướng bay, đã chuẩn hoá
   * @param power hệ số sát thương từ tu vi
   */
  launch(x: number, z: number, aimX: number, aimZ: number, power: number): void {
    this.origin.set(x, 0, z);
    this.aim.set(aimX, 0, aimZ);
    this.upright = aimX < 0 ? -1 : 1;
    this.damage = power;
    const { damage, radius, knockback } = DRAGON_PALM.pierce;
    this.fang.damage = damage * power;
    this.fang.radius = radius;
    this.fang.knockback = knockback;
    this.fang.directionX = aimX;
    this.fang.directionZ = aimZ;
    this.fang.hitsLeft = Infinity;
    this.travelled = 0;
    this.distance = flightDistance(this.context.arena.halfSize, x, z, aimX, aimZ);
    this.fang.struck.length = 0;
    this.hasBlasted = false;
    this.isFlying = this.group.visible = true;
  }

  /**
   * Hiện vệt chỉ hướng bay.
   * @param aimX,aimZ hướng bay, đã chuẩn hoá
   * @param progress phần đã vận xong, 0..1
   */
  showAim(x: number, z: number, aimX: number, aimZ: number, progress: number): void {
    this.aimLane.showLane(x, z, aimX, aimZ, flightDistance(this.context.arena.halfSize, x, z, aimX, aimZ), DRAGON_PALM.pierce.radius * 2);
    this.aimLane.setProgress(progress);
  }

  /** Cất rồng đang bay và vệt chỉ hướng. */
  reset(): void {
    this.aimLane.hide();
    this.isFlying = this.group.visible = false;
  }

  update(dt: number, { camera, canFight }: FrameContext): void {
    if (!canFight) return;
    if (!this.isFlying) return;
    this.clock += dt;
    this.travelled += DRAGON_PALM.speed * dt;
    if (!this.hasBlasted) {
      this.pierce();
      this.dropTrail(dt);
      if (this.travelled >= this.distance) this.explode();
    }
    if (this.travelled - DRAGON_PALM.bodyLength >= this.distance) {
      this.reset();
      return;
    }
    this.draw(camera);
  }

  /** Điểm trên đường bay cách nơi xuất phát `s`. Ngoài hai đầu đường bay thì dồn về đầu gần nhất. */
  private pathAt(s: number, out: THREE.Vector3): THREE.Vector3 {
    const { sway, wavelength } = DRAGON_PALM;
    const t = Math.min(this.distance, Math.max(0, s));
    const phase = (t / wavelength) * Math.PI * 2;
    // Ra khỏi lòng bàn tay thì đi thẳng, rồi mới uốn rộng dần.
    const offset = Math.sin(phase) * sway * Math.min(1, t / 2);
    out.copy(this.origin).addScaledVector(this.aim, t);
    out.x -= this.aim.z * offset;
    out.z += this.aim.x * offset;
    out.y = FLY_HEIGHT + Math.sin(phase * 0.5 + 0.6) * 0.18;
    return out;
  }

  private pierce(): void {
    this.pathAt(this.travelled, this.fang.position);
    this.context.combat.pierce(this.fang, DRAGON_PALM.color, 'dragon', 'special');
  }

  private explode(): void {
    this.hasBlasted = true;
    const { combat, vfx } = this.context;
    const { damage, radius, knockback } = DRAGON_PALM.blast;
    const { x, z } = this.pathAt(this.distance, this.point);
    vfx.dragonBlast(x, z, radius, DRAGON_PALM.color);
    const blast = { x, z, radius, damage: damage * this.damage, knockback };
    combat.blast(blast, DRAGON_PALM.color, 'dragon', 'special', this.aim.x * 0.01);
    this.context.onBlast();
  }

  private dropTrail(dt: number): void {
    this.trailTime -= dt;
    if (this.trailTime > 0) return;
    this.trailTime = TRAIL_INTERVAL;
    const { x, y, z } = this.pathAt(this.travelled - Math.random() * 3, this.point);
    this.context.vfx.trail(x, y + (Math.random() - 0.5) * 0.9, z, Math.random() < 0.4 ? 0xffc53d : DRAGON_PALM.color);
  }

  private draw(camera: THREE.Camera): void {
    this.toCamera.set(0, 0, 1).applyQuaternion(camera.quaternion);
    const { bodyLength } = DRAGON_PALM;
    const body = this.body.geometry.attributes.position as THREE.BufferAttribute;
    const glow = this.glow.geometry.attributes.position as THREE.BufferAttribute;
    for (let ring = 0; ring < RINGS; ring++) {
      const part = ring / (RINGS - 1);
      this.frameAt(this.travelled - part * bodyLength);
      const taper = widthAt(part);
      const { x, y, z } = this.point;
      const { side, toCamera } = this;
      const width = HALF_WIDTH * taper;
      body.setXYZ(ring * 2, x + side.x * width, y + side.y * width, z + side.z * width);
      body.setXYZ(ring * 2 + 1, x - side.x * width, y - side.y * width, z - side.z * width);
      // Quầng sáng nằm sau thân một chút, nhìn từ camera.
      const spread = GLOW_WIDTH * (0.4 + 0.6 * taper);
      const backX = x - toCamera.x * 0.1;
      const backY = y - toCamera.y * 0.1;
      const backZ = z - toCamera.z * 0.1;
      glow.setXYZ(ring * 2, backX + side.x * spread, backY + side.y * spread, backZ + side.z * spread);
      glow.setXYZ(ring * 2 + 1, backX - side.x * spread, backY - side.y * spread, backZ - side.z * spread);
    }
    body.needsUpdate = glow.needsUpdate = true;

    this.place(this.head, this.travelled, 0, 0.12, 1);
    this.place(this.tail, this.travelled - bodyLength, 0, 0.04, 1);
    for (let i = 0; i < this.legs.length; i++) {
      const isFar = i % 2 === 1;
      const paddle = Math.sin(this.clock * 13 + i * 1.7) * 0.35;
      this.place(this.legs[i], this.travelled - LEGS[i] * bodyLength, 0.22, isFar ? -0.05 : 0.08, isFar ? 0.8 : 0.95, paddle);
    }
  }

  /** Đặt `point`, `tangent` và `side` (về phía lưng) tại một điểm trên đường bay, cả hai hướng nằm trong mặt phẳng màn hình. */
  private frameAt(s: number): void {
    const { toCamera, tangent, side } = this;
    const at = Math.min(this.distance - 0.1, Math.max(0, s));
    this.pathAt(at, this.point);
    this.pathAt(at + 0.1, this.ahead);
    tangent.subVectors(this.ahead, this.point);
    tangent.addScaledVector(toCamera, -tangent.dot(toCamera)).normalize();
    side.crossVectors(toCamera, tangent).multiplyScalar(this.upright);
    this.pathAt(s, this.point);
  }

  /**
   * @param drop dời về phía bụng
   * @param lift dời về phía camera, để xếp lớp trước sau thân
   */
  private place(mesh: PartMesh, s: number, drop: number, lift: number, scale: number, turn = 0): void {
    // Phần chưa ra khỏi lòng bàn tay, hoặc đã lao vào tâm nổ, thì ẩn.
    mesh.visible = s > 0 && s < this.distance;
    if (!mesh.visible) return;
    this.frameAt(s);
    const { tangent, side, normal, point } = this;
    mesh.position.copy(point).addScaledVector(side, -drop).addScaledVector(this.toCamera, lift);
    // Khi bay sang trái, trục y ngược lại nên tấm phẳng quay lưng về camera; material hai mặt nên vẫn hiện đúng.
    normal.crossVectors(tangent, side);
    mesh.quaternion.setFromRotationMatrix(this.basis.makeBasis(tangent, side, normal));
    if (turn !== 0) mesh.rotateZ(turn);
    mesh.scale.setScalar(PIXEL * scale);
  }
}

/** Nửa bề rộng thân: cổ hơi thon, phình ở ngực rồi nhỏ dần về đuôi. `part` là 0 ở đầu, 1 ở đuôi. */
function widthAt(part: number): number {
  const neck = 0.78 + 0.22 * Math.min(1, part / 0.18);
  const tail = Math.min(1, (1 - part) / 0.62);
  return neck * (0.2 + 0.8 * Math.sqrt(tail));
}

/** Quãng rồng bay được từ một điểm: gặp mép sân thì ngắn lại. */
function flightDistance(halfSize: number, x: number, z: number, aimX: number, aimZ: number): number {
  return Math.max(DRAGON_PALM.minDistance, Math.min(DRAGON_PALM.distance, distanceToWall(halfSize, x, z, aimX, aimZ)));
}

function distanceToWall(halfSize: number, x: number, z: number, aimX: number, aimZ: number): number {
  const edge = halfSize - 0.6;
  const alongX = Math.abs(aimX) < 1e-4 ? Infinity : (Math.sign(aimX) * edge - x) / aimX;
  const alongZ = Math.abs(aimZ) < 1e-4 ? Infinity : (Math.sign(aimZ) * edge - z) / aimZ;
  return Math.min(alongX, alongZ);
}

function createPart({ texture, width, height, joint }: DragonPart): PartMesh {
  const geometry = new THREE.PlaneGeometry(width, height);
  geometry.translate(width / 2 - joint[0], joint[1] - height / 2, 0);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide }));
}

/** Dải hai mép, đỉnh chẵn ở lưng và đỉnh lẻ ở bụng. Toạ độ được ghi lại mỗi frame. */
function createRibbon(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const uv = new Float32Array(RINGS * 4);
  const index: number[] = [];
  for (let ring = 0; ring < RINGS; ring++) {
    const u = (-ring / (RINGS - 1)) * (DRAGON_PALM.bodyLength / SCALE_LENGTH);
    uv.set([u, 1, u, 0], ring * 4);
    if (ring > 0) {
      const at = ring * 2;
      index.push(at - 2, at - 1, at, at, at - 1, at + 1);
    }
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RINGS * 6), 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}
