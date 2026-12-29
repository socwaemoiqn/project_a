/**
 * @file Phần hình của đòn kiếm (`art: 'sword'` trong enemies.json, hiện là boss Triệu Khôi): kiếm xoay sau lưng lúc vận công, mưa kiếm rơi và cắm
 * đất kèm vết nứt, vệt kiếm và bóng mờ khi đâm lao, bảy sao của Thất Tinh Kiếm Trận, tàn ảnh khi dịch chuyển,
 * cự kiếm, và cảnh nhập thể của giai đoạn có `miasma` (trấn phù bị xé, đất nứt, quầng yêu khí). Chỉ có hình, không có luật: enemySpecials.ts gọi tới, vùng trúng và cảnh báo vẫn do nó lo.
 */
import * as THREE from 'three';
import { AssetRegistry } from '../core/AssetRegistry';
import type { ObjectPool } from '../core/ObjectPool';
import { enemyKey } from '../entities/enemyArt';
import { poseFrame } from '../entities/enemyPose';
import type { Enemy } from '../entities/Enemy';
import { GroundMarks } from '../entities/GroundMarks';
import { GREAT_SWORD, JADE_SWORD, lieFlat, standUp, SWORD_COLOR, SWORD_LENGTH, SwordBatch } from '../entities/SwordBatch';
import type { SkyMood } from '../sandbox/SkyMood';
import type { VFXManager } from '../sandbox/VFXManager';
import type { FrameContext, GameSystem } from './GameSystem';

const MAX_SWORDS = 96;
/** Vòng kiếm sau lưng: tâm cao chừng này, bán kính, lùi ra xa camera để thân che bớt, và tốc độ xoay (radian mỗi giây). */
const HALO = { height: 1.8, radius: 1.35, back: 0.6, spin: 2.2, scale: 0.85 } as const;
/** Kiếm rơi trong chừng này giây cuối trước khi vòng nổ, từ độ cao `height`. */
const FALL = { seconds: 0.3, height: 7 } as const;
/** Một trận kiếm trong một vòng: lệch so với tâm (phần của bán kính vòng), cỡ và độ nghiêng. */
const CLUSTER = [
  { x: 0, z: 0, scale: 1.55, lean: 0 },
  { x: 0.62, z: 0.28, scale: 0.95, lean: 0.16 },
  { x: -0.62, z: 0.22, scale: 0.95, lean: -0.18 },
  { x: 0.24, z: -0.62, scale: 0.85, lean: 0.1 },
  { x: -0.3, z: 0.62, scale: 0.85, lean: -0.08 },
] as const;
/** Kiếm cắm đất bao lâu, lún xuống trong `sink` giây cuối, và phần chiều dài nằm dưới đất. */
const STUCK = { seconds: 1.6, sink: 0.4, buried: 0.18, capacity: 40 } as const;
const CRACK = { kind: 'crack', size: 1, seconds: 3, ember: SWORD_COLOR } as const;
/** Vết nứt ánh tím từ lúc nhập thể, ở lại gần hết trận. */
const POSSESSED_CRACK = { kind: 'crack', size: 1, seconds: 45, ember: 0xb45cff } as const;
const FORWARD = new THREE.Vector3(0, 0, 1);
/** Bóng mờ khi lao: cách nhau `every` giây, tan trong `life` giây. */
const GHOST = { every: 0.045, life: 0.28, opacity: 0.55, count: 7 } as const;
const STREAK_LIFE = 0.35;
/** Thất Tinh Kiếm Trận: sân phủ đen đậm tới mức này, và tối dần hay sáng lại nhanh chừng này. */
const VEIL = { opacity: 0.93, rate: 7 } as const;
/** Hai bên hông, cho hai thanh kiếm hộ tống lúc lao. */
const SIDES = [-1, 1] as const;

/** Cự kiếm: cỡ, giơ cao chừng này, bổ xuống trong `fall` giây cuối, nằm lại `rest` giây. */
const GREAT = { scale: 4.2, height: 4.5, fall: 0.22, rest: 0.35 } as const;
/** Trấn phù bị xé: hai nửa bay lên và dạt ra trong chừng này giây. */
const TALISMAN_TIME = 1.4;
/** Đất nứt quanh chỗ nhập thể: lệch so với chân boss và bán kính. */
const FISSURES = [[0, 0, 3.2], [3.4, 1.6, 1.8], [-3, 2.4, 2], [1.2, -3.2, 1.6], [-2.6, -2, 1.5], [4.2, -2.4, 1.3]] as const;

interface Stuck {
  x: number;
  z: number;
  scale: number;
  lean: number;
  life: number;
}

interface Ghost {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  life: number;
  seconds: number;
}

export class BossSwordArt implements GameSystem {
  readonly group = new THREE.Group();
  private readonly swords = new SwordBatch('bossSwords', JADE_SWORD, MAX_SWORDS);
  private seed = 1;
  /** Dãy ngẫu nhiên riêng, để hình không làm lệch số ngẫu nhiên của trận đấu. */
  private readonly marks = new GroundMarks(() => {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  });
  private readonly stuck: Stuck[] = Array.from({ length: STUCK.capacity }, () => ({ x: 0, z: 0, scale: 1, lean: 0, life: 0 }));
  private nextStuck = 0;
  private readonly blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  private readonly ghosts: readonly Ghost[];
  private nextGhost = 0;
  private ghostWait = 0;
  private readonly streak: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private streakLife = 0;
  private billboard = new THREE.Quaternion();
  private clock = 0;
  private readonly position = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();

  private readonly great = new SwordBatch('bossGreatSword', JADE_SWORD, 3, GREAT_SWORD);
  private isTorn = false;
  private readonly aura: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly talisman: readonly THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  private talismanLife = 0;
  private restLife = 0;
  private readonly restSpot = new THREE.Vector3();
  private readonly restTurn = new THREE.Quaternion();
  /** `life` của con đã diễn cảnh nhập thể, -1 là chưa. */
  private possessed = -1;
  private gloom = 0;
  private emberWait = 0;
  /** Bảy sao của Thất Tinh Kiếm Trận. */
  readonly stars: readonly THREE.Vector3[] = Array.from({ length: 7 }, () => new THREE.Vector3());
  private starCount = 0;
  private starsFresh = false;
  private readonly starMeshes: readonly THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  private readonly starLines: readonly THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  /** Tấm đen trải trên sàn, che cả sân trừ những gì đứng trên nó. */
  private readonly veil: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private dark = 0;
  private darkTarget = 0;

  constructor(
    private readonly assets: AssetRegistry,
    private readonly enemies: ObjectPool<Enemy>,
    private readonly vfx: VFXManager,
    private readonly sky: SkyMood,
  ) {
    this.blank.needsUpdate = true;
    const flat = (geometry: THREE.PlaneGeometry, parameters: THREE.MeshBasicMaterialParameters, order: number): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...parameters }));
      mesh.visible = false;
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      return mesh;
    };
    this.veil = flat(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), { color: 0x02030a, opacity: 0 }, 1);
    this.veil.position.y = 0.04;
    this.swords.mesh.renderOrder = 4; // Kiếm cắm trên sao phải nổi trên tấm che.
    const starMap = paintStar();
    const starGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const lineGeometry = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2);
    this.starMeshes = this.stars.map(() => flat(starGeometry, { map: starMap, blending: THREE.AdditiveBlending }, 3));
    this.starLines = this.stars.map(() => flat(lineGeometry, { color: 0x9fc4ff, opacity: 0.8, blending: THREE.AdditiveBlending }, 2));
    this.aura = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    this.aura.visible = false;
    this.aura.frustumCulled = false;
    this.talisman = [0, 1].map((half) => {
      const geometry = new THREE.PlaneGeometry(0.42, 0.62);
      const { uv } = geometry.attributes;
      for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + 1 - half) / 2);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        map: paintTalisman(), transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false,
      }));
      mesh.visible = false;
      return mesh;
    });
    this.ghosts = Array.from({ length: GHOST.count }, () => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: this.blank, color: SWORD_COLOR, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
        }),
      );
      mesh.visible = false;
      mesh.frustumCulled = false;
      return { mesh, life: 0, seconds: 1 };
    });
    this.streak = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: paintStreak(), color: SWORD_COLOR, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      }),
    );
    this.streak.visible = false;
    this.group.name = 'bossSwordArt';
    this.group.add(this.veil, ...this.starLines, ...this.starMeshes, this.marks.mesh, this.swords.mesh, this.great.mesh, this.streak, this.aura, ...this.talisman, ...this.ghosts.map(({ mesh }) => mesh));
  }

  /** Vòng `count` thanh kiếm xoay sau lưng. Gọi mỗi frame trong lúc vận công. @param progress phần đã qua của thời gian lấy đà */
  halo(enemy: Enemy, count: number, progress: number): void {
    const grow = Math.min(1, progress * 2.5);
    const { x, z } = enemy.position;
    this.offset.set(0, 0, HALO.back).applyQuaternion(this.billboard);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + this.clock * HALO.spin;
      this.position.set(Math.cos(angle) * HALO.radius * grow, Math.sin(angle) * HALO.radius * grow, 0).applyQuaternion(this.billboard).sub(this.offset);
      this.position.x += x;
      this.position.y += HALO.height + enemy.lift;
      this.position.z += z;
      this.swords.add(this.position, standUp(this.rotation, this.billboard, angle), HALO.scale * grow);
    }
  }

  /** Trận kiếm đang rơi xuống vòng ở (x, z). Gọi mỗi frame khi vòng sắp nổ. @param left số giây còn lại trước khi nổ */
  falling(x: number, z: number, radius: number, left: number): void {
    if (left > FALL.seconds) return;
    const tip = (Math.max(0, left) / FALL.seconds) * FALL.height;
    for (const sword of CLUSTER) this.drop(x + sword.x * radius, z + sword.z * radius, sword.scale, sword.lean, tip);
  }

  /** Vòng vừa nổ: kiếm cắm lại trên sàn, sàn nứt. */
  plant(x: number, z: number, radius: number): void {
    for (const sword of CLUSTER) {
      const stuck = this.stuck[this.nextStuck];
      this.nextStuck = (this.nextStuck + 1) % this.stuck.length;
      stuck.x = x + sword.x * radius;
      stuck.z = z + sword.z * radius;
      stuck.scale = sword.scale;
      stuck.lean = sword.lean;
      stuck.life = STUCK.seconds;
    }
    this.marks.add(x, z, radius, CRACK);
  }

  /** Cự kiếm hiện dần trên đầu boss, mũi chúc xuống. @param progress phần đã qua của thời gian lấy đà */
  summon(enemy: Enemy, progress: number): void {
    const grow = Math.min(1, progress * 1.5);
    this.position.set(enemy.position.x, GREAT.height + 1.5, enemy.position.z - 0.5);
    this.great.add(this.position, standUp(this.rotation, this.billboard, -Math.PI / 2), GREAT.scale * grow);
  }

  /** Cự kiếm giơ trên vệt sắp bổ từ (x, z). Gọi mỗi frame. @param left số giây còn lại trước khi chạm đất */
  cleaving(x: number, z: number, dx: number, dz: number, left: number): void {
    const half = (SWORD_LENGTH * GREAT.scale) / 2;
    const height = 0.35 + GREAT.height * Math.min(1, Math.max(0, left) / GREAT.fall);
    this.position.set(x + dx * half, height, z + dz * half);
    this.great.add(this.position, lieFlat(this.rotation, dx, dz), GREAT.scale);
  }

  /** Vừa bổ xuống: kiếm nằm lại một thoáng, sàn nứt dọc vệt. */
  cleave(x: number, z: number, dx: number, dz: number, length: number): void {
    const half = (SWORD_LENGTH * GREAT.scale) / 2;
    this.restSpot.set(x + dx * half, 0.35, z + dz * half);
    lieFlat(this.restTurn, dx, dz);
    this.restLife = GREAT.rest;
    for (let at = 1.5; at < length; at += 2.4) {
      this.marks.add(x + dx * at, z + dz * at, 1.3, POSSESSED_CRACK);
      this.vfx.mistRing(x + dx * at, z + dz * at, 0.7, 4);
    }
  }

  /** Đặt bảy sao của Thất Tinh Kiếm Trận, theo thứ tự sẽ thắp. */
  placeStars(points: readonly THREE.Vector3[]): void {
    this.stars.forEach((star, i) => star.copy(points[i]));
    this.starCount = points.length;
  }

  /** Trời tối đi, 0..1. Gọi mỗi frame; thôi gọi thì sáng lại. */
  darken(strength: number): void {
    this.darkTarget = Math.min(1, strength);
  }

  /**
   * Vẽ chòm sao của frame này: `lit` sao đầu đã thắp, nối với nhau và cắm kiếm. Sao chưa tới lượt chỉ mờ.
   * @param flight kiếm đã bay bao nhiêu phần đường tới (x, z), 0 là còn cắm
   */
  constellation(lit: number, x: number, z: number, flight: number): void {
    for (let i = 0; i < this.starCount; i++) {
      const star = this.stars[i];
      const mesh = this.starMeshes[i];
      const isLit = i < lit;
      mesh.visible = true;
      mesh.position.set(star.x, 0.08, star.z);
      mesh.scale.setScalar(isLit ? 1.7 + Math.sin(this.clock * 8 + i) * 0.2 : 0.7);
      mesh.material.opacity = isLit ? 1 : 0.35;
      const line = this.starLines[i];
      line.visible = isLit && i > 0;
      if (line.visible) {
        const from = this.stars[i - 1];
        line.position.set(from.x, 0.07, from.z);
        line.rotation.y = -Math.atan2(star.z - from.z, star.x - from.x);
        line.scale.set(Math.hypot(star.x - from.x, star.z - from.z), 1, 0.09);
      }
      if (!isLit) continue;
      if (flight <= 0) {
        this.position.set(star.x, 1.1, star.z);
        this.swords.add(this.position, standUp(this.rotation, this.billboard, -Math.PI / 2), 1.3);
      } else {
        this.position.set(star.x + (x - star.x) * flight, 1.1 - flight * 0.3, star.z + (z - star.z) * flight);
        this.swords.add(this.position, lieFlat(this.rotation, x - star.x, z - star.z), 1.5);
      }
    }
    this.starsFresh = true;
  }

  /** Bảy kiếm vỡ ở (x, z). */
  shatter(x: number, z: number): void {
    for (let i = 0; i < 18; i++) this.vfx.trail(x + (Math.random() - 0.5) * 1.6, 0.3 + Math.random() * 1.4, z + (Math.random() - 0.5) * 1.6, SWORD_COLOR);
  }

  /** Đang đâm lao: vệt kiếm từ chỗ xuất phát, hai thanh kiếm hộ tống và bóng mờ. Gọi mỗi frame. */
  dash(enemy: Enemy): void {
    const { x, z } = enemy.position;
    const { aimX, aimZ, aimOriginX, aimOriginZ } = enemy;
    for (const side of SIDES) {
      this.position.set(x - aimZ * side * 0.8 - aimX * 0.3, 0.9, z + aimX * side * 0.8 - aimZ * 0.3);
      this.swords.add(this.position, lieFlat(this.rotation, aimX, aimZ), 1.1);
    }
    const length = Math.hypot(x - aimOriginX, z - aimOriginZ);
    this.streak.position.set(aimOriginX, 0.7, aimOriginZ);
    this.streak.rotation.y = -Math.atan2(z - aimOriginZ, x - aimOriginX);
    this.streak.scale.set(Math.max(0.01, length + enemy.radius), 1, enemy.radius * 1.8);
    this.streakLife = STREAK_LIFE;
    if (this.ghostWait > 0) return;
    this.ghostWait = GHOST.every;
    this.ghost(enemy, GHOST.life);
  }

  /** Chụp lại dáng đang hiện của con quái thành một bóng xanh đứng yên, tan trong `seconds` giây. */
  ghost(enemy: Enemy, seconds: number): void {
    const ghost = this.ghosts[this.nextGhost];
    this.nextGhost = (this.nextGhost + 1) % this.ghosts.length;
    this.copyFrame(ghost.mesh, enemy, 1);
    ghost.mesh.position.set(enemy.position.x, enemy.lift, enemy.position.z);
    ghost.life = ghost.seconds = seconds;
  }

  /** Cho tấm phẳng hiện đúng khung hình con quái đang dùng, to gấp `scale` lần. @returns true nếu ô đó đã vẽ sẵn yêu khí */
  private copyFrame(mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>, enemy: Enemy, scale: number): boolean {
    const { texture, width, height, pivotX, pivotY, columns, rows, sprite } = this.assets.get(enemyKey(enemy.id));
    const frame = sprite ? poseFrame(enemy, sprite) : 0;
    const column = frame % columns;
    const row = Math.floor(frame / columns);
    const size = enemy.size * scale;
    const { position, uv } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      // Thứ tự đỉnh của `PlaneGeometry(1, 1)`: trên trái, trên phải, dưới trái, dưới phải.
      const cornerU = i % 2;
      const cornerV = i < 2 ? 1 : 0;
      position.setXY(i, (cornerU - pivotX) * width * size, (cornerV - pivotY) * height * size);
      uv.setXY(i, ((enemy.facing > 0 ? cornerU : 1 - cornerU) + column) / columns, (cornerV + rows - 1 - row) / rows);
    }
    position.needsUpdate = uv.needsUpdate = true;
    mesh.material.map = texture;
    mesh.quaternion.copy(this.billboard);
    return sprite?.glowing?.includes(frame) ?? false;
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.billboard = billboard;
    this.clock += dt;
    this.ghostWait -= dt;
    for (const stuck of this.stuck) {
      if (stuck.life <= 0) continue;
      stuck.life -= dt;
      const sunk = Math.max(0, 1 - stuck.life / STUCK.sink);
      this.drop(stuck.x, stuck.z, stuck.scale, stuck.lean, -SWORD_LENGTH * stuck.scale * (STUCK.buried + sunk * (1 - STUCK.buried)));
    }
    this.restLife -= dt;
    if (this.restLife > 0) this.great.add(this.restSpot, this.restTurn, GREAT.scale);
    this.watchBoss(dt);
    this.fadeVeil(dt);
    this.swords.commit();
    this.great.commit();
    this.marks.update(dt);
    for (const ghost of this.ghosts) {
      ghost.life -= dt;
      ghost.mesh.visible = ghost.life > 0;
      ghost.mesh.material.opacity = Math.max(0, ghost.life / ghost.seconds) * GHOST.opacity;
    }
    this.streakLife -= dt;
    this.streak.visible = this.streakLife > 0;
    this.streak.material.opacity = Math.max(0, this.streakLife / STREAK_LIFE);
  }

  reset(): void {
    this.swords.clear();
    this.marks.clear();
    for (const stuck of this.stuck) stuck.life = 0;
    for (const ghost of this.ghosts) {
      ghost.life = 0;
      ghost.mesh.visible = false;
    }
    this.streakLife = this.ghostWait = this.restLife = this.talismanLife = 0;
    this.possessed = -1;
    this.isTorn = false;
    this.great.clear();
    this.gloom = 0;
    this.sky.setOmen(0);
    this.dark = this.darkTarget = 0;
    this.starsFresh = false;
    this.fadeVeil(0);
    this.aura.visible = false;
    for (const half of this.talisman) half.visible = false;
    this.streak.visible = false;
  }

  dispose(): void {
    this.blank.dispose();
  }

  /** Tối hay sáng lại theo `darken` của frame này, và cất chòm sao khi không còn ai vẽ. */
  private fadeVeil(dt: number): void {
    this.dark += (this.darkTarget - this.dark) * (1 - Math.exp(-VEIL.rate * dt));
    if (this.dark < 0.01 && this.darkTarget === 0) this.dark = 0;
    this.darkTarget = 0;
    this.veil.visible = this.dark > 0;
    this.veil.material.opacity = this.dark * VEIL.opacity;
    this.sky.setBlackout(this.dark);
    if (!this.starsFresh) {
      for (const mesh of this.starMeshes) mesh.visible = false;
      for (const mesh of this.starLines) mesh.visible = false;
    }
    this.starsFresh = false;
  }

  /** Con đã nhập thể thì bốc quầng yêu khí, đất nứt và sân tối đi. */
  private watchBoss(dt: number): void {
    let possessed: Enemy | null = null;
    for (const enemy of this.enemies.active) {
      if (enemy.isAlive && enemy.currentPhase?.miasma !== undefined) possessed = enemy;
    }
    const target = possessed?.currentPhase?.gloom ?? 0;
    const gloom = Math.abs(target - this.gloom) < 0.01 ? target : this.gloom + (target - this.gloom) * (1 - Math.exp(-3 * dt));
    if (gloom !== this.gloom) this.sky.setOmen((this.gloom = gloom));
    this.talismanLife -= dt;
    const t = 1 - this.talismanLife / TALISMAN_TIME;
    this.talisman.forEach((half, i) => {
      half.visible = this.talismanLife > 0 && possessed !== null;
      if (!half.visible || !possessed) return;
      const side = i === 0 ? -1 : 1;
      half.position.set(possessed.position.x + side * (0.1 + t * 1.1), 2.6 + t * (i === 0 ? 1.4 : 0.5), possessed.position.z + 0.4);
      half.quaternion.copy(this.billboard).multiply(this.rotation.setFromAxisAngle(FORWARD, -side * t * 2.2));
      half.material.opacity = Math.min(1, this.talismanLife * 2);
    });
    const miasma = possessed?.currentPhase?.miasma;
    this.aura.visible = miasma !== undefined;
    if (!possessed || miasma === undefined) return;
    const { x, z } = possessed.position;
    if (this.possessed !== possessed.life) {
      this.possessed = possessed.life;
      this.isTorn = false;
      for (const [dx, dz, radius] of FISSURES) this.marks.add(x + dx, z + dz, radius, POSSESSED_CRACK);
      this.vfx.shockwave(x, z, 6, miasma);
    }
    // Xé xong (hết tiếng gầm) thì hai nửa trấn phù bay đi.
    if (!this.isTorn && !possessed.isRoaring) {
      this.isTorn = true;
      this.talismanLife = TALISMAN_TIME;
    }
    // Quầng: chính dáng đang hiện, to hơn một chút và nằm ngay sau lưng.
    // Ô đã vẽ sẵn yêu khí thì chỉ viền nhẹ.
    const isPainted = this.copyFrame(this.aura, possessed, 1.1);
    this.aura.position.set(x, possessed.lift - 0.12, z - 0.12);
    this.aura.material.color.setHex(miasma).multiplyScalar(isPainted ? 1 : 2.8); // Áo boss sẫm màu, nhân lên thì quầng mới rõ.
    this.aura.material.opacity = (isPainted ? 0.2 : 0.65) + Math.sin(this.clock * 7) * 0.15;
    this.emberWait -= dt;
    if (this.emberWait > 0) return;
    this.emberWait = 0.05;
    this.vfx.trail(x + (Math.random() - 0.5) * 1.4, 0.2 + Math.random() * 2.4, z, miasma);
  }

  /** Một thanh chúc mũi xuống, mũi cách sàn `tip` (âm là đã cắm xuống). */
  private drop(x: number, z: number, scale: number, lean: number, tip: number): void {
    this.position.set(0, (SWORD_LENGTH * scale) / 2, 0).applyQuaternion(this.billboard);
    this.position.x += x;
    this.position.y += tip;
    this.position.z += z;
    this.swords.add(this.position, standUp(this.rotation, this.billboard, -Math.PI / 2 + lean), scale);
  }
}

/** Lá trấn phù giấy vàng, chữ son. */
function paintTalisman(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.scale(2, 4);
    ctx.fillStyle = '#e9c964';
    ctx.fillRect(8, 2, 48, 92);
    ctx.strokeStyle = '#a8231c';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 6, 40, 84);
    ctx.beginPath();
    for (const [x, y] of [[32, 14], [22, 28], [42, 36], [22, 50], [44, 60], [24, 72], [32, 84]]) ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Ảnh vẽ tải xong thì đè lên lá phù vẽ bằng code.
  const picture = new Image();
  picture.onload = () => {
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    ctx?.drawImage(picture, 0, 0, canvas.width, canvas.height);
    texture.needsUpdate = true;
  };
  picture.src = '/assets/effects/trieu_khoi/tran_phu.webp';
  return texture;
}

/** Ngôi sao bốn cánh có quầng xanh trắng. */
function paintStar(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.18, 'rgba(170,205,255,0.85)');
    glow.addColorStop(1, 'rgba(80,120,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const reach = i % 2 === 0 ? 62 : 9;
      ctx.lineTo(64 + Math.cos(angle) * reach, 64 + Math.sin(angle) * reach);
    }
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Vệt kiếm: mờ ở đuôi, sáng dần về mũi, mảnh ở hai mép. */
function paintStreak(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < 32; y++) {
      const across = 1 - Math.abs(y - 15.5) / 16;
      const gradient = ctx.createLinearGradient(0, 0, 128, 0);
      gradient.addColorStop(0, 'rgba(255,255,255,0)');
      gradient.addColorStop(1, `rgba(255,255,255,${across ** 2})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, y, 128, 1);
    }
  }
  return new THREE.CanvasTexture(canvas);
}
