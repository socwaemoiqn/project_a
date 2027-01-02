/**
 * @file Kiểu kỹ năng đánh thẳng xuống mục tiêu ngẫu nhiên; dạng tối thượng truyền sang con gần đó.
 * `SkillSystem` tạo, sát thương đi qua `CombatSystem`. Số liệu ở skills.json.
 */
import { gameRandom } from '../../core/gameRandom';
import type * as THREE from 'three';
import type { LightningLevel, LightningSkill } from '../../../data/skills';
import type { CombatTarget } from '../CombatSystem';
import { FLY_HEIGHT, SkillBehavior } from './SkillBehavior';

/** Đánh thẳng xuống các mục tiêu ngẫu nhiên trong tầm. Dạng tối thượng truyền tiếp sang con gần đó. */
export class LightningBehavior extends SkillBehavior<LightningLevel, LightningSkill> {
  private readonly near: CombatTarget[] = [];
  private readonly nextTo: CombatTarget[] = [];
  /** Các mục tiêu đã dính sét trong lượt này. */
  private readonly shocked: CombatTarget[] = [];

  update(dt: number, level: number, camera: THREE.Camera): void {
    if (!this.isReady(dt, level)) return;
    const { player, combat, stats, vfx } = this.context;
    const found = combat.findTargets(player.position.x, player.position.z, this.skill.range, this.near);
    if (found === 0) return;
    const { damage, cooldown, count, radius, chain = 0 } = this.statsAt(level);
    const color = this.colorAt(level);
    const power = damage * stats.damage;
    this.shocked.length = 0;
    for (let i = 0; i < Math.min(count, found); i++) {
      // Bốc ngẫu nhiên không lặp: đổi chỗ với phần tử thứ i.
      const pick = i + Math.floor(gameRandom() * (found - i));
      const target = this.near[pick];
      this.near[pick] = this.near[i];
      this.near[i] = target;
      const { x, z } = target.position;
      this.shocked.push(target);
      combat.blast({ x, z, radius, damage: power, knockback: this.skill.knockback }, color, this.id, 'auto');
      vfx.lightningStrike(x, z, radius, camera.quaternion, color);
      if (chain > 0) this.chainFrom(target, chain, power, color, camera);
    }
    this.startCooldown(cooldown);
  }

  /** Sét nhảy tiếp sang mục tiêu gần nhất chưa dính, tối đa `jumps` lần. */
  private chainFrom(source: CombatTarget, jumps: number, damage: number, color: number, camera: THREE.Camera): void {
    const { combat, vfx } = this.context;
    const { chainRange, knockback } = this.skill;
    let current = source;
    for (let jump = 0; jump < jumps; jump++) {
      const { x, z } = current.position;
      const next = this.closestUnshocked(x, z, chainRange);
      if (!next) return;
      const { position } = next;
      vfx.bolt(x, FLY_HEIGHT, z, position.x, FLY_HEIGHT, position.z, camera.quaternion, color);
      combat.hurt(next, { damage, knockback, directionX: position.x - x, directionZ: position.z - z }, color, this.id);
      this.shocked.push(next);
      current = next;
    }
  }

  private closestUnshocked(x: number, z: number, range: number): CombatTarget | null {
    const count = this.context.combat.findTargets(x, z, range, this.nextTo);
    let closest: CombatTarget | null = null;
    let best = Infinity;
    for (let i = 0; i < count; i++) {
      const candidate = this.nextTo[i];
      const distance = Math.hypot(candidate.position.x - x, candidate.position.z - z);
      if (distance >= best || this.shocked.includes(candidate)) continue;
      best = distance;
      closest = candidate;
    }
    return closest;
  }
}
