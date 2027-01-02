/**
 * @file Tương tác với môi trường (`EnvironmentSystem`): nhận mọi lực trên sân qua `impulse`, làm cỏ rạp và cho vật trên sân phản ứng.
 * Lực mạnh còn hất lá, cắt cỏ, thổi dạt đom đóm; `mark` để lại vết cháy và vết nứt. Vật nuôi do `CritterHerd` lo, nổ và dẫn điện do `HazardSystem` lo. `CombatSystem` báo đòn chém, vụ nổ và đạn xuyên; bước chân và cú lướt thì tự xét mỗi frame, trong ván lẫn trong thôn.
 * Số liệu ở src/data/environment.ts, chỗ đặt vật ở `props` trong arenas.ts, từng phản ứng ở environmentReactions.ts.
 */
import * as THREE from 'three';
import type { ArenaDefinition } from '../../data/arenas';
import { GROUND_MARKS, IMPULSES, LITTER, PROP_RESPAWN, PROPS, type CritterSound, type Foliage, type HazardDamage, type PropSound } from '../../data/environment';
import { ELEMENT_OF } from '../../data/elements';
import type { DamageSource } from '../../data/skills';
import type { CharacterController } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { Enemy } from '../entities/Enemy';
import { GroundMarks } from '../entities/GroundMarks';
import { Litter } from '../entities/Litter';
import { PropRenderer } from '../entities/PropRenderer';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import { isInArc, type ImpulseArc } from '../sandbox/InfluenceField';
import type { VFXManager } from '../sandbox/VFXManager';
import { CritterHerd } from './CritterHerd';
import { react, type Prop, type ReactionContext, type Topple } from './environmentReactions';
import type { GameSystem } from './GameSystem';
import type { HazardSystem } from './HazardSystem';

export interface EnvironmentContext {
  player: CharacterController;
  enemies: ObjectPool<Enemy>;
  arena: ArenaBuilder;
  vfx: VFXManager;
  playSound(name: PropSound | CritterSound): void;
  dropOrb(x: number, z: number, xp: number): void;
  /**
   * Trận chung: vật trên sân chỉ để ngắm. Vỡ đồ có thể rơi Linh Khí và nổ thùng dầu theo dãy ngẫu nhiên và trạng thái
   * riêng của từng máy, nên để lực tác động vào sẽ làm hai máy tính ra hai trận.
   */
  isInert?(): boolean;
  /** Tạo sau hệ thống này, nên phải hỏi lúc cần. */
  hazards(): HazardSystem;
}

/** Nhịp lắc (radian mỗi giây) và tốc độ tắt của nó. */
const WOBBLE = { speed: 19, fade: 3.2 };
/** Số giây để vật mọc lại lớn bằng cỡ thật. */
const GROW_TIME = 0.5;
/** Cây đổ: gia tốc ngã (radian/s²), góc nằm hẳn, và cú rung khi trúng nhát chém chưa đủ đổ. */
const TOPPLE = { start: 0.5, gravity: 7, rest: Math.PI / 2 - 0.05, chop: 0.05 };
/** Thùng dầu bén lửa thì rung và phồng lên chừng này. */
const FUSE = { shake: 0.09, swell: 0.12 };

export class EnvironmentSystem implements GameSystem {
  readonly group = new THREE.Group();
  private readonly renderer: PropRenderer;
  private readonly marks: GroundMarks;
  private readonly litter: Litter;
  private readonly herd: CritterHerd;
  private readonly random: () => number;
  private props: Prop[] = [];
  private definition: ArenaDefinition | null = null;
  private needsDraw = false;
  /** Chỗ người chơi đứng ở frame trước. */
  private lastX = 0;
  private lastZ = 0;
  private readonly reactions: ReactionContext;

  constructor(private readonly context: EnvironmentContext) {
    let seed = 71;
    // Dãy số riêng, để môi trường không làm lệch dãy `Math.random` của trận đánh.
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    this.random = random;
    this.renderer = new PropRenderer(random);
    this.marks = new GroundMarks(random);
    this.litter = new Litter(random);
    this.herd = new CritterHerd({ arena: context.arena, random, playSound: context.playSound });
    this.group.name = 'environment';
    this.group.add(this.marks.mesh, this.renderer.group, this.litter.mesh, this.herd.group);
    this.reactions = {
      renderer: this.renderer, random, drops: 0,
      playSound: context.playSound,
      dropOrb: context.dropOrb,
      toss: (x, z, count, foliage) => this.scatter(x, z, count, foliage),
      explode: (x, z, radius, damage) => this.explode(x, z, radius, damage),
      pour: (x, z, radius, seconds) => context.hazards().pour(x, z, radius, seconds),
      dust: (x, z) => context.vfx.mistRing(x, z, 0.2, 6, random),
    };
  }

  /**
   * Một lực tác động lên mặt sân, toả ra từ tâm. Mọi thứ của môi trường phản ứng qua cửa này.
   * @param power 0..1, xem `IMPULSES`
   * @param arc bỏ trống là cả vòng tròn
   */
  impulse(x: number, z: number, radius: number, power: number, arc?: ImpulseArc): void {
    if (this.context.isInert?.()) return;
    this.context.arena.field.push(x, z, radius, power, arc);
    if (power >= LITTER.minPower) this.stir(x, z, radius, arc);
    for (const prop of this.props) {
      if (prop.isBroken || prop.topple || prop.fuse > 0) continue;
      const { toughness = Infinity, radius: bulk, onTouch } = PROPS[prop.id];
      const dx = prop.x - x;
      const dz = prop.z - z;
      const distance = Math.hypot(dx, dz);
      if (distance > radius + bulk * prop.fullScale || (arc && !isInArc(arc, dx, dz))) continue;
      const directionX = distance > 0 ? dx / distance : 0;
      const directionZ = distance > 0 ? dz / distance : 0;
      if (power < toughness) {
        react(this.reactions, prop, onTouch, directionX, directionZ);
        continue;
      }
      this.damage(prop, directionX, directionZ);
    }
  }

  /** Một đòn đủ mạnh trúng vật: bớt độ bền, bén lửa, đổ xuống hoặc vỡ ngay, tuỳ khai báo. */
  private damage(prop: Prop, directionX: number, directionZ: number): void {
    const { fuse, topple } = PROPS[prop.id];
    if (--prop.hitsLeft > 0) {
      prop.wobble = TOPPLE.chop;
      prop.wobbleTime = 0;
      this.context.playSound('treeCreak');
    } else if (topple) {
      // Thân nằm dọc theo một trong hai trục, để khớp với hộp va chạm.
      const isAlongX = Math.abs(directionX) >= Math.abs(directionZ);
      prop.leanX = isAlongX ? Math.sign(directionX) || 1 : 0;
      prop.leanZ = isAlongX ? 0 : Math.sign(directionZ);
      prop.wobble = prop.tilt = 0;
      prop.topple = { speed: TOPPLE.start, timer: topple.seconds, clear: null };
      this.context.playSound('treeCreak');
    } else if (fuse) {
      prop.fuse = fuse;
      this.context.playSound('fuse');
    } else this.shatter(prop, directionX, directionZ);
  }

  private shatter(prop: Prop, directionX: number, directionZ: number): void {
    // Đánh dấu trước, vì phản ứng có thể gây ra một lực khác ngay lúc này.
    prop.isBroken = true;
    prop.scale = prop.tilt = prop.wobble = prop.fuse = prop.lean = 0;
    prop.topple?.clear?.();
    prop.topple = null;
    prop.hitsLeft = PROPS[prop.id].hits ?? 1;
    prop.respawn = PROP_RESPAWN.seconds;
    this.needsDraw = true;
    react(this.reactions, prop, PROPS[prop.id].onBreak, directionX, directionZ);
  }

  private explode(x: number, z: number, radius: number, damage: HazardDamage): void {
    this.context.hazards().explode(x, z, radius, damage);
    this.mark(x, z, radius, 'environment');
    this.impulse(x, z, radius, IMPULSES.blast.power);
  }

  private scatter(x: number, z: number, count: number, foliage: Foliage): void {
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2;
      this.litter.toss(x, z, Math.cos(angle), Math.sin(angle), foliage);
    }
  }

  /** Một chiêu vừa đánh xuống sàn: để lại dấu nếu có trong `GROUND_MARKS`, và truyền điện nếu là hệ Lôi. */
  mark(x: number, z: number, radius: number, source: DamageSource): void {
    const mark = GROUND_MARKS[source];
    if (mark) this.marks.add(x, z, radius, mark);
    if (ELEMENT_OF[source] === 'lightning') this.context.hazards().conduct(x, z, radius);
  }

  /** Lực mạnh: cắt cỏ cao thành cỏ vụn, hất lá khô, thổi dạt đom đóm. */
  private stir(x: number, z: number, radius: number, arc?: ImpulseArc): void {
    const { arena } = this.context;
    const { litter } = arena.current;
    arena.gust(x, z, radius);
    this.herd.startle(x, z, radius);
    for (let i = 0; i < LITTER.clippings; i++) {
      const angle = this.random() * Math.PI * 2;
      const directionX = Math.cos(angle);
      const directionZ = Math.sin(angle);
      if (arc && !isInArc(arc, directionX, directionZ)) continue;
      const distance = radius * Math.sqrt(this.random());
      const spotX = x + directionX * distance;
      const spotZ = z + directionZ * distance;
      if (arena.field.hasTallGrass(spotX, spotZ)) this.litter.toss(spotX, spotZ, directionX, directionZ, LITTER.grass);
      else if (litter && i < LITTER.leaves) this.litter.toss(spotX, spotZ, directionX, directionZ, litter);
    }
  }

  update(dt: number): void {
    const { player: { position, isDashing }, enemies, arena } = this.context;
    if (arena.current !== this.definition) this.populate();
    const { radius, power } = isDashing ? IMPULSES.dash : IMPULSES.step;
    // Đứng yên thì chỉ đè cỏ, nếu không vật ở cạnh sẽ lắc mãi.
    if (position.x === this.lastX && position.z === this.lastZ) arena.field.push(position.x, position.z, radius, power);
    else this.impulse(position.x, position.z, radius, power);
    this.lastX = position.x;
    this.lastZ = position.z;
    // Quái chỉ rẽ cỏ, không đụng vào vật.
    for (const enemy of enemies.active) {
      if (enemy.isAlive) arena.field.push(enemy.position.x, enemy.position.z, IMPULSES.enemyStep.radius + enemy.radius, IMPULSES.enemyStep.power);
    }
    for (const prop of this.props) this.animate(prop, dt);
    if (this.needsDraw) this.renderer.draw(this.props, arena.current.sun.from);
    this.needsDraw = false;
    this.renderer.update(dt);
    this.marks.update(dt);
    this.litter.update(dt);
    this.herd.update(dt, position);
  }

  reset(): void {
    this.reactions.drops = 0;
    this.context.arena.field.clear();
    this.populate();
  }

  /** Đặt lại mọi vật của sân đang dựng. */
  private populate(): void {
    this.definition = this.context.arena.current;
    this.renderer.clearDebris();
    this.marks.clear();
    this.litter.clear();
    this.herd.populate(this.definition);
    this.context.hazards().populate(this.definition);
    for (const { topple } of this.props) topple?.clear?.();
    this.props = (this.definition.props ?? []).map(([id, x, z, scale = 1], index) => ({
      id, x, z, scale, fullScale: scale, yaw: index * 2.4, tilt: 0, wobble: 0, wobbleTime: 0, respawn: 0, isBroken: false,
      hitsLeft: PROPS[id].hits ?? 1, fuse: 0, topple: null, lean: 0, leanX: 0, leanZ: 0,
    }));
    this.needsDraw = true;
  }

  private animate(prop: Prop, dt: number): void {
    if (prop.isBroken) {
      prop.respawn -= dt;
      const { x, z } = this.context.player.position;
      if (prop.respawn > 0 || Math.hypot(prop.x - x, prop.z - z) < PROP_RESPAWN.distance) return;
      prop.isBroken = false;
    }
    if (prop.topple) {
      this.fall(prop, prop.topple, dt);
      return;
    }
    if (prop.fuse > 0) {
      this.burn(prop, dt);
      return;
    }
    if (prop.scale < prop.fullScale) {
      prop.scale = Math.min(prop.fullScale, prop.scale + (prop.fullScale * dt) / GROW_TIME);
      this.needsDraw = true;
    }
    if (prop.wobble === 0) return;
    prop.wobbleTime += dt;
    prop.wobble *= Math.exp(-WOBBLE.fade * dt);
    if (prop.wobble < 0.004) prop.wobble = 0;
    prop.tilt = prop.wobble * Math.sin(prop.wobbleTime * WOBBLE.speed);
    this.needsDraw = true;
  }

  /** Dây dẫn cháy: thùng rung mạnh dần, phồng lên và phun tia lửa, rồi nổ. */
  private burn(prop: Prop, dt: number): void {
    const { fuse = 1, height } = PROPS[prop.id];
    prop.fuse -= dt;
    this.needsDraw = true;
    if (prop.fuse <= 0) {
      this.shatter(prop, 0, 0);
      return;
    }
    const heat = 1 - prop.fuse / fuse;
    prop.tilt = Math.sin(prop.fuse * 70) * FUSE.shake * heat;
    prop.scale = prop.fullScale * (1 + FUSE.swell * heat);
    this.context.vfx.trail(prop.x, height * prop.scale, prop.z, heat > 0.5 ? 0xffe08a : 0xff8a3a);
  }

  /** Cây ngã nhanh dần, chạm đất thì đè quái và thành vật cản, hết giờ thì mục nát. */
  private fall(prop: Prop, topple: Topple, dt: number): void {
    const definition = PROPS[prop.id].topple;
    if (!definition) return;
    if (topple.clear) {
      topple.timer -= dt;
      if (topple.timer <= 0) this.shatter(prop, prop.leanX, prop.leanZ);
      return;
    }
    topple.speed += TOPPLE.gravity * Math.sin(prop.lean + 0.15) * dt;
    prop.lean = Math.min(TOPPLE.rest, prop.lean + topple.speed * dt);
    this.needsDraw = true;
    if (prop.lean < TOPPLE.rest) return;
    const { x, z, leanX, leanZ, fullScale } = prop;
    const length = definition.length * fullScale;
    const width = definition.width * fullScale;
    const { arena } = this.context;
    topple.clear = arena.addObstacle(x + (leanX * length) / 2, z + (leanZ * length) / 2, leanX ? length : width, leanX ? width : length);
    this.context.hazards().crush(x, z, leanX, leanZ, length, width, definition.damage);
    for (let step = 0.3; step < 1; step += 0.3) arena.field.push(x + leanX * length * step, z + leanZ * length * step, 1.4, 1);
    this.stir(x + leanX * length * 0.8, z + leanZ * length * 0.8, 1.2);
  }
}
