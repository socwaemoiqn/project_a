/**
 * @file Phần đánh của mốc 4 món mỗi bộ trang bị: Liệt Hỏa làm quái đang cháy nổ lan khi chết, Huyền Thủy đóng băng quái quanh người khi đỡ hoàn hảo,
 * Phượng Diệm thả cầu lửa xuống chỗ đông quái sau mỗi loạt hạ gục, Thương Hải cấp khiên định kỳ và đóng băng quanh người khi khiên vỡ.
 * Phần chỉ số của mốc 2 món nằm ở `Gear.ts`, hào quang ở `GearAura`. `RunFlow` báo số món đang mặc qua `setTiers`; số liệu ở `SET_BONUS` (src/data/gear.ts).
 */
import type * as THREE from 'three';
import { NO_SETS, SET_BONUS, type SetTiers } from '../../data/gear';
import type { RunEvents } from '../core/RunEvents';
import type { Enemy } from '../entities/Enemy';
import type { ObjectPool } from '../core/ObjectPool';
import type { CharacterController } from '../character/CharacterController';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import type { GameSystem } from './GameSystem';

/** Số vụ nổ tối đa chờ trong một frame; dư thì bỏ. */
const MAX_BURSTS = 24;
const FIRE_COLOR = 0xff8a2a;
const WATER_COLOR = 0x6cc8ff;
const METEOR_COLOR = 0xff6a9c;
const WARD_COLOR = 0x2fe0c0;
/** Độ cao cầu lửa bắt đầu rơi. */
const METEOR_HEIGHT = 8;
/** Chỉ xét quái trong tầm này quanh người, và tối đa chừng này con làm tâm rơi, để tìm chỗ đông không tốn. */
const METEOR_REACH = 13;
const METEOR_CANDIDATES = 60;

export interface SetBonusContext {
  events: RunEvents;
  combat: CombatSystem;
  enemies: ObjectPool<Enemy>;
  player: CharacterController;
  vfx: VFXManager;
}

export class SetBonusSystem implements GameSystem {
  private tiers: SetTiers = NO_SETS;
  private kills = 0;
  private readonly meteors: { x: number; z: number; left: number; orb: THREE.Object3D }[];
  private wardClock = 0;
  private hadWard = false;
  /** Vụ nổ chờ tung ở frame sau, để không đánh lồng trong lúc một con đang chết. */
  private readonly bursts = Array.from({ length: MAX_BURSTS }, () => ({ x: 0, z: 0, damage: 0 }));
  private waiting = 0;
  private isFreezing = false;

  constructor(private readonly context: SetBonusContext) {
    this.meteors = Array.from({ length: SET_BONUS.phoenix.meteor.count }, () => {
      const orb = context.vfx.createOrb(METEOR_COLOR);
      orb.scale.setScalar(2.4);
      return { x: 0, z: 0, left: 0, orb };
    });
    context.events.on('enemy:killed', () => {
      if (this.tiers.phoenix >= 4) this.kills++;
    });
    context.events.on('enemy:killed', (enemy) => {
      if (this.tiers.fire < 4 || !enemy.afflictions.burn.isActive || this.waiting >= MAX_BURSTS) return;
      const burst = this.bursts[this.waiting++];
      burst.x = enemy.position.x;
      burst.z = enemy.position.z;
      burst.damage = enemy.maxHp * SET_BONUS.fire.burst.share;
    });
    context.events.on('player:perfectBlock', () => {
      if (this.tiers.water >= 4) this.isFreezing = true;
    });
  }

  setTiers(tiers: SetTiers): void {
    this.tiers = tiers;
  }

  update(dt: number): void {
    if (this.isFreezing) {
      this.isFreezing = false;
      this.freezeAround(SET_BONUS.water.freeze.radius, SET_BONUS.water.freeze.seconds, WATER_COLOR);
    }
    this.updateMeteors(dt);
    this.updateWard(dt);
    const count = this.waiting;
    if (count === 0) return;
    const { combat, vfx } = this.context;
    const { radius } = SET_BONUS.fire.burst;
    for (let i = 0; i < count; i++) {
      const { x, z, damage } = this.bursts[i];
      vfx.shockwave(x, z, radius, FIRE_COLOR);
      // Con chết vì vụ nổ này được xếp tiếp vào sau, nổ ở frame sau.
      combat.blast({ x, z, radius, damage, knockback: 1.5, element: 'fire', noAffliction: true, isFixed: true }, FIRE_COLOR, 'gearBurst', 'auto');
    }
    // Dồn các vụ mới xếp lên đầu bằng cách đổi chỗ, để không cấp phát mảng theo frame.
    for (let i = count; i < this.waiting; i++) {
      const used = this.bursts[i - count];
      this.bursts[i - count] = this.bursts[i];
      this.bursts[i] = used;
    }
    this.waiting -= count;
  }

  private updateMeteors(dt: number): void {
    const { kills, radius, damage, fall } = SET_BONUS.phoenix.meteor;
    const { combat, vfx } = this.context;
    let isFalling = false;
    for (const meteor of this.meteors) {
      if (meteor.left <= 0) continue;
      meteor.left -= dt;
      if (meteor.left > 0) {
        isFalling = true;
        const height = 0.4 + (meteor.left / fall) * METEOR_HEIGHT;
        meteor.orb.position.set(meteor.x, height, meteor.z);
        vfx.trail(meteor.x, height + 0.3, meteor.z, METEOR_COLOR);
        continue;
      }
      meteor.orb.visible = false;
      vfx.dragonBlast(meteor.x, meteor.z, radius, METEOR_COLOR);
      combat.blast({ x: meteor.x, z: meteor.z, radius, damage, knockback: 2, element: 'fire' }, METEOR_COLOR, 'gearBurst', 'auto');
    }
    if (!isFalling && this.kills >= kills && this.aimMeteors()) this.kills = 0;
  }

  /** Chọn lần lượt các chỗ đông quái nhất, chỗ sau không trùng vùng chỗ trước. Trả về false khi quanh người không còn quái. */
  private aimMeteors(): boolean {
    const { enemies, player } = this.context;
    const { radius, fall } = SET_BONUS.phoenix.meteor;
    const near = (a: { x: number; z: number }, x: number, z: number, reach: number): boolean => Math.hypot(a.x - x, a.z - z) <= reach;
    const foes = enemies.active.filter((enemy) => enemy.isAlive && near(enemy.position, player.position.x, player.position.z, METEOR_REACH));
    let aimed = 0;
    for (const meteor of this.meteors) {
      let best = 0;
      for (const center of foes.slice(0, METEOR_CANDIDATES)) {
        const { x, z } = center.position;
        if (this.meteors.slice(0, aimed).some((other) => near(other, x, z, radius))) continue;
        const count = foes.reduce((sum, foe) => sum + (near(foe.position, x, z, radius) ? 1 : 0), 0);
        if (count > best) {
          best = count;
          meteor.x = x;
          meteor.z = z;
        }
      }
      if (best === 0) break;
      meteor.left = fall + aimed * 0.12;
      meteor.orb.position.set(meteor.x, METEOR_HEIGHT, meteor.z);
      meteor.orb.visible = true;
      aimed++;
    }
    return aimed > 0;
  }

  private updateWard(dt: number): void {
    const { interval, share, radius, damage, knockback, seconds } = SET_BONUS.ocean.ward;
    const { player, combat } = this.context;
    if (this.tiers.ocean < 4) {
      if (this.hadWard) this.clearWard();
      return;
    }
    if (this.hadWard && player.ward <= 0) {
      const { x, z } = player.position;
      combat.blast({ x, z, radius, damage, knockback, element: 'water', noAffliction: true }, WARD_COLOR, 'gearBurst', 'auto');
      this.freezeAround(radius, seconds, WARD_COLOR);
      this.clearWard();
    }
    this.wardClock -= dt;
    if (this.wardClock > 0) return;
    this.wardClock = interval;
    player.ward = player.maxHp * share;
    this.hadWard = true;
    player.rig.setWard(true);
  }

  private clearWard(): void {
    this.hadWard = false;
    this.context.player.ward = 0;
    this.context.player.rig.setWard(false);
  }

  private freezeAround(radius: number, seconds: number, color: number): void {
    const { enemies, player, vfx } = this.context;
    const { x, z } = player.position;
    vfx.shockwave(x, z, radius, color);
    for (const enemy of enemies.active) {
      if (enemy.isAlive && Math.hypot(enemy.position.x - x, enemy.position.z - z) <= radius + enemy.radius) enemy.freeze(seconds, true);
    }
  }

  reset(): void {
    this.waiting = 0;
    this.isFreezing = false;
    this.kills = 0;
    this.wardClock = 0;
    for (const meteor of this.meteors) {
      meteor.left = 0;
      meteor.orb.visible = false;
    }
    this.clearWard();
  }
}
