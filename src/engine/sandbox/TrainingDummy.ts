/**
 * @file Hình nộm tập luyện: nhận đòn, bị đẩy lùi, cảnh báo rồi phản công, gục và đứng dậy. Mặc định được cất.
 * Là ví dụ mẫu cho một `CombatTarget` đứng riêng và cách dùng `Telegraph`. Bật trong `AnimationInspector`; số liệu ở `TRAINING_DUMMY`.
 */
import * as THREE from 'three';
import { TRAINING_DUMMY } from '../../data/characterConfig';
import type { CollisionWorld, HitResult, IncomingHit } from '../character/CharacterController';
import {
  applyPartAsset,
  createPartMesh,
  DUMMY_PART_IDS,
  dummyPartKey,
  PIXEL,
  type DummyPartId,
  type PartMesh,
} from '../character/CharacterPartsFactory';
import type { AssetRegistry } from '../core/AssetRegistry';
import type { CombatTarget } from '../systems/CombatSystem';
import type { Telegraph, VFXManager } from './VFXManager';

/** Những gì hình nộm cần từ thế giới bên ngoài. Engine cung cấp. */
export interface DummyContext {
  assets: AssetRegistry;
  world: CollisionWorld;
  vfx: VFXManager;
  /** Góc xoay billboard dùng chung với nhân vật; được đọc lại mỗi frame. */
  billboard: THREE.Quaternion;
  /** Vị trí người chơi; được đọc lại mỗi frame. */
  playerPosition: THREE.Vector3;
  getPlayerRadius(): number;
  /** Gây sát thương cho người chơi, theo đúng quy tắc đỡ đòn và i-frame. */
  hitPlayer(hit: IncomingHit): HitResult;
  /** Cảnh báo bắt đầu. */
  onWarning(): void;
  onStrike(kind: DummyAttack): void;
}

export type DummyAttack = 'slash' | 'projectile';
type DummyPhase = 'COOLDOWN' | 'TELEGRAPH' | 'DOWN';

const WARNING_COLOR = 0xff2a1f;
const STRIKE_COLOR = 0xff4326;
const BAR_WIDTH = 1.3;
const BAR_HEIGHT = 0.13;
const LANE_STEP = 0.25;
const PROJECTILE_HEIGHT = 0.85;
const KNOCKBACK_DAMPING = 8;
const STRIKE_ANIMATION = 0.35;
const FALL_TIME = 0.35;
const RISE_TIME = 0.4;

/**
 * Hình nộm tập luyện: nhận sát thương, bị đẩy lùi và cứ mỗi chu kỳ lại tấn công. Người chơi ở gần
 * thì nó chém vòng quanh, ở xa thì nó bắn đạn theo làn. Mỗi đòn đều có cảnh báo đỏ trên sàn; vùng
 * nguy hiểm bị khoá khi cảnh báo bắt đầu, nên người chơi luôn né được.
 */
export class TrainingDummy implements CombatTarget {
  readonly root = new THREE.Group();
  readonly position = this.root.position;
  readonly radius = TRAINING_DUMMY.radius;

  private readonly figure = new THREE.Group();
  private readonly upper = new THREE.Group();
  private readonly parts: Record<DummyPartId, PartMesh>;
  private readonly bar = new THREE.Group();
  private readonly barFill: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly barLag: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly telegraph: Telegraph;
  private readonly orb: THREE.Object3D;
  private readonly home: THREE.Vector3;

  private hp: number = TRAINING_DUMMY.maxHp;
  private lagHp: number = TRAINING_DUMMY.maxHp;
  private phase: DummyPhase = 'COOLDOWN';
  private phaseTime = 0;
  private attack: DummyAttack = 'slash';
  private isAttackEnabled = true;
  private strikeTime = STRIKE_ANIMATION;
  private sinceHit = Infinity;
  private flashTime = 0;
  private wobble = 0;
  private wobbleSpeed = 0;
  private facing: 1 | -1 = -1;
  private readonly knockback = new THREE.Vector2();

  /** Vùng nguy hiểm đã khoá: tâm vòng chém, hoặc gốc và hướng của làn đạn. */
  private readonly aimOrigin = new THREE.Vector3();
  private readonly aimDirection = new THREE.Vector3(1, 0, 0);
  private laneLength = 0;
  /** Quãng đường đạn đã bay. Âm nghĩa là không có đạn. */
  private projectileTravel = -1;
  private readonly probe = new THREE.Vector3();

  constructor(
    private readonly context: DummyContext,
    x: number,
    z: number,
  ) {
    this.root.name = 'trainingDummy';
    this.position.set(x, 0, z);
    this.home = this.position.clone();

    this.parts = Object.fromEntries(DUMMY_PART_IDS.map((id) => [id, createPartMesh(id)])) as Record<
      DummyPartId,
      PartMesh
    >;
    for (const id of DUMMY_PART_IDS) {
      const asset = context.assets.get(dummyPartKey(id));
      applyPartAsset(this.parts[id], asset, asset.texture);
    }
    const { post, trunk, arm } = this.parts;
    post.position.z = -0.02;
    this.upper.position.y = 9 * PIXEL;
    arm.position.set(15 * PIXEL, 23 * PIXEL, 0.03);
    this.upper.add(trunk, arm);
    this.figure.add(post, this.upper);
    this.root.add(this.figure, this.bar);

    this.bar.position.y = 2.15;
    this.addBarPlane(0x0c0e1a, BAR_WIDTH + 0.06, BAR_HEIGHT + 0.06, 10);
    this.barLag = this.addBarPlane(0xffe2a8, BAR_WIDTH, BAR_HEIGHT, 11);
    this.barFill = this.addBarPlane(0xe8483f, BAR_WIDTH, BAR_HEIGHT, 12);

    this.telegraph = context.vfx.createTelegraph(WARNING_COLOR);
    this.orb = context.vfx.createOrb(STRIKE_COLOR);
  }

  /** Bật hoặc tắt đòn tấn công. Tắt sẽ huỷ cả cảnh báo đang chạy. */
  setAttackEnabled(isEnabled: boolean): void {
    this.isAttackEnabled = isEnabled;
    if (!isEnabled && this.phase === 'TELEGRAPH') this.enterPhase('COOLDOWN');
  }

  /** Hiện hoặc cất hình nộm. Cả hai đều đưa nó về chỗ cũ, hồi đầy máu và huỷ cảnh báo lẫn đạn đang bay. */
  setActive(isActive: boolean): void {
    this.root.visible = isActive;
    this.hp = this.lagHp = TRAINING_DUMMY.maxHp;
    this.enterPhase('COOLDOWN');
    this.projectileTravel = -1;
    this.orb.visible = false;
    this.knockback.set(0, 0);
    this.position.copy(this.home);
  }

  /** Đang gục thì kỹ năng thường không nhắm vào. */
  get isTargetable(): boolean {
    return this.phase !== 'DOWN';
  }

  receiveHit(hit: IncomingHit): boolean {
    if (this.phase === 'DOWN') return false;
    this.hp = Math.max(0, this.hp - hit.damage);
    this.sinceHit = 0;
    this.flashTime = 0.1;
    const length = Math.hypot(hit.directionX, hit.directionZ) || 1;
    this.knockback.set((hit.directionX / length) * hit.knockback, (hit.directionZ / length) * hit.knockback);
    // Góc âm là ngả về phía hướng mặt, nên bị đánh từ phía trước thì ngả ra sau.
    this.wobbleSpeed += -Math.sign(hit.directionX || 1) * this.facing * Math.min(9, 3 + hit.damage * 0.12);
    if (this.hp === 0) {
      this.enterPhase('DOWN');
      this.context.vfx.mistRing(this.position.x, this.position.z, 0.6, 12);
    }
    return true;
  }

  update(dt: number): void {
    this.sinceHit += dt;
    this.phaseTime += dt;
    this.strikeTime += dt;
    this.updateMotion(dt);
    this.updatePhase();
    this.updateProjectile(dt);
    this.updateVisuals(dt);
  }

  /** Giải phóng mesh của hình nộm. Cảnh báo và đạn thuộc về `VFXManager`. */
  dispose(): void {
    this.root.removeFromParent();
    for (const id of DUMMY_PART_IDS) {
      const mesh = this.parts[id];
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.customDepthMaterial.dispose();
    }
    for (const child of this.bar.children as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]) {
      child.geometry.dispose();
      child.material.dispose();
    }
  }

  private enterPhase(phase: DummyPhase): void {
    this.phase = phase;
    this.phaseTime = 0;
    if (phase !== 'TELEGRAPH') this.telegraph.hide();
  }

  private updateMotion(dt: number): void {
    this.position.x += this.knockback.x * dt;
    this.position.z += this.knockback.y * dt;
    this.knockback.multiplyScalar(Math.exp(-KNOCKBACK_DAMPING * dt));
    // Không bị đánh một lúc thì tự trượt về chỗ cũ, để không kẹt ở góc đấu trường.
    if (this.sinceHit > TRAINING_DUMMY.returnDelay && this.phase === 'COOLDOWN') {
      this.position.lerp(this.home, 1 - Math.exp(-2 * dt));
    }
    this.context.world.resolveCircle(this.position, this.radius);
  }

  private updatePhase(): void {
    const { interval, telegraph, respawnDelay, maxHp } = TRAINING_DUMMY;
    switch (this.phase) {
      case 'COOLDOWN':
        if (this.phaseTime >= interval - telegraph && this.isAttackEnabled) this.beginTelegraph();
        break;
      case 'TELEGRAPH':
        this.telegraph.setProgress(this.phaseTime / telegraph);
        if (this.phaseTime >= telegraph) this.strike();
        break;
      case 'DOWN':
        if (this.phaseTime >= respawnDelay) {
          this.hp = this.lagHp = maxHp;
          this.enterPhase('COOLDOWN');
        }
        break;
    }
  }

  private beginTelegraph(): void {
    const { slash, projectile } = TRAINING_DUMMY;
    const { playerPosition } = this.context;
    this.enterPhase('TELEGRAPH');
    this.context.onWarning();
    this.aimOrigin.copy(this.position);
    this.aimDirection.subVectors(playerPosition, this.position).setY(0);
    const distance = this.aimDirection.length();
    if (distance > 0.01) this.aimDirection.divideScalar(distance);
    else this.aimDirection.set(this.facing, 0, 0);
    if (Math.abs(this.aimDirection.x) > 0.05) this.facing = this.aimDirection.x > 0 ? 1 : -1;

    this.attack = distance < slash.radius ? 'slash' : 'projectile';
    if (this.attack === 'slash') {
      this.telegraph.showCircle(this.aimOrigin.x, this.aimOrigin.z, slash.radius);
      return;
    }
    this.laneLength = this.measureLane(projectile.range);
    this.telegraph.showLane(
      this.aimOrigin.x, this.aimOrigin.z, this.aimDirection.x, this.aimDirection.z,
      this.laneLength, projectile.radius * 2,
    );
  }

  /** Chiều dài làn đạn trước khi chạm cột hoặc tường. */
  private measureLane(range: number): number {
    let length = LANE_STEP;
    while (length < range) {
      const x = this.aimOrigin.x + this.aimDirection.x * length;
      const z = this.aimOrigin.z + this.aimDirection.z * length;
      this.probe.set(x, 0, z);
      this.context.world.resolveCircle(this.probe, 0.12);
      if (this.probe.x !== x || this.probe.z !== z) break;
      length += LANE_STEP;
    }
    return length;
  }

  private strike(): void {
    const { slash } = TRAINING_DUMMY;
    const { vfx, billboard, playerPosition } = this.context;
    this.enterPhase('COOLDOWN');
    this.strikeTime = 0;
    this.context.onStrike(this.attack);
    if (this.attack === 'projectile') {
      this.projectileTravel = 0;
      return;
    }
    vfx.slash(this.aimOrigin, billboard, this.facing, 0, 0, slash.radius, STRIKE_COLOR);
    vfx.slash(this.aimOrigin, billboard, -this.facing, 0, 1, slash.radius, STRIKE_COLOR);
    vfx.shockwave(this.aimOrigin.x, this.aimOrigin.z, slash.radius, STRIKE_COLOR);
    vfx.mistRing(this.aimOrigin.x, this.aimOrigin.z, slash.radius * 0.6, 10);
    const dx = playerPosition.x - this.aimOrigin.x;
    const dz = playerPosition.z - this.aimOrigin.z;
    if (Math.hypot(dx, dz) <= slash.radius + this.context.getPlayerRadius() * 0.5) {
      this.context.hitPlayer({
        damage: slash.damage,
        knockback: slash.knockback,
        directionX: dx || this.facing,
        directionZ: dz,
      });
    }
  }

  private updateProjectile(dt: number): void {
    if (this.projectileTravel < 0) return;
    const { projectile } = TRAINING_DUMMY;
    const { vfx, playerPosition } = this.context;
    const before = this.projectileTravel;
    const after = Math.min(this.laneLength, before + projectile.speed * dt);
    this.projectileTravel = after;

    // Kiểm tra cả đoạn đường vừa bay, để đạn nhanh không xuyên qua người chơi.
    const toPlayerX = playerPosition.x - this.aimOrigin.x;
    const toPlayerZ = playerPosition.z - this.aimOrigin.z;
    const along = toPlayerX * this.aimDirection.x + toPlayerZ * this.aimDirection.z;
    const nearest = Math.min(after, Math.max(before, along));
    const missX = toPlayerX - this.aimDirection.x * nearest;
    const missZ = toPlayerZ - this.aimDirection.z * nearest;
    const isTouching = Math.hypot(missX, missZ) <= projectile.radius + this.context.getPlayerRadius();
    // Khi người chơi đang có i-frame, đạn bay xuyên qua.
    const hasHit =
      isTouching &&
      this.context.hitPlayer({
        damage: projectile.damage,
        knockback: projectile.knockback,
        directionX: this.aimDirection.x,
        directionZ: this.aimDirection.z,
      }) !== 'IGNORED';

    const travel = hasHit ? nearest : after;
    const x = this.aimOrigin.x + this.aimDirection.x * travel;
    const z = this.aimOrigin.z + this.aimDirection.z * travel;
    this.orb.position.set(x, PROJECTILE_HEIGHT, z);
    vfx.trail(x, PROJECTILE_HEIGHT, z, STRIKE_COLOR);
    if (hasHit || after >= this.laneLength) {
      this.projectileTravel = -1;
      vfx.impact(x, PROJECTILE_HEIGHT, z, 0, STRIKE_COLOR, 0.8);
    }
  }

  private updateVisuals(dt: number): void {
    const { billboard } = this.context;
    this.figure.quaternion.copy(billboard);
    this.figure.scale.x = this.facing;
    this.bar.quaternion.copy(billboard);

    // Lò xo tắt dần cho cú lắc khi bị đánh.
    this.wobbleSpeed += (-170 * this.wobble - 9 * this.wobbleSpeed) * dt;
    this.wobble += this.wobbleSpeed * dt;
    this.upper.rotation.z = this.wobble + this.fallAngle();
    this.parts.arm.rotation.z = this.armAngle();

    this.flashTime = Math.max(0, this.flashTime - dt);
    const flash = this.flashTime > 0 ? 1 : 0;
    const warning = this.phase === 'TELEGRAPH' ? 0.25 * (0.5 + 0.5 * Math.sin(this.phaseTime * 22)) : 0;
    for (const id of DUMMY_PART_IDS) this.parts[id].material.emissive.setRGB(flash || warning, flash, flash);

    this.orb.visible = this.projectileTravel >= 0;
    this.lagHp += (this.hp - this.lagHp) * (1 - Math.exp(-5 * dt));
    this.bar.visible = this.phase !== 'DOWN';
    this.setBar(this.barFill, this.hp);
    this.setBar(this.barLag, this.lagHp);
  }

  private fallAngle(): number {
    if (this.phase !== 'DOWN') return 0;
    const fall = Math.min(1, this.phaseTime / FALL_TIME);
    const rise = Math.min(1, Math.max(0, (this.phaseTime - TRAINING_DUMMY.respawnDelay + RISE_TIME) / RISE_TIME));
    return 1.45 * fall * fall * (1 - rise);
  }

  /** Giơ vũ khí lên trong lúc cảnh báo, rồi bổ xuống khi ra đòn. */
  private armAngle(): number {
    if (this.phase === 'TELEGRAPH') {
      const raise = Math.min(1, this.phaseTime / (TRAINING_DUMMY.telegraph * 0.6));
      return -0.3 + 1.3 * raise;
    }
    if (this.strikeTime < STRIKE_ANIMATION) {
      const t = this.strikeTime / STRIKE_ANIMATION;
      return t < 0.3 ? 1 - 3 * (t / 0.3) : -2 + 1.7 * ((t - 0.3) / 0.7);
    }
    return -0.3;
  }

  private addBarPlane(
    color: number,
    width: number,
    height: number,
    renderOrder: number,
  ): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false }),
    );
    mesh.renderOrder = renderOrder;
    this.bar.add(mesh);
    return mesh;
  }

  /** Co thanh máu về mép trái. */
  private setBar(mesh: THREE.Mesh, hp: number): void {
    const ratio = Math.max(0.0001, hp / TRAINING_DUMMY.maxHp);
    mesh.scale.x = ratio;
    mesh.position.x = (-BAR_WIDTH * (1 - ratio)) / 2;
  }
}
