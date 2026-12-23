import * as THREE from 'three';
import { WEAPONS, type WeaponId } from '../../data/weapons';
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

const MAX_PROJECTILES = 48;
const MAX_BLADES = Math.max(...WEAPONS.kiem_tran.levels.map((level) => level.count));
/** Kiếm bay ngang ngực nhân vật. */
const FLY_HEIGHT = 0.95;
const TRAIL_INTERVAL = 0.035;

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

/** Ba vũ khí tự động. Chạy ở mọi trạng thái của nhân vật, nên không ảnh hưởng đến chém, đỡ và chiêu. */
export class WeaponSystem {
  readonly mesh: THREE.Object3D;
  private readonly swords = new ObjectPool(MAX_PROJECTILES, () => new Projectile());
  private readonly batch = new SpriteBatch(
    'spiritSwords', paintPixels(SWORD, SWORD_COLORS), 1, SWORD.length / SWORD[0].length, MAX_PROJECTILES + MAX_BLADES,
  );
  /** Số giây còn lại trước lần ra đòn kế tiếp. */
  private readonly timers = { ngu_kiem: 0, thanh_lien: 0 };
  private orbitAngle = 0;
  private clock = 0;
  /** Thời điểm mỗi mục tiêu được phép trúng Kiếm Trận lần nữa. Số khoá không vượt quá số quái trong pool. */
  private readonly orbitReadyAt = new Map<CombatTarget, number>();
  private readonly near: CombatTarget[] = [];
  private readonly position = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly inverseCamera = new THREE.Quaternion();
  private readonly roll = new THREE.Quaternion();
  private static readonly FORWARD = new THREE.Vector3(0, 0, 1);

  constructor(private readonly context: WeaponContext) {
    this.mesh = this.batch.mesh;
  }

  /** Cất hết kiếm đang bay và ra đòn lại từ đầu. */
  reset(): void {
    const { active } = this.swords;
    for (let i = active.length - 1; i >= 0; i--) this.swords.release(active[i]);
    this.timers.ngu_kiem = this.timers.thanh_lien = 0;
    this.orbitReadyAt.clear();
  }

  update(dt: number, camera: THREE.Camera): void {
    this.clock += dt;
    this.inverseCamera.copy(camera.quaternion).invert();
    this.batch.begin();
    this.updateFlyingSwords(dt, camera);
    this.updateSwordArray(dt, camera);
    this.updateLotus(dt);
    this.batch.end();
  }

  private updateFlyingSwords(dt: number, camera: THREE.Camera): void {
    const { player, combat, upgrades, vfx, onFire } = this.context;
    const weapon = WEAPONS.ngu_kiem;
    const { active } = this.swords;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) {
      const sword = active[i];
      sword.advance(dt);
      this.strikeAlongPath(sword);
      if (sword.hitsLeft <= 0 || sword.distanceLeft <= 0) {
        this.swords.release(sword);
        continue;
      }
      sword.trailTime -= dt;
      if (sword.trailTime <= 0) {
        sword.trailTime = TRAIL_INTERVAL;
        vfx.trail(sword.position.x, FLY_HEIGHT, sword.position.z, weapon.color);
      }
      this.drawSword(sword.position, sword.directionX, sword.directionZ, camera, weapon.color);
    }

    const level = upgrades.weaponLevels.ngu_kiem;
    if (level === 0) return;
    this.timers.ngu_kiem = Math.max(0, this.timers.ngu_kiem - dt);
    if (this.timers.ngu_kiem > 0) return;
    const { x, z } = player.position;
    // Không có mục tiêu trong tầm thì giữ kiếm sẵn sàng.
    const target = combat.findNearest(x, z, weapon.range);
    if (!target) return;
    const { damage, cooldown, count, pierce } = weapon.levels[level - 1];
    const aim = Math.atan2(target.position.z - z, target.position.x - x);
    for (let i = 0; i < count; i++) {
      const angle = aim + (i - (count - 1) / 2) * weapon.spread;
      this.swords.acquire()?.launch(
        x, FLY_HEIGHT, z, angle, weapon.speed, weapon.range, damage * upgrades.stats.damage, pierce + 1,
      );
    }
    this.timers.ngu_kiem = cooldown * upgrades.stats.cooldown;
    onFire('ngu_kiem');
  }

  private strikeAlongPath(sword: Projectile): void {
    const { combat } = this.context;
    const { color, hitRadius, knockback } = WEAPONS.ngu_kiem;
    const count = combat.findTargets(sword.position.x, sword.position.z, hitRadius, this.near);
    for (let i = 0; i < count && sword.hitsLeft > 0; i++) {
      const target = this.near[i];
      if (sword.struck.includes(target)) continue;
      const hit = { damage: sword.damage, knockback, directionX: sword.directionX, directionZ: sword.directionZ };
      if (!combat.hurt(target, hit, color)) continue;
      sword.struck.push(target);
      sword.hitsLeft--;
    }
  }

  private updateSwordArray(dt: number, camera: THREE.Camera): void {
    const { player, combat, upgrades } = this.context;
    const weapon = WEAPONS.kiem_tran;
    const level = upgrades.weaponLevels.kiem_tran;
    if (level === 0) return;
    const { damage, count, radius } = weapon.levels[level - 1];
    this.orbitAngle = (this.orbitAngle + weapon.spin * dt) % (Math.PI * 2);
    for (let i = 0; i < count; i++) {
      const angle = this.orbitAngle + (i / count) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      this.position.set(player.position.x + cos * radius, FLY_HEIGHT, player.position.z + sin * radius);
      // Mũi kiếm hướng theo chiều quay.
      this.drawSword(this.position, -sin, cos, camera, weapon.color);

      const found = combat.findTargets(this.position.x, this.position.z, weapon.hitRadius, this.near);
      for (let n = 0; n < found; n++) {
        const target = this.near[n];
        if ((this.orbitReadyAt.get(target) ?? 0) > this.clock) continue;
        const hit = {
          damage: damage * upgrades.stats.damage, knockback: weapon.knockback, directionX: cos, directionZ: sin,
        };
        // Hồi chiêu ngắn hơn thì mỗi con cũng trúng dày hơn.
        if (combat.hurt(target, hit, weapon.color)) {
          this.orbitReadyAt.set(target, this.clock + weapon.hitInterval * upgrades.stats.cooldown);
        }
      }
    }
  }

  private updateLotus(dt: number): void {
    const { player, combat, upgrades, vfx, onFire } = this.context;
    const level = upgrades.weaponLevels.thanh_lien;
    if (level === 0) return;
    this.timers.thanh_lien = Math.max(0, this.timers.thanh_lien - dt);
    if (this.timers.thanh_lien > 0) return;
    const weapon = WEAPONS.thanh_lien;
    const { damage, cooldown, radius } = weapon.levels[level - 1];
    const { x, z } = player.position;
    const count = combat.findTargets(x, z, radius, this.near);
    // Chờ có quái trong tầm mới nổ, để không phí nhịp.
    if (count === 0) return;
    for (let i = 0; i < count; i++) {
      const target = this.near[i];
      combat.hurt(target, {
        damage: damage * upgrades.stats.damage,
        knockback: weapon.knockback,
        directionX: target.position.x - x,
        directionZ: target.position.z - z,
      }, weapon.color);
    }
    vfx.lotusPulse(x, z, radius, weapon.color);
    this.timers.thanh_lien = cooldown * upgrades.stats.cooldown;
    onFire('thanh_lien');
  }

  /** Tấm phẳng luôn quay về camera, chỉ xoay trong mặt phẳng màn hình để mũi kiếm chỉ đúng hướng bay. */
  private drawSword(position: THREE.Vector3, directionX: number, directionZ: number, camera: THREE.Camera, color: number): void {
    this.direction.set(directionX, 0, directionZ).applyQuaternion(this.inverseCamera);
    this.roll.setFromAxisAngle(WeaponSystem.FORWARD, Math.atan2(this.direction.y, this.direction.x));
    this.rotation.copy(camera.quaternion).multiply(this.roll);
    this.batch.add(position, this.rotation, 1, color);
  }
}
