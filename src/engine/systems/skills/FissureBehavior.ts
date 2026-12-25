/**
 * @file Kiểu kỹ năng vết nứt: chạy trên mặt đất về phía quái, đá nhọn trồi lên từng cái; dạng tối thượng có đá tảng rơi ở cuối.
 * `SkillSystem` tạo, hình vẽ ở `RockArt`, sát thương đi qua `CombatSystem`. Số liệu ở skills.json.
 */
import * as THREE from 'three';
import type { FissureLevel, FissureSkill, SkillId } from '../../../data/skills';
import { ObjectPool, type Poolable } from '../../core/ObjectPool';
import type { CombatTarget, PiercingHit } from '../CombatSystem';
import { RockArt } from './RockArt';
import { fanOffset, SkillBehavior, type SkillBehaviorContext } from './SkillBehavior';

/** Số vết nứt tối đa đang chạy của mỗi kỹ năng. */
const MAX_CRACKS = 24;
/** Gai đá đầu tiên trồi lên cách nhân vật chừng này. */
const FIRST_SPIKE = 0.9;
/** Gai lệch sang hai bên đường nứt, theo phần bán kính. */
const STAGGER = 0.22;
/** Đá tảng rơi từ độ cao này, trong chừng này giây. */
const FALL_HEIGHT = 7;
const FALL_TIME = 0.34;

/** Một vết nứt đang chạy. Chính nó là đòn của gai vừa trồi, nên mang vị trí và danh sách đã trúng. */
class Crack implements Poolable, PiercingHit {
  poolIndex = -1;
  readonly position = new THREE.Vector3();
  directionX = 1;
  directionZ = 0;
  damage = 0;
  knockback = 0;
  radius = 0;
  hitsLeft = Infinity;
  /** Các vết nứt cùng một lần ra đòn dùng chung danh sách này, nên một con chỉ trúng gai một lần. */
  struck: CombatTarget[] = [];
  originX = 0;
  originZ = 0;
  /** Quãng đã nứt, và chỗ gai kế tiếp sẽ trồi lên. */
  distance = 0;
  nextSpike = 0;
  spikes = 0;
  color = 0;
  /** Bán kính đá tảng rơi ở cuối, 0 là không có. */
  collapse = 0;
  /** Số giây đá tảng đã rơi. */
  fallen = 0;
}

export class FissureBehavior extends SkillBehavior<FissureLevel, FissureSkill> {
  override readonly object;
  private readonly art: RockArt;
  private readonly cracks = new ObjectPool(MAX_CRACKS, () => new Crack());

  constructor(id: SkillId, skill: FissureSkill, context: SkillBehaviorContext) {
    super(id, skill, context);
    this.art = new RockArt(MAX_CRACKS, Math.ceil(skill.range / skill.spacing));
    this.object = this.art.object;
  }

  override reset(): void {
    super.reset();
    this.cracks.releaseAll();
    this.art.clear();
  }

  update(dt: number, level: number): void {
    this.art.begin(dt);
    const { active } = this.cracks;
    // Duyệt ngược vì release đưa phần tử cuối vào chỗ trống.
    for (let i = active.length - 1; i >= 0; i--) if (this.advance(active[i], dt)) this.cracks.release(active[i]);
    if (this.isReady(dt, level)) this.fire(level);
    this.art.end();
  }

  private fire(level: number): void {
    const { player, combat, stats } = this.context;
    const { x, z } = player.position;
    const target = combat.findNearest(x, z, this.skill.range);
    if (!target) return;
    const { damage, cooldown, count, radius, spread = this.skill.spread, collapse = 0 } = this.statsAt(level);
    const aim = Math.atan2(target.position.z - z, target.position.x - x);
    const struck: CombatTarget[] = [];
    for (let i = 0; i < count; i++) {
      const crack = this.cracks.acquire();
      if (!crack) break;
      const angle = aim + fanOffset(i) * spread;
      crack.directionX = Math.cos(angle);
      crack.directionZ = Math.sin(angle);
      crack.originX = x;
      crack.originZ = z;
      crack.damage = damage * stats.damage;
      crack.knockback = this.skill.knockback;
      crack.radius = radius;
      crack.struck = struck;
      crack.distance = crack.spikes = crack.fallen = 0;
      crack.nextSpike = FIRST_SPIKE;
      crack.color = this.colorAt(level);
      crack.collapse = collapse;
    }
    this.startCooldown(cooldown);
  }

  /** Trả về true khi vết nứt đã chạy hết và không còn gì rơi xuống. */
  private advance(crack: Crack, dt: number): boolean {
    const { range, speed, spacing } = this.skill;
    if (crack.distance < range) {
      crack.distance = Math.min(range, crack.distance + speed * dt);
      while (crack.nextSpike <= crack.distance) {
        this.erupt(crack);
        crack.nextSpike += spacing;
      }
      return crack.distance >= range && crack.collapse === 0;
    }
    crack.fallen += dt;
    const x = crack.originX + crack.directionX * range;
    const z = crack.originZ + crack.directionZ * range;
    const fall = crack.fallen / FALL_TIME;
    if (fall < 1) {
      this.art.addBoulder(x, FALL_HEIGHT * (1 - fall * fall), z, crack.collapse * 0.45, crack.fallen);
      return false;
    }
    const { collapse, damage, knockback, color } = crack;
    this.context.combat.blast({ x, z, radius: collapse, damage, knockback }, color, this.id, 'auto', crack.directionX);
    this.context.vfx.shockwave(x, z, collapse, color);
    this.context.vfx.mistRing(x, z, collapse * 0.5, 6);
    this.art.shatter(x, z, collapse, color);
    return true;
  }

  private erupt(crack: Crack): void {
    const { directionX, directionZ, radius, nextSpike, color } = crack;
    const side = (crack.spikes++ % 2 === 0 ? 1 : -1) * radius * STAGGER;
    crack.position.set(
      crack.originX + directionX * nextSpike - directionZ * side, 0, crack.originZ + directionZ * nextSpike + directionX * side,
    );
    this.context.combat.pierce(crack, color, this.id, 'auto');
    this.art.erupt(crack.position.x, crack.position.z, directionX, directionZ, radius, this.skill.spacing, color);
  }
}
