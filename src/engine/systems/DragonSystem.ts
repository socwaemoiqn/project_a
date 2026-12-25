/**
 * @file Giáng Long Chưởng: cho rồng xoắn từ thân người ra, xoay quanh nhân vật, rồi bay uốn lượn, gây sát thương khi xuyên qua
 * quái và nổ ở cuối đường.
 * `PlayerActions` khởi động, sát thương đi qua `CombatSystem`. Hình ở dragonArt.ts, số liệu ở src/data/dragonPalm.ts.
 */
import * as THREE from 'three';
import { DRAGON_PALM } from '../../data/dragonPalm';
import type { CharacterController } from '../character/CharacterController';
import {
  paintDragonBody, paintDragonGlow, paintDragonHead, paintDragonLeg, paintDragonTail, type DragonPart,
} from '../entities/dragonArt';
import { Projectile } from '../entities/Projectile';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import { Telegraph, type VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface DragonContext {
  player: CharacterController;
  arena: ArenaBuilder;
  vfx: VFXManager;
  combat: CombatSystem;
  /** Rồng vừa rời vòng xoay để lao đi. Không gọi khi rồng bay thẳng ra ngay. */
  onDepart(): void;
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
/** Góc xoắn từ thân người ra tới vòng xoay, và độ dài đoạn xoắn đó so với bán kính vòng. */
const SPIRAL_ANGLE = Math.PI / 2;
const SPIRAL_LENGTH = 1.66;
/** Rời vòng xoay thì rồng ở lệch một bên người, nên nhập dần vào đường ngắm trong chừng này đơn vị world. Đường bay
 * ngắn hơn thì nhập xong đúng lúc nổ, để tâm nổ luôn nằm trên đường ngắm. */
const MERGE_DISTANCE = 5;
/** Rồng bay thẳng ra ngay thì xuất phát trước người chừng này. */
const HAND_REACH = 0.5;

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
  /** Số vòng xoay quanh nhân vật của lần tung chiêu sau. */
  turns: number = DRAGON_PALM.orbit.turns;
  private orbiting = false;
  /** Vòng xoay đã đứng lại, không đi theo nhân vật nữa. */
  private isAnchored = false;
  /** Góc và độ dài của cả đoạn xoắn ra lẫn các vòng xoay. Bằng 0 khi rồng bay thẳng ra ngay. */
  private orbitAngle = 0;
  private orbitLength = 0;
  /** Quãng đường đầu rồng đã bay, tiếp tục tăng sau khi nổ để thân lao nốt vào tâm nổ. */
  private travelled = 0;
  /** Độ dài cả đường bay, tính cả lúc xoay. */
  private distance = 0;
  private damage = 1;
  private trailTime = 0;
  private clock = 0;
  /** 1 nếu rồng bay sang phải, -1 nếu sang trái, để lưng luôn ở phía trên. */
  private upright: 1 | -1 = 1;
  /** Đầu rồng: xuyên qua mọi thứ, mỗi con trúng một lần. */
  private readonly fang = new Projectile();

  /** Tâm vòng xoay, cũng là nơi đường ngắm bắt đầu. Đi theo nhân vật cho tới khi rồng rời vòng. */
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

  /** Rồng còn xoay quanh nhân vật, chưa lao đi. */
  get isOrbiting(): boolean {
    return this.orbiting;
  }

  /**
   * Thả rồng từ thân nhân vật.
   * @param aimX,aimZ hướng lao đi sau khi xoay, đã chuẩn hoá
   * @param power hệ số sát thương từ tu vi
   */
  launch(aimX: number, aimZ: number, power: number): void {
    const { radius } = DRAGON_PALM.orbit;
    this.aim.set(aimX, 0, aimZ);
    this.upright = aimX < 0 ? -1 : 1;
    this.damage = power;
    this.fang.hitsLeft = Infinity;
    this.travelled = 0;
    this.hasBlasted = false;
    this.isFlying = this.group.visible = true;
    this.orbiting = this.turns > 0;
    this.isAnchored = false;
    const circle = this.turns * Math.PI * 2;
    this.orbitAngle = this.orbiting ? SPIRAL_ANGLE + circle : 0;
    this.orbitLength = this.orbiting ? (SPIRAL_LENGTH + circle) * radius : 0;
    this.origin.copy(this.context.player.position).setY(0);
    if (this.orbiting) {
      this.arm(DRAGON_PALM.orbit.damage, DRAGON_PALM.orbit.hitRadius, DRAGON_PALM.orbit.knockback);
      this.measure();
    } else {
      this.origin.addScaledVector(this.aim, HAND_REACH);
      this.depart();
    }
  }

  /** Nạp đòn mới cho đầu rồng. Quái đã trúng đòn trước vẫn trúng được đòn này. */
  private arm(damage: number, radius: number, knockback: number): void {
    this.fang.damage = damage * this.damage;
    this.fang.radius = radius;
    this.fang.knockback = knockback;
    this.fang.struck.length = 0;
  }

  /** Bắt đầu lao đi theo đường ngắm, từ chỗ tâm vòng xoay đang đứng. */
  private depart(): void {
    this.orbiting = false;
    const { damage, radius, knockback } = DRAGON_PALM.pierce;
    this.arm(damage, radius, knockback);
    this.fang.directionX = this.aim.x;
    this.fang.directionZ = this.aim.z;
    this.measure();
  }

  /** Tính lại độ dài đường bay, vì mép sân gần hay xa tuỳ chỗ tâm vòng xoay. */
  private measure(): void {
    const { origin, aim } = this;
    this.distance = this.orbitLength + flightDistance(this.context.arena.halfSize, origin.x, origin.z, aim.x, aim.z);
  }

  /** Dời vòng xoay theo nhân vật và giữ vệt chỉ hướng, rồi thả rồng lao đi khi đã xoay đủ. */
  private orbit(): void {
    const { player } = this.context;
    // Nhân vật dịch chuyển qua các góc trận thì vòng xoay đứng lại luôn, vì tâm trận có thể nằm xa chỗ cũ khi ở sát tường.
    this.isAnchored ||= player.isTeleporting;
    if (!this.isAnchored) this.origin.copy(player.position).setY(0);
    if (this.travelled < this.orbitLength) {
      this.measure();
      this.showAim(this.origin.x, this.origin.z, this.aim.x, this.aim.z, 1);
      return;
    }
    this.aimLane.hide();
    this.depart();
    this.context.onDepart();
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
    this.isFlying = this.orbiting = this.group.visible = false;
  }

  update(dt: number, { camera, canFight }: FrameContext): void {
    if (!canFight) return;
    if (!this.isFlying) return;
    this.clock += dt;
    this.travelled += (this.orbiting ? DRAGON_PALM.orbit.speed : DRAGON_PALM.speed) * dt;
    if (this.orbiting) this.orbit();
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
    const { sway, wavelength, orbit } = DRAGON_PALM;
    const { aim, upright, orbitLength } = this;
    // Phần đường đã đi kể từ lúc rời vòng xoay; âm là còn đang xoay.
    const t = Math.min(this.distance, Math.max(0, s)) - orbitLength;
    const flown = Math.max(0, t);
    const phase = (flown / wavelength) * Math.PI * 2;
    out.copy(this.origin);
    out.y = FLY_HEIGHT + Math.sin(phase * 0.5 + 0.6) * 0.18;
    let along = flown;
    // Phía lưng rồng: vòng xoay nằm lệch về phía này của đường ngắm, nên lưng luôn quay ra ngoài vòng.
    let outward = 0;
    if (t < 0) {
      const spiral = SPIRAL_LENGTH * orbit.radius;
      const inSpiral = Math.min(1, (t + orbitLength) / spiral);
      const angle = inSpiral < 1
        ? this.orbitAngle - inSpiral * SPIRAL_ANGLE
        : -t / orbit.radius;
      const reach = orbit.radius * (1 - (1 - inSpiral) ** 2);
      along = -Math.sin(angle) * reach;
      outward = Math.cos(angle) * reach;
    } else if (orbitLength > 0) {
      outward = orbit.radius * (1 - THREE.MathUtils.smoothstep(flown, 0, Math.min(MERGE_DISTANCE, this.distance - orbitLength)));
    }
    // Vừa rời người thì đi thẳng, rồi mới uốn rộng dần.
    const offset = Math.sin(phase) * sway * Math.min(1, flown / 2) - outward * upright;
    out.addScaledVector(aim, along);
    out.x -= aim.z * offset;
    out.z += aim.x * offset;
    return out;
  }

  private pierce(): void {
    const { fang, origin } = this;
    this.pathAt(this.travelled, fang.position);
    if (this.orbiting) {
      // Lúc xoay thì hất quái ra xa nhân vật.
      const x = fang.position.x - origin.x;
      const z = fang.position.z - origin.z;
      const length = Math.hypot(x, z);
      fang.directionX = length > 0.001 ? x / length : this.aim.x;
      fang.directionZ = length > 0.001 ? z / length : this.aim.z;
    }
    this.context.combat.pierce(fang, DRAGON_PALM.color, 'dragon', 'special');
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
    // Phần chưa ra khỏi thân người, hoặc đã lao vào tâm nổ, thì ẩn.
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
