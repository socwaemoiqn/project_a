import * as THREE from 'three';
import { WEAPONS, type Evolution, type WeaponId } from '../../data/weapons';
import type { CharacterController } from '../character/CharacterController';
import { ObjectPool } from '../core/ObjectPool';
import { Projectile } from '../entities/Projectile';
import { paintPixels, SpriteBatch } from '../entities/SpriteBatch';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem, CombatTarget } from './CombatSystem';
import type { UpgradeSystem } from './UpgradeSystem';

export interface WeaponContext {
  player: CharacterController;
  combat: CombatSystem;
  upgrades: UpgradeSystem;
  vfx: VFXManager;
  onFire(id: WeaponId): void;
}

const MAX_SWORDS = 96;
const MAX_WHEELS = 24;
const MAX_BLADES = Math.max(
  ...[...WEAPONS.kiem_tran.levels, WEAPONS.kiem_tran.evolution.stats].map(({ count, rings = 1 }) => count * rings),
);
/** Kiếm bay ngang ngực nhân vật. */
const FLY_HEIGHT = 0.95;
const TRAIL_INTERVAL = 0.035;
/** Vòng kiếm phía trong nhỏ bằng chừng này vòng ngoài. */
const INNER_RING = 0.58;
/** Phong Hoả Luân tự quay, radian mỗi giây, và về tới gần người chơi chừng này thì biến mất. */
const WHEEL_SPIN = 16;
const WHEEL_CATCH = 0.5;

/** Phi kiếm trắng quay mũi sang phải, nhuộm màu theo vũ khí bằng instance color. */
const SWORD = [
  '...o..............',
  '..oho.oooooooooo..',
  'ooohhowwwwwwwwwwo.',
  'dddhhwggggggggggwo',
  'ooohhowwwwwwwwwwo.',
  '..oho.oooooooooo..',
  '...o..............',
];
const SWORD_COLORS = { o: '#3b4a63', w: '#ffffff', g: '#d5e6ee', h: '#b9c7d6', d: '#8fa0b5' };

/** Bánh xe lửa có bốn lưỡi, cũng nhuộm màu bằng instance color. */
const WHEEL = [
  '....oww......',
  '...owwo......',
  '...owgooo..o.',
  '..oogggggooww',
  '.ogggooogggww',
  '.oggo...oggwo',
  'ooggo...oggoo',
  'owggo...oggo.',
  'wwgggooogggo.',
  'wwooggggooo..',
  '.o..ooogwo...',
  '......owwo...',
  '......wwo....',
];
const WHEEL_COLORS = { o: '#5a3a34', w: '#ffffff', g: '#dcd2cc' };

interface LeveledWeapon<T> {
  color: number;
  levels: readonly T[];
  evolution: Evolution<T>;
}

/** Chỉ số ở cấp `level`. Quá cấp cuối là dạng tiến hoá. */
const statsAt = <T>({ levels, evolution }: LeveledWeapon<T>, level: number): T =>
  level > levels.length ? evolution.stats : levels[level - 1];

const colorAt = <T>({ color, levels, evolution }: LeveledWeapon<T>, level: number): number =>
  level > levels.length ? evolution.color : color;

/** Các vũ khí tự động. Chạy ở mọi trạng thái của nhân vật, nên không ảnh hưởng đến chém, đỡ và chiêu. */
export class WeaponSystem {
  readonly group = new THREE.Group();
  private readonly swords = new ObjectPool(MAX_SWORDS, () => new Projectile());
  private readonly wheels = new ObjectPool(MAX_WHEELS, () => new Projectile());
  private readonly swordBatch = new SpriteBatch(
    'spiritSwords', paintPixels(SWORD, SWORD_COLORS), 1, SWORD.length / SWORD[0].length, MAX_SWORDS + MAX_BLADES,
  );
  /** Tấm rộng 2, nên `scale` chính là bán kính. */
  private readonly wheelBatch = new SpriteBatch('fireWheels', paintPixels(WHEEL, WHEEL_COLORS), 2, 2, MAX_WHEELS);
  /** Số giây còn lại trước lần ra đòn kế tiếp. Kiếm Trận đánh liên tục nên không dùng. */
  private readonly timers: Record<WeaponId, number> = {
    ngu_kiem: 0, kiem_tran: 0, thanh_lien: 0, thien_loi: 0, phong_luan: 0,
  };
  /** Hồi chiêu đầy đủ của lần ra đòn gần nhất, để tính phần còn lại cho HUD. */
  private readonly durations: Record<WeaponId, number> = {
    ngu_kiem: 1, kiem_tran: 1, thanh_lien: 1, thien_loi: 1, phong_luan: 1,
  };
  private orbitAngle = 0;
  private clock = 0;
  /** Số lần sen còn phải nở thêm, thời gian chờ và bán kính của lần kế. */
  private echoesLeft = 0;
  private echoTime = 0;
  private echoRadius = 0;
  /** Thời điểm mỗi mục tiêu được phép trúng Kiếm Trận lần nữa. Số khoá không vượt quá số quái trong pool. */
  private readonly orbitReadyAt = new Map<CombatTarget, number>();
  private readonly near: CombatTarget[] = [];
  private readonly blast: CombatTarget[] = [];
  /** Các mục tiêu đã dính sét trong lượt này. */
  private readonly shocked: CombatTarget[] = [];
  private readonly position = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly inverseCamera = new THREE.Quaternion();
  private readonly roll = new THREE.Quaternion();
  private static readonly FORWARD = new THREE.Vector3(0, 0, 1);

  constructor(private readonly context: WeaponContext) {
    this.group.name = 'autoWeapons';
    this.group.add(this.swordBatch.mesh, this.wheelBatch.mesh);
  }

  /** Cất hết những gì đang bay và ra đòn lại từ đầu. */
  reset(): void {
    for (const pool of [this.swords, this.wheels]) {
      for (let i = pool.active.length - 1; i >= 0; i--) pool.release(pool.active[i]);
    }
    for (const id of Object.keys(this.timers) as WeaponId[]) this.timers[id] = 0;
    this.echoesLeft = 0;
    this.orbitReadyAt.clear();
  }

  /** Phần hồi chiêu còn lại, 0..1. Kiếm Trận đánh liên tục nên luôn bằng 0. */
  cooldownRatio(id: WeaponId): number {
    return this.timers[id] / this.durations[id];
  }

  update(dt: number, camera: THREE.Camera): void {
    this.clock += dt;
    this.inverseCamera.copy(camera.quaternion).invert();
    this.swordBatch.begin();
    this.wheelBatch.begin();
    this.updateFlyingSwords(dt, camera);
    this.updateSwordArray(dt, camera);
    this.updateLotus(dt);
    this.updateLightning(dt, camera);
    this.updateWheels(dt, camera);
    this.swordBatch.end();
    this.wheelBatch.end();
  }

  /** Đếm ngược hồi chiêu. Trả về true khi đã có vũ khí và sẵn sàng ra đòn. */
  private isReady(id: WeaponId, dt: number): boolean {
    this.timers[id] = Math.max(0, this.timers[id] - dt);
    return this.timers[id] === 0 && this.context.upgrades.weaponLevels[id] > 0;
  }

  private startCooldown(id: WeaponId, cooldown: number): void {
    this.timers[id] = this.durations[id] = cooldown * this.context.upgrades.stats.cooldown;
    this.context.onFire(id);
  }

  private updateFlyingSwords(dt: number, camera: THREE.Camera): void {
    const { player, combat, upgrades } = this.context;
    const weapon = WEAPONS.ngu_kiem;
    const level = upgrades.weaponLevels.ngu_kiem;
    const color = colorAt(weapon, level);
    const { active } = this.swords;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const sword = active[i];
      sword.advance(dt);
      this.strikeAlongPath(sword, weapon.knockback, color, 'ngu_kiem');
      if (sword.hitsLeft <= 0 || sword.distanceLeft <= 0) {
        this.swords.release(sword);
        continue;
      }
      this.dropTrail(sword, dt, color);
      this.drawSword(sword.position, sword.directionX, sword.directionZ, camera, color);
    }

    if (!this.isReady('ngu_kiem', dt)) return;
    const { x, z } = player.position;
    // Không có mục tiêu trong tầm thì giữ kiếm sẵn sàng.
    const target = combat.findNearest(x, z, weapon.range);
    if (!target) return;
    const { damage, cooldown, count, pierce, spread = weapon.spread } = statsAt(weapon, level);
    const aim = Math.atan2(target.position.z - z, target.position.x - x);
    for (let i = 0; i < count; i++) {
      this.swords.acquire()?.launch(
        x, FLY_HEIGHT, z, aim + (i - (count - 1) / 2) * spread, weapon.speed, weapon.range, weapon.hitRadius,
        damage * upgrades.stats.damage, pierce + 1,
      );
    }
    this.startCooldown('ngu_kiem', cooldown);
  }

  private strikeAlongPath(projectile: Projectile, knockback: number, color: number, source: WeaponId): void {
    const { combat } = this.context;
    const { position, directionX, directionZ, damage, struck } = projectile;
    const count = combat.findTargets(position.x, position.z, projectile.radius, this.near);
    for (let i = 0; i < count && projectile.hitsLeft > 0; i++) {
      const target = this.near[i];
      if (struck.includes(target)) continue;
      if (!combat.hurt(target, { damage, knockback, directionX, directionZ }, color, source)) continue;
      struck.push(target);
      projectile.hitsLeft--;
    }
  }

  private dropTrail(projectile: Projectile, dt: number, color: number): void {
    projectile.trailTime -= dt;
    if (projectile.trailTime > 0) return;
    projectile.trailTime = TRAIL_INTERVAL;
    this.context.vfx.trail(projectile.position.x, FLY_HEIGHT, projectile.position.z, color);
  }

  private updateSwordArray(dt: number, camera: THREE.Camera): void {
    const weapon = WEAPONS.kiem_tran;
    const level = this.context.upgrades.weaponLevels.kiem_tran;
    if (level === 0) return;
    const { damage, count, radius, rings = 1 } = statsAt(weapon, level);
    const color = colorAt(weapon, level);
    this.orbitAngle = (this.orbitAngle + weapon.spin * dt) % (Math.PI * 2);
    for (let ring = 0; ring < rings; ring++) {
      const spin = ring % 2 === 0 ? 1 : -1;
      const reach = radius * INNER_RING ** ring;
      for (let i = 0; i < count; i++) {
        this.swingBlade((this.orbitAngle + (i / count) * Math.PI * 2) * spin, spin, reach, damage, color, camera);
      }
    }
  }

  private swingBlade(angle: number, spin: number, reach: number, damage: number, color: number, camera: THREE.Camera): void {
    const { player, combat, upgrades } = this.context;
    const { hitRadius, knockback, hitInterval } = WEAPONS.kiem_tran;
    const directionX = Math.cos(angle);
    const directionZ = Math.sin(angle);
    this.position.set(player.position.x + directionX * reach, FLY_HEIGHT, player.position.z + directionZ * reach);
    // Mũi kiếm hướng theo chiều quay.
    this.drawSword(this.position, -directionZ * spin, directionX * spin, camera, color);

    const found = combat.findTargets(this.position.x, this.position.z, hitRadius, this.near);
    for (let n = 0; n < found; n++) {
      const target = this.near[n];
      if ((this.orbitReadyAt.get(target) ?? 0) > this.clock) continue;
      // Hồi chiêu ngắn hơn thì mỗi con cũng trúng dày hơn.
      if (combat.hurt(target, { damage: damage * upgrades.stats.damage, knockback, directionX, directionZ }, color, 'kiem_tran')) {
        this.orbitReadyAt.set(target, this.clock + hitInterval * upgrades.stats.cooldown);
      }
    }
  }

  private updateLotus(dt: number): void {
    const { player, combat, upgrades } = this.context;
    const weapon = WEAPONS.thanh_lien;
    const level = upgrades.weaponLevels.thanh_lien;
    if (this.echoesLeft > 0) {
      this.echoTime -= dt;
      if (this.echoTime <= 0) {
        this.echoesLeft--;
        this.echoTime = weapon.echoDelay;
        this.echoRadius *= weapon.echoGrowth;
        this.bloom(this.echoRadius, level);
      }
    }
    if (!this.isReady('thanh_lien', dt)) return;
    const { cooldown, radius, echoes = 0 } = statsAt(weapon, level);
    // Chờ có quái trong tầm mới nổ, để không phí nhịp.
    if (combat.findTargets(player.position.x, player.position.z, radius, this.near) === 0) return;
    this.bloom(radius, level);
    this.echoesLeft = echoes;
    this.echoTime = weapon.echoDelay;
    this.echoRadius = radius;
    this.startCooldown('thanh_lien', cooldown);
  }

  /** Một lần sen nở quanh người chơi. */
  private bloom(radius: number, level: number): void {
    const { player, upgrades, vfx } = this.context;
    const weapon = WEAPONS.thanh_lien;
    const { x, z } = player.position;
    const color = colorAt(weapon, level);
    this.explode(x, z, radius, statsAt(weapon, level).damage * upgrades.stats.damage, weapon.knockback, color, 'thanh_lien');
    vfx.lotusPulse(x, z, radius, color);
  }

  /** Gây sát thương lên mọi mục tiêu trong hình tròn và đẩy chúng ra xa tâm. */
  private explode(
    x: number, z: number, radius: number, damage: number, knockback: number, color: number, source: WeaponId,
  ): void {
    const { combat } = this.context;
    const count = combat.findTargets(x, z, radius, this.blast);
    for (let i = 0; i < count; i++) {
      const target = this.blast[i];
      const directionX = target.position.x - x;
      const directionZ = target.position.z - z;
      combat.hurt(target, { damage, knockback, directionX, directionZ }, color, source);
    }
  }

  private updateLightning(dt: number, camera: THREE.Camera): void {
    if (!this.isReady('thien_loi', dt)) return;
    const { player, combat, upgrades, vfx } = this.context;
    const weapon = WEAPONS.thien_loi;
    const level = upgrades.weaponLevels.thien_loi;
    const found = combat.findTargets(player.position.x, player.position.z, weapon.range, this.near);
    if (found === 0) return;
    const { damage, cooldown, count, radius, chain = 0 } = statsAt(weapon, level);
    const color = colorAt(weapon, level);
    const power = damage * upgrades.stats.damage;
    this.shocked.length = 0;
    for (let i = 0; i < Math.min(count, found); i++) {
      // Bốc ngẫu nhiên không lặp: đổi chỗ với phần tử thứ i.
      const pick = i + Math.floor(Math.random() * (found - i));
      const target = this.near[pick];
      this.near[pick] = this.near[i];
      this.near[i] = target;
      const { x, z } = target.position;
      this.shocked.push(target);
      this.explode(x, z, radius, power, weapon.knockback, color, 'thien_loi');
      vfx.lightningStrike(x, z, radius, camera.quaternion, color);
      if (chain > 0) this.chainFrom(target, chain, power, color, camera);
    }
    this.startCooldown('thien_loi', cooldown);
  }

  /** Sét nhảy tiếp sang mục tiêu gần nhất chưa dính, tối đa `jumps` lần. */
  private chainFrom(source: CombatTarget, jumps: number, damage: number, color: number, camera: THREE.Camera): void {
    const { combat, vfx } = this.context;
    const { chainRange, knockback } = WEAPONS.thien_loi;
    let current = source;
    for (let jump = 0; jump < jumps; jump++) {
      const { x, z } = current.position;
      const count = combat.findTargets(x, z, chainRange, this.blast);
      let next: CombatTarget | null = null;
      let best = Infinity;
      for (let i = 0; i < count; i++) {
        const candidate = this.blast[i];
        const distance = Math.hypot(candidate.position.x - x, candidate.position.z - z);
        if (distance >= best || this.shocked.includes(candidate)) continue;
        best = distance;
        next = candidate;
      }
      if (!next) return;
      const { position } = next;
      vfx.bolt(x, FLY_HEIGHT, z, position.x, FLY_HEIGHT, position.z, camera.quaternion, color);
      combat.hurt(next, { damage, knockback, directionX: position.x - x, directionZ: position.z - z }, color, 'thien_loi');
      this.shocked.push(next);
      current = next;
    }
  }

  private updateWheels(dt: number, camera: THREE.Camera): void {
    const { player, combat, upgrades } = this.context;
    const weapon = WEAPONS.phong_luan;
    const level = upgrades.weaponLevels.phong_luan;
    const color = colorAt(weapon, level);
    const { x, z } = player.position;
    this.roll.setFromAxisAngle(WeaponSystem.FORWARD, -this.clock * WHEEL_SPIN);
    this.rotation.copy(camera.quaternion).multiply(this.roll);
    const { active } = this.wheels;
    for (let i = active.length - 1; i >= 0; i--) {
      const wheel = active[i];
      if (wheel.isReturning && this.steerHome(wheel, x, z)) {
        this.wheels.release(wheel);
        continue;
      }
      wheel.advance(dt);
      this.strikeAlongPath(wheel, weapon.knockback, color, 'phong_luan');
      if (!wheel.isReturning && wheel.distanceLeft <= 0) {
        wheel.isReturning = true;
        wheel.distanceLeft = Infinity;
        // Lượt về đánh lại được những con đã trúng lượt đi.
        wheel.struck.length = 0;
      }
      this.dropTrail(wheel, dt, color);
      this.wheelBatch.add(wheel.position, this.rotation, wheel.radius, color);
    }

    if (!this.isReady('phong_luan', dt)) return;
    const target = combat.findNearest(x, z, weapon.range + 1);
    if (!target) return;
    const { damage, cooldown, count, radius, spread = weapon.spread } = statsAt(weapon, level);
    const aim = Math.atan2(target.position.z - z, target.position.x - x);
    for (let i = 0; i < count; i++) {
      this.wheels.acquire()?.launch(
        x, FLY_HEIGHT, z, aim + (i - (count - 1) / 2) * spread, weapon.speed, weapon.range, radius,
        damage * upgrades.stats.damage, Infinity,
      );
    }
    this.startCooldown('phong_luan', cooldown);
  }

  /** Hướng bánh xe về người chơi. Trả về true khi đã về tới nơi. */
  private steerHome(wheel: Projectile, x: number, z: number): boolean {
    const dx = x - wheel.position.x;
    const dz = z - wheel.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= WHEEL_CATCH) return true;
    wheel.directionX = dx / distance;
    wheel.directionZ = dz / distance;
    return false;
  }

  /** Tấm phẳng luôn quay về camera, chỉ xoay trong mặt phẳng màn hình để mũi kiếm chỉ đúng hướng bay. */
  private drawSword(position: THREE.Vector3, directionX: number, directionZ: number, camera: THREE.Camera, color: number): void {
    this.direction.set(directionX, 0, directionZ).applyQuaternion(this.inverseCamera);
    this.roll.setFromAxisAngle(WeaponSystem.FORWARD, Math.atan2(this.direction.y, this.direction.x));
    this.rotation.copy(camera.quaternion).multiply(this.roll);
    this.swordBatch.add(position, this.rotation, 1, color);
  }
}
