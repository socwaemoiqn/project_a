/**
 * @file Kiểu kỹ năng nổ quanh người chơi theo nhịp; dạng tối thượng nở thêm vài lần, mỗi lần rộng hơn.
 * `SkillSystem` tạo, sát thương đi qua `CombatSystem`. Số liệu ở skills.json.
 */
import type { PulseLevel, PulseSkill } from '../../../data/skills';
import type { CombatTarget } from '../CombatSystem';
import { SkillBehavior } from './SkillBehavior';

/** Nổ quanh người chơi theo nhịp. Dạng tối thượng nở thêm vài lần nữa, mỗi lần rộng hơn. */
export class PulseBehavior extends SkillBehavior<PulseLevel, PulseSkill> {
  /** Số lần còn phải nở thêm, thời gian chờ và bán kính của lần kế. */
  private echoesLeft = 0;
  private echoTime = 0;
  private echoRadius = 0;
  private readonly near: CombatTarget[] = [];

  override reset(): void {
    super.reset();
    this.echoesLeft = 0;
  }

  update(dt: number, level: number): void {
    const { player, combat } = this.context;
    const { echoDelay, echoGrowth } = this.skill;
    if (this.echoesLeft > 0) {
      this.echoTime -= dt;
      if (this.echoTime <= 0) {
        this.echoesLeft--;
        this.echoTime = echoDelay;
        this.echoRadius *= echoGrowth;
        this.bloom(this.echoRadius, level);
      }
    }
    if (!this.isReady(dt, level)) return;
    const { cooldown, radius, echoes = 0 } = this.statsAt(level);
    // Chờ có quái trong tầm mới nổ, để không phí nhịp.
    if (combat.findTargets(player.position.x, player.position.z, radius, this.near) === 0) return;
    this.bloom(radius, level);
    this.echoesLeft = echoes;
    this.echoTime = echoDelay;
    this.echoRadius = radius;
    this.startCooldown(cooldown);
  }

  private bloom(radius: number, level: number): void {
    const { player, combat, stats, vfx } = this.context;
    const { x, z } = player.position;
    const color = this.colorAt(level);
    const damage = this.statsAt(level).damage * stats.damage;
    combat.blast({ x, z, radius, damage, knockback: this.skill.knockback }, color, this.id, 'auto');
    vfx.lotusPulse(x, z, radius, color);
  }
}
