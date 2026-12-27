/**
 * @file Giữ các kỹ năng thường đang có và chạy từng cái theo trường `type` trong skills.json.
 * Mỗi kiểu là một lớp trong systems/skills/. Cấp kỹ năng do `UpgradeSystem` quyết định; kiểu mới thì đăng ký ở đây.
 */
import * as THREE from 'three';
import { SKILL_IDS, SKILLS, type SkillId, type SkillSprite } from '../../data/skills';
import type { FrameContext, GameSystem } from './GameSystem';
import { BeamBehavior } from './skills/BeamBehavior';
import { FissureBehavior } from './skills/FissureBehavior';
import { BoomerangBehavior, MAX_FLYING, ProjectileBehavior } from './skills/FlyingBehaviors';
import { LightningBehavior } from './skills/LightningBehavior';
import { BIND_SPRITES, HomingBehavior } from './skills/HomingBehavior';
import { MeteorBehavior } from './skills/MeteorBehavior';
import { SealBehavior } from './skills/SealBehavior';
import { OrbitBehavior, orbitCapacity } from './skills/OrbitBehavior';
import { PulseBehavior } from './skills/PulseBehavior';
import type { SkillBehavior, SkillBehaviorContext } from './skills/SkillBehavior';
import { SkillSprites } from './skills/SkillSprites';

export interface SkillContext extends Omit<SkillBehaviorContext, 'sprites'> {
  /** Cấp hiện tại của từng kỹ năng, 0 là chưa có. */
  levels: Readonly<Record<SkillId, number>>;
}

interface Entry {
  readonly id: SkillId;
  readonly behavior: SkillBehavior;
}

/** Các kỹ năng thường. Chạy ở mọi trạng thái của nhân vật, nên không ảnh hưởng đến chém, đỡ và chiêu. */
export class SkillSystem implements GameSystem {
  readonly object = new THREE.Group();
  private readonly sprites = new SkillSprites(countSprites());
  private readonly entries: readonly Entry[];
  private readonly behaviors: Readonly<Record<SkillId, SkillBehavior>>;

  constructor(private readonly context: SkillContext) {
    this.object.add(this.sprites.object);
    this.entries = SKILL_IDS.map((id) => ({ id, behavior: createBehavior(id, { ...context, sprites: this.sprites }) }));
    for (const { behavior } of this.entries) if (behavior.object) this.object.add(behavior.object);
    this.behaviors = Object.fromEntries(this.entries.map(({ id, behavior }) => [id, behavior])) as Record<SkillId, SkillBehavior>;
  }

  /** Cất hết những gì đang bay và ra đòn lại từ đầu. */
  reset(): void {
    for (const { behavior } of this.entries) behavior.reset();
  }

  /** Cất những gì của riêng một kỹ năng, trước khi đổi cấp của nó giữa trận. */
  restart(id: SkillId): void {
    this.behaviors[id].reset();
  }

  /** Phần hồi chiêu còn lại, 0..1. */
  cooldownRatio(id: SkillId): number {
    return this.behaviors[id].cooldownRatio;
  }

  update(dt: number, { camera, canFight }: FrameContext): void {
    if (!canFight) return;
    this.sprites.begin(dt, camera);
    for (const { id, behavior } of this.entries) behavior.update(dt, this.context.levels[id], camera);
    this.sprites.end();
  }
}

/** Kiểu kỹ năng mới cần một nhánh ở đây, thiếu thì TypeScript báo lỗi. */
function createBehavior(id: SkillId, context: SkillBehaviorContext): SkillBehavior {
  const skill = SKILLS[id];
  switch (skill.type) {
    case 'projectile':
      return new ProjectileBehavior(id, skill, context);
    case 'orbit':
      return new OrbitBehavior(id, skill, context);
    case 'pulse':
      return new PulseBehavior(id, skill, context);
    case 'lightning':
      return new LightningBehavior(id, skill, context);
    case 'boomerang':
      return new BoomerangBehavior(id, skill, context);
    case 'beam':
      return new BeamBehavior(id, skill, context);
    case 'fissure':
      return new FissureBehavior(id, skill, context);
    case 'meteor':
      return new MeteorBehavior(id, skill, context);
    case 'seal':
      return new SealBehavior(id, skill, context);
    case 'homing':
      return new HomingBehavior(id, skill, context);
  }
}

/** Mỗi loại hình cần đủ chỗ cho mọi kỹ năng dùng nó. */
function countSprites(): Record<SkillSprite, number> {
  const total: Record<SkillSprite, number> = { sword: 0, wheel: 0, soul: 0 };
  for (const id of SKILL_IDS) {
    const skill = SKILLS[id];
    if (skill.type === 'orbit') total[skill.sprite] += orbitCapacity(skill);
    else if (skill.type === 'projectile' || skill.type === 'boomerang') total[skill.sprite] += MAX_FLYING[skill.type];
    else if (skill.type === 'homing') total[skill.sprite] += MAX_FLYING.homing + BIND_SPRITES;
  }
  return total;
}
