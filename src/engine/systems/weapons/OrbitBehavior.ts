import * as THREE from 'three';
import type { OrbitLevel, OrbitWeapon } from '../../../data/weapons';
import type { CombatTarget } from '../CombatSystem';
import { FLY_HEIGHT, WeaponBehavior } from './WeaponBehavior';

/** Mỗi vòng phía trong nhỏ bằng chừng này vòng ngoài nó. */
const INNER_RING = 0.58;

/** Số tấm nhiều nhất mà một vũ khí kiểu này vẽ cùng lúc. */
export const orbitCapacity = ({ levels, evolution }: OrbitWeapon): number =>
  Math.max(...[...levels, evolution.stats].map(({ count, rings = 1 }) => count * rings));

/** Bay vòng quanh người chơi và đánh liên tục, nên không có hồi chiêu. */
export class OrbitBehavior extends WeaponBehavior<OrbitLevel, OrbitWeapon> {
  private angle = 0;
  private clock = 0;
  /** Thời điểm mỗi mục tiêu được phép trúng lần nữa. Số khoá không vượt quá số quái trong pool. */
  private readonly readyAt = new Map<CombatTarget, number>();
  private readonly near: CombatTarget[] = [];
  private readonly position = new THREE.Vector3();

  override reset(): void {
    super.reset();
    this.angle = 0;
    this.readyAt.clear();
  }

  update(dt: number, level: number): void {
    this.clock += dt;
    if (level === 0) return;
    const { damage, count, radius, rings = 1 } = this.statsAt(level);
    const color = this.colorAt(level);
    this.angle = (this.angle + this.weapon.spin * dt) % (Math.PI * 2);
    for (let ring = 0; ring < rings; ring++) {
      const spin = ring % 2 === 0 ? 1 : -1;
      const reach = radius * INNER_RING ** ring;
      for (let i = 0; i < count; i++) {
        this.swing((this.angle + (i / count) * Math.PI * 2) * spin, spin, reach, damage, color);
      }
    }
  }

  private swing(angle: number, spin: number, reach: number, damage: number, color: number): void {
    const { player, combat, stats, sprites } = this.context;
    const { hitRadius, knockback, hitInterval, sprite } = this.weapon;
    const directionX = Math.cos(angle);
    const directionZ = Math.sin(angle);
    this.position.set(player.position.x + directionX * reach, FLY_HEIGHT, player.position.z + directionZ * reach);
    // Mũi hướng theo chiều quay.
    sprites.add(sprite, this.position, -directionZ * spin, directionX * spin, 1, color);

    const found = combat.findTargets(this.position.x, this.position.z, hitRadius, this.near);
    for (let i = 0; i < found; i++) {
      const target = this.near[i];
      if ((this.readyAt.get(target) ?? 0) > this.clock) continue;
      // Hồi chiêu ngắn hơn thì mỗi con cũng trúng dày hơn.
      if (combat.hurt(target, { damage: damage * stats.damage, knockback, directionX, directionZ }, color, this.id)) {
        this.readyAt.set(target, this.clock + hitInterval * stats.cooldown);
      }
    }
  }
}
