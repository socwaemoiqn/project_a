/**
 * @file Kiểu kỹ năng tia thẳng: xuyên mọi con trên làn ngay lúc bắn; dạng tối thượng là một dòng sông quét ngang.
 * `SkillSystem` tạo, hình vẽ ở `BeamArt`, sát thương đi qua `CombatSystem.hurt`. Số liệu ở skills.json.
 */
import type { BeamLevel, BeamSkill, SkillId } from '../../../data/skills';
import type { IncomingHit } from '../../character/CharacterController';
import type { CombatTarget } from '../CombatSystem';
import { BeamArt } from './BeamArt';
import { fanOffset, SkillBehavior, type SkillBehaviorContext } from './SkillBehavior';

/** Tia bắt đầu cách tâm nhân vật chừng này, ngay đầu ngón tay. */
const MUZZLE = 0.45;

/** Bắn về phía mục tiêu gần nhất. Có `sweep` thì tia quét ngang và đi theo nhân vật cho tới khi quét xong. */
export class BeamBehavior extends SkillBehavior<BeamLevel, BeamSkill> {
  override readonly object;
  private readonly art: BeamArt;
  private readonly near: CombatTarget[] = [];
  /** Các con đã trúng ở lần ra đòn này. Mỗi lần ra đòn, một con chỉ trúng một lần dù đứng trong nhiều tia. */
  private readonly struck: CombatTarget[] = [];
  /** Dùng lại cho mọi lần gây sát thương. */
  private readonly hit: IncomingHit = { damage: 0, knockback: 0, directionX: 0, directionZ: 0 };
  /** Chỉ số của lượt quét đang chạy, null là không quét. */
  private sweeping: BeamLevel | null = null;
  /** Phần đã quét, 0..1, và góc lúc bắt đầu. */
  private swept = 0;
  private sweepFrom = 0;

  constructor(id: SkillId, skill: BeamSkill, context: SkillBehaviorContext) {
    super(id, skill, context);
    const { levels, ultimate } = skill;
    this.art = new BeamArt(Math.max(...[...levels, ultimate.stats].map(({ count }) => count)));
    this.object = this.art.object;
  }

  override reset(): void {
    super.reset();
    this.sweeping = null;
    this.struck.length = 0;
    this.art.clear();
  }

  update(dt: number, level: number): void {
    this.art.update(dt);
    if (this.sweeping) this.sweepOn(dt, this.sweeping, level);
    if (!this.isReady(dt, level) || this.sweeping) return;
    const { player, combat } = this.context;
    const { x, z } = player.position;
    const target = combat.findNearest(x, z, this.skill.range);
    if (!target) return;
    const stats = this.statsAt(level);
    const aim = Math.atan2(target.position.z - z, target.position.x - x);
    this.struck.length = 0;
    if (stats.sweep) {
      this.sweeping = stats;
      this.swept = 0;
      this.sweepFrom = aim - stats.sweep / 2;
      this.sweepOn(0, stats, level);
    } else {
      for (let i = 0; i < stats.count; i++) {
        const angle = aim + fanOffset(i) * this.skill.spread;
        this.art.shoot(i, x, z, angle, MUZZLE, this.skill.range, stats.width, this.colorAt(level));
        this.strike(angle, stats, level);
      }
    }
    this.startCooldown(stats.cooldown);
  }

  private sweepOn(dt: number, stats: BeamLevel, level: number): void {
    const { x, z } = this.context.player.position;
    this.swept = Math.min(1, this.swept + dt / this.skill.sweepTime);
    const angle = this.sweepFrom + (stats.sweep ?? 0) * this.swept;
    this.art.flow(x, z, angle, this.skill.range, stats.width, this.colorAt(level), this.swept);
    this.strike(angle, stats, level);
    if (this.swept >= 1) this.sweeping = null;
  }

  /** Đánh mọi con chạm vào làn thẳng theo hướng `angle` mà lần ra đòn này chưa trúng. */
  private strike(angle: number, { damage, width }: BeamLevel, level: number): void {
    const { player, combat, stats } = this.context;
    const { range, knockback } = this.skill;
    const { x, z } = player.position;
    const { hit } = this;
    hit.directionX = Math.cos(angle);
    hit.directionZ = Math.sin(angle);
    hit.damage = damage * stats.damage;
    hit.knockback = knockback;
    const half = width / 2;
    // Hình tròn nhỏ nhất bao trọn làn, rồi lọc lại theo làn.
    const found = combat.findTargets(x + hit.directionX * range / 2, z + hit.directionZ * range / 2, Math.hypot(range / 2, half), this.near);
    for (let i = 0; i < found; i++) {
      const target = this.near[i];
      const dx = target.position.x - x;
      const dz = target.position.z - z;
      const along = dx * hit.directionX + dz * hit.directionZ;
      const across = Math.abs(dz * hit.directionX - dx * hit.directionZ);
      if (along < -target.radius || along > range + target.radius || across > half + target.radius) continue;
      if (this.struck.includes(target)) continue;
      if (combat.hurt(target, hit, this.colorAt(level), this.id)) this.struck.push(target);
    }
  }
}
