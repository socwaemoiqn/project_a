/**
 * @file Sát thương hai chiều giữa người chơi và bầy quái: tìm mục tiêu, gây sát thương, đẩy lùi, đỡ đòn, đổi giai đoạn.
 * Khắc chế và miễn nhiễm giữa các hệ chỉ tính ở `hurt` (elements.ts), đòn mang hệ thì để lại hiệu ứng bất lợi (afflictions.ts) và có thể gây phản ứng (`ElementReactions`). Mọi kỹ năng, chiêu và đạn đều đi qua `hurt`, `blast`, `pierce` hoặc `hitPlayer`. Ghi công vào `DamageLedger`, phát sự kiện qua `RunEvents`. Con có `contactDamage` bằng 0 thì chạm vào không mất máu. Tinh anh cuối kháng chí mạng và né gốc theo `FINALE_BOOST` (champions.ts).
 */
import type { Party } from '../core/Party';
import { gameRandom } from '../core/gameRandom';
import type { StatId } from '../../data/stats';
import type * as THREE from 'three';
import { AFFLICTIONS, ELEMENT_WORD_GAP, MAX_DAMAGE_TAKEN, WITHOUT_AFFLICTION, type ElementWord } from '../../data/afflictions';
import { ANIMATION_TIMING } from '../../data/characterConfig';
import { FINALE_BOOST } from '../../data/champions';
import { SKINS } from '../../data/skins';
import { WEAK_DAMAGE, type StageDefinition } from '../../data/stages';
import { COUNTER_DAMAGE, counterOf, ELEMENT_OF, isImmuneTo, type Counter, type DamageElement } from '../../data/elements';
import { IMPULSES } from '../../data/environment';
import { HORDE_COMBAT, MAX_ENEMY_RADIUS } from '../../data/enemies';
import { SLOTTED_SPECIAL_IDS, SPECIAL_LEVEL_DAMAGE, type DamageSource } from '../../data/skills';
import type { CharacterController, HitResult, IncomingHit } from '../character/CharacterController';
import type { ObjectPool } from '../core/ObjectPool';
import type { RunEvents } from '../core/RunEvents';
import type { SpatialHashGrid } from '../core/SpatialHashGrid';
import { Enemy } from '../entities/Enemy';
import type { Contact, SerpentFlight } from '../entities/SerpentFlight';
import type { DamageNumbers } from '../sandbox/DamageNumbers';
import type { VFXManager } from '../sandbox/VFXManager';
import { DamageLedger } from './DamageLedger';
import { ElementReactions } from './ElementReactions';
import type { EnvironmentSystem } from './EnvironmentSystem';
import type { GameSystem } from './GameSystem';
import type { HordeCondition } from './HordeCondition';

/**
 * Bất cứ thứ gì người chơi có thể gây sát thương. Quái trong bầy được tìm qua lưới; mục tiêu lẻ như hình nộm thì
 * đăng ký bằng `SandboxEngine.addTarget`.
 */
export interface CombatTarget {
  readonly position: THREE.Vector3;
  readonly radius: number;
  /** False thì kỹ năng thường bỏ qua mục tiêu này. Bỏ trống là luôn nhắm được. */
  readonly isTargetable?: boolean;
  /** Trả về false nếu đòn không có tác dụng (ví dụ mục tiêu đã gục), để không hiện hiệu ứng. */
  receiveHit(hit: IncomingHit): boolean;
  /** Được gọi mỗi frame với thời gian game (đã nhân time scale). */
  update?(dt: number): void;
}

/**
 * Mức hiệu ứng của một lần trúng đòn. `full` có chớp trúng đòn, `light` chỉ có tia lửa, `auto` như `light` nhưng số sát
 * thương nhỏ và mờ, dành cho kỹ năng thường.
 */
export type HitStyle = 'full' | 'light' | 'auto';

/** Hiệu ứng của cả một đòn trúng nhiều mục tiêu. `special`: vài con đầu chớp đầy đủ, còn lại chỉ có tia lửa. */
export type ImpactStyle = 'special' | 'auto';

/** Thứ bay xuyên qua nhiều mục tiêu, mỗi mục tiêu trúng một lần. */
export interface PiercingHit extends IncomingHit {
  readonly position: THREE.Vector3;
  readonly radius: number;
  /** Những mục tiêu đã trúng. {@link CombatSystem.pierce} ghi thêm vào đây. */
  readonly struck: CombatTarget[];
  hitsLeft: number;
}

/** Một vụ nổ tròn trên mặt sàn. */
export interface Blast {
  x: number;
  z: number;
  radius: number;
  damage: number;
  knockback: number;
  /** Xem `IncomingHit.noAffliction`. */
  noAffliction?: boolean;
  /** Xem `IncomingHit.element`. */
  element?: DamageElement;
  /** Xem `IncomingHit.isFixed`. */
  isFixed?: boolean;
}

/** Một đòn quét quanh người chơi. */
export interface Strike {
  reach: number;
  /** Hình quạt trúng đòn: nửa góc tính bằng radian, quanh một hướng trên mặt sàn. Bỏ trống là cả vòng tròn. */
  arc?: { readonly halfAngle: number; readonly aimX: number; readonly aimZ: number };
  damage: number;
  knockback: number;
  color: number;
  /** Null với cú đẩy không gây sát thương. */
  source: DamageSource | null;
  /** Làm choáng quái trúng đòn trong chừng này giây. */
  stun?: number;
  /** Tâm đòn quét khi không phải chỗ người chơi đứng (đòn của phân thân). */
  origin?: { readonly x: number; readonly z: number };
  /** Bỏ qua toán truy sát (cú nổ Cực Cảnh). */
  sparesHunters?: boolean;
  /** Để lại thêm hiệu ứng (và phản ứng) của các hệ này lên mỗi con trúng đòn, theo thứ tự ghi. */
  elements?: readonly DamageElement[];
}

const isSlottedSpecial = (source: DamageSource | null): boolean => (SLOTTED_SPECIAL_IDS as readonly (DamageSource | null)[]).includes(source);

export interface CombatContext {
  /** Cấp nhân vật trong ván, 1 là chưa lên cấp nào. */
  level(): number;
  /** Chỉ số của người chơi: chí mạng và khuếch đại cuối tính ở đây. */
  stats: Readonly<Record<StatId, number>>;
  player: CharacterController;
  party: Party;
  enemies: ObjectPool<Enemy>;
  /** Lưới chứa chỉ số trong `enemies.active`, do `SpawnSystem` dựng lại mỗi frame. */
  grid: SpatialHashGrid;
  vfx: VFXManager;
  numbers: DamageNumbers;
  events: RunEvents;
  /** Kháng, điểm yếu và né tránh quái của ải đang đánh (`STAGES`). */
  stage(): Pick<StageDefinition, 'resist' | 'weak' | 'dodge'>;
  /** Cả bầy đang nhận thêm bao nhiêu sát thương. */
  horde: HordeCondition;
  /** Một đòn vừa chạm vào con quái miễn nhiễm với hệ của nó. */
  onImmune(enemy: Enemy, element: DamageElement): void;
  /** Một con vừa bị đóng băng, hoặc hai hệ vừa gặp nhau trên nó, để hiện chữ báo. Đã giới hạn nhịp bằng `ELEMENT_WORD_GAP`. */
  onElementWord(enemy: Enemy, word: ElementWord): void;
  /** Mọi đòn quét, nổ và đạn xuyên cũng báo lực cho cỏ và vật trên sân. */
  environment: EnvironmentSystem;
}

/** Số mục tiêu mỗi đòn được vẽ chớp trúng đòn đầy đủ. Các mục tiêu còn lại chỉ có vài tia lửa. */
const FULL_IMPACTS = 4;
/** Số tia sáng khi một con quái tan biến. */
const DEATH_SPARKS = 5;
const HEAVY_DAMAGE = 30;
/** Vụn băng bắn ra lúc một con bị đóng băng. */
const ICE = { color: 0xa9e6ff, sparks: 5 } as const;
/** Màu số sát thương khi đòn khắc mục tiêu, hoặc bị mục tiêu khắc. */
const COUNTER_COLORS: Readonly<Partial<Record<Counter, number>>> = { strong: 0xff7ac6, weak: 0x929da6 };
/** Số 0 hiện khi mục tiêu miễn nhiễm, và nghỉ chừng này giây mới hiện tiếp, vì đòn quét chạm vào nó ở mọi frame. */
const IMMUNE = { color: 0x9fb4c0, gap: 0.5 } as const;

/** Một nguồn vừa bị né thì trượt tiếp con đó chừng này giây. */
const DODGE_WINDOW = 0.3;

const serpentOf = (target: CombatTarget): SerpentFlight | null => (target instanceof Enemy ? target.serpent : null);

function isTouching(target: CombatTarget, x: number, z: number, reach: number): boolean {
  const { x: atX, z: atZ, radius } = serpentOf(target)?.contactAt(x, z) ?? pointOf(target);
  return Math.hypot(atX - x, atZ - z) <= reach + radius;
}

const center: Contact = { x: 0, z: 0, radius: 0 };
/** Mục tiêu bình thường là một vòng tròn quanh chỗ đứng. Trả về cùng một object cho mọi lần gọi. */
function pointOf({ position, radius }: CombatTarget): Contact {
  center.x = position.x;
  center.z = position.z;
  center.radius = radius;
  return center;
}

/** @param order đây là mục tiêu thứ mấy của đòn, để giới hạn số hiệu ứng */
function styleOf(style: ImpactStyle, order: number): HitStyle {
  if (style === 'auto') return 'auto';
  return order < FULL_IMPACTS ? 'full' : 'light';
}

/** Dấu chí mạng: màu, cỡ số, và quãng nghỉ tối thiểu giữa hai dấu (giây). */
const CRIT_MARK = { color: 0xff5fc8, scale: 1.6, gap: 0.12 } as const;

/** Phần của `CombatSystem` mà kỹ năng và chiêu cần, để phân thân đưa vào bản của riêng nó. */
export type SkillCombat = Pick<CombatSystem, 'strike' | 'blast' | 'pierce' | 'hurt' | 'findTargets' | 'angleTo'>;

/** Mọi va chạm gây sát thương giữa người chơi và các mục tiêu, theo cả hai chiều. */
export class CombatSystem implements GameSystem {
  /** Số quái đã diệt trong ván này. */
  kills = 0;
  /** Đang đặt thì mọi sát thương được ghi công cho nguồn này, còn luật (hệ, miễn nhiễm, cấp chiêu) vẫn theo nguồn gốc. */
  credit: DamageSource | null = null;
  /** Nguồn của đòn vừa kết liễu, chỉ có giá trị trong lúc phát `enemy:killed`. */
  killSource: DamageSource | null = null;
  /** Sát thương thật lên quái trong ván này, theo nguồn. */
  readonly ledger = new DamageLedger();

  private readonly targets = new Set<CombatTarget>();
  /** Kết quả tìm trong lưới. Bị ghi đè ở lần tìm kế, nên không được giữ trong lúc gây sát thương. */
  private readonly found: Int32Array;
  /**
   * Danh sách mục tiêu của các đòn đang gây sát thương, mỗi tầng một mảng. Đòn có thể làm quái chết, và quái chết có thể
   * gây ra đòn khác ngay lúc đó, nên hai đòn không được dùng chung một mảng.
   */
  private readonly buffers: CombatTarget[][] = [];
  private depth = 0;
  /** Thời gian còn lại mà cả bầy chưa được gây sát thương tiếp. */
  private readonly grace = [0, 0];
  /** Còn chừng này giây mới báo miễn nhiễm tiếp. */
  private immuneWait = 0;
  /** Còn chừng này giây mới đánh dấu chí mạng tiếp. */
  private critWait = 0;
  /** Còn chừng này giây mới hiện tiếp mỗi loại chữ báo. */
  private readonly wordWait: Record<ElementWord, number> = { frozen: 0, toxicBlast: 0, shatter: 0, dodge: 0 };
  private readonly reactions: ElementReactions;
  /** Bản đã nhân sát thương của đòn đang xử lý. Chỉ dùng trong lúc gọi `receiveHit`. */
  private readonly scaledHit: IncomingHit = { damage: 0, directionX: 0, directionZ: 0, knockback: 0 };

  constructor(private readonly context: CombatContext) {
    this.found = new Int32Array(context.enemies.capacity);
    this.reactions = new ElementReactions(this, context.vfx, context.numbers, (enemy, id) => this.announce(enemy, id), () => context.player.perks.resonance);
  }

  /** Đăng ký một mục tiêu lẻ. Trả về hàm huỷ đăng ký. */
  addTarget(target: CombatTarget): () => void {
    this.targets.add(target);
    return () => {
      this.targets.delete(target);
    };
  }

  /** Cập nhật mục tiêu lẻ rồi xét quái chạm vào người chơi. */
  update(dt: number): void {
    this.targets.forEach((target) => target.update?.(dt));
    for (let i = 0; i < this.grace.length; i++) this.grace[i] = Math.max(0, this.grace[i] - dt);
    this.immuneWait = Math.max(0, this.immuneWait - dt);
    this.critWait = Math.max(0, this.critWait - dt);
    this.reactions.beginFrame();
    const { wordWait } = this;
    wordWait.frozen = Math.max(0, wordWait.frozen - dt);
    wordWait.toxicBlast = Math.max(0, wordWait.toxicBlast - dt);
    wordWait.shatter = Math.max(0, wordWait.shatter - dt);
    wordWait.dodge = Math.max(0, wordWait.dodge - dt);
    this.clock += dt;
    // Trận pháp niệm chiêu chặn va chạm của quái, nếu không người chơi bị vây sẽ luôn bị ngắt chiêu. Đòn có cảnh báo
    // như của hình nộm vẫn ngắt được, theo STATE_PRIORITY.
    const { isShared, members } = this.context.party;
    if (!isShared) {
      if (this.grace[0] === 0 && !this.isCasting()) this.resolveContact(this.context.player);
    } else {
      for (let i = 0; i < members.length; i++) if (this.grace[i] === 0 && !members[i].isDead) this.resolveContact(members[i]);
    }
  }

  /**
   * Đánh mọi mục tiêu trong hình quạt quanh hướng quay mặt của người chơi. Mỗi mục tiêu trúng tối đa một lần.
   * @returns số mục tiêu trúng đòn
   */
  strike(strike: Strike): number {
    const { enemies } = this.context;
    const targets = this.openBuffer();
    const from = strike.origin ?? this.context.player.position;
    const count = this.queryNear(strike.reach, from);
    for (let i = 0; i < count; i++) targets.push(enemies.active[this.found[i]]);
    for (const target of this.targets) targets.push(target);
    let hits = 0;
    for (const target of targets) {
      if (strike.sparesHunters && target instanceof Enemy && target.isHunter) continue;
      if (!this.hit(target, strike, hits)) continue;
      hits++;
      if (strike.stun && target instanceof Enemy) target.stun(strike.stun);
      if (strike.elements && strike.source && target instanceof Enemy) this.imbue(target, strike.elements, strike.damage, this.credit ?? strike.source);
    }
    this.depth--;
    const { environment } = this.context;
    environment.impulse(from.x, from.z, strike.reach, IMPULSES.strike.power, strike.arc);
    if (strike.source) environment.mark(from.x, from.z, strike.reach, strike.source);
    return hits;
  }

  /**
   * Gây sát thương lên mọi mục tiêu trong vụ nổ và đẩy chúng ra xa tâm.
   * @param fallbackX hướng đẩy theo trục x cho con đứng thẳng hàng với tâm
   */
  blast(
    { x, z, radius, damage, knockback, noAffliction, element, isFixed }: Readonly<Blast>, color: number, source: DamageSource, style: ImpactStyle, fallbackX = 0,
  ): void {
    const targets = this.openBuffer();
    this.findTargets(x, z, radius, targets);
    for (let i = 0; i < targets.length; i++) {
      const at = serpentOf(targets[i])?.contactAt(x, z) ?? targets[i].position;
      const hit = { damage, knockback, noAffliction, element, isFixed, directionX: at.x - x || fallbackX, directionZ: at.z - z };
      this.hurt(targets[i], hit, color, source, styleOf(style, i));
    }
    this.depth--;
    const { environment } = this.context;
    environment.impulse(x, z, radius, (knockback > 0 ? IMPULSES.blast : IMPULSES.burn).power);
    environment.mark(x, z, radius, source);
  }

  /** Gây sát thương lên những mục tiêu đang chạm vào `hit` mà chưa trúng nó lần nào. */
  pierce(hit: PiercingHit, color: number, source: DamageSource, style: ImpactStyle): void {
    const targets = this.openBuffer();
    this.findTargets(hit.position.x, hit.position.z, hit.radius, targets);
    for (let i = 0; i < targets.length && hit.hitsLeft > 0; i++) {
      const target = targets[i];
      if (hit.struck.includes(target)) continue;
      if (!this.hurt(target, hit, color, source, styleOf(style, hit.struck.length))) continue;
      hit.struck.push(target);
      hit.hitsLeft--;
    }
    this.depth--;
    // Vật trên sân không phải mục tiêu, nên không tốn lượt xuyên của đạn.
    const { margin, power } = IMPULSES.pierce;
    this.context.environment.impulse(hit.position.x, hit.position.z, hit.radius + margin, power);
  }

  /** Góc từ (x, z) tới mục tiêu. Con thân dài thì nhắm vào khúc gần nhất, vì cái đầu có thể ở ngoài tầm. */
  angleTo(target: CombatTarget, x: number, z: number): number {
    const at = serpentOf(target)?.contactAt(x, z) ?? target.position;
    return Math.atan2(at.z - z, at.x - x);
  }

  /** Mục tiêu có chạm vào làn thẳng từ (x, z) theo hướng đơn vị này không. */
  isInLane(target: CombatTarget, x: number, z: number, directionX: number, directionZ: number, length: number, halfWidth: number): boolean {
    const serpent = serpentOf(target);
    if (serpent) return serpent.touchesLane(x, z, directionX, directionZ, length, halfWidth);
    const dx = target.position.x - x;
    const dz = target.position.z - z;
    const along = dx * directionX + dz * directionZ;
    const across = Math.abs(dz * directionX - dx * directionZ);
    return along >= -target.radius && along <= length + target.radius && across <= halfWidth + target.radius;
  }

  /** Mục tiêu gần nhất còn đánh được trong bán kính `range`, hoặc null. */
  findNearest(x: number, z: number, range: number): CombatTarget | null {
    const { enemies, grid } = this.context;
    let nearest: CombatTarget | null = null;
    let best = range;
    const count = grid.query(x, z, range, this.found);
    for (let i = 0; i < count; i++) {
      const enemy = enemies.active[this.found[i]];
      if (!enemy.isTargetable) continue;
      const at = enemy.serpent?.contactAt(x, z) ?? enemy.position;
      const distance = Math.hypot(at.x - x, at.z - z);
      if (distance > best) continue;
      best = distance;
      nearest = enemy;
    }
    for (const target of this.targets) {
      const distance = Math.hypot(target.position.x - x, target.position.z - z);
      if (target.isTargetable === false || distance > best) continue;
      best = distance;
      nearest = target;
    }
    return nearest;
  }

  /**
   * Mọi mục tiêu chạm vào hình tròn, ghi đè lên `out`. Mảng do bên gọi giữ và dùng lại giữa các frame.
   * @returns số mục tiêu
   */
  /** Như `findTargets`, nhưng tính cả thân con dài (rồng) nằm xa đầu: dùng cho môi trường, để vật trên sân không bỏ sót thân rồng. */
  findTouching(x: number, z: number, radius: number, out: CombatTarget[]): number {
    this.findTargets(x, z, radius, out);
    for (const enemy of this.context.enemies.active) {
      if (!enemy.serpent || !enemy.isTargetable || out.includes(enemy)) continue;
      if (isTouching(enemy, x, z, radius)) out.push(enemy);
    }
    return out.length;
  }

  findTargets(x: number, z: number, radius: number, out: CombatTarget[]): number {
    const { enemies, grid } = this.context;
    out.length = 0;
    const count = grid.query(x, z, radius + MAX_ENEMY_RADIUS, this.found);
    for (let i = 0; i < count; i++) {
      const enemy = enemies.active[this.found[i]];
      if (enemy.isTargetable && isTouching(enemy, x, z, radius)) out.push(enemy);
    }
    for (const target of this.targets) {
      if (target.isTargetable !== false && isTouching(target, x, z, radius)) out.push(target);
    }
    return out.length;
  }

  /** Hệ số sát thương theo hệ của dị tượng đang có. Đặt từ lúc vào ván, nên `reset` không xoá. */
  elementScale: Readonly<Partial<Record<DamageElement, number>>> = {};
  /** Hệ số của mốc bộ trang bị, nhân thêm cùng `elementScale`. */
  gearScale: Readonly<Partial<Record<DamageElement, number>>> = {};

  private dodges = new WeakMap<Enemy, { source: DamageSource; until: number }>();
  /** Đồng hồ của trận, giây. */
  private clock = 0;

  /**
   * Gây sát thương lên một mục tiêu, kèm số, tia lửa, tia văng và việc tính quái bị diệt.
   * @param source nơi được tính công trong bảng tổng kết
   * @returns false nếu đòn không có tác dụng
   */
  hurt(target: CombatTarget, hit: IncomingHit, color: number, source: DamageSource | null, style: HitStyle = 'auto'): boolean {
    const enemy = target instanceof Enemy ? target : null;
    const hpBefore = enemy?.currentHp ?? 0;
    const phaseBefore = enemy?.phaseIndex;
    const element = hit.element ?? (source ? ELEMENT_OF[source] : undefined);
    if (enemy && element && this.isImmune(enemy, element)) return false;
    if (enemy && source && enemy.definition.immuneSources?.includes(source)) {
      this.showImmune(enemy);
      return false;
    }
    if (enemy && source && !hit.isFixed && !hit.isLingering && this.isDodged(enemy, source)) return false;
    // Sát thương đã chốt, gồm cả nhịp cháy và độc, thì không nhân thêm lần nào nữa.
    const isScaled = enemy !== null && !hit.isFixed;
    let counter = isScaled && element ? counterOf(element, enemy.definition.elements) : 'none';
    let damage = isScaled ? hit.damage * this.damageTakenBy(enemy) * COUNTER_DAMAGE[counter] : hit.damage;
    // Dị tượng làm yếu hoặc mạnh một hệ. Cháy và độc lấy theo số này nên tự đổi theo.
    if (isScaled && element) damage *= (this.elementScale[element] ?? 1) * (this.gearScale[element] ?? 1);
    if (isScaled && element) {
      // Kháng và điểm yếu của ải. Số hiện ra lấy màu như khi bị khắc hoặc khắc được.
      const { resist, weak } = this.context.stage();
      const resisted = resist?.[element] ?? 0;
      const isWeak = weak?.includes(element) ?? false;
      damage *= (1 - resisted) * (isWeak ? WEAK_DAMAGE : 1);
      if (resisted > 0) counter = 'weak';
      else if (isWeak) counter = 'strong';
    }
    // Chí mạng và khuếch đại chỉ tính trên đòn gốc: cháy, độc và phản ứng đã lấy theo số này.
    let isCrit = false;
    if (isScaled && !hit.isLingering) {
      const { critChance, critDamage, finalAmp } = this.context.stats;
      // Tinh anh cuối kháng chí mạng.
      const chance = critChance - (enemy.isFinale ? FINALE_BOOST.critResist : 0);
      isCrit = chance > 0 && gameRandom() < chance;
      // Nội tại skin cộng cho đòn đúng hệ. Đòn đốt, độc lấy theo đòn gốc nên tự được cộng.
      const bySkin = element ? SKINS[this.context.player.preset.id].elementDamage[element] ?? 0 : 0;
      damage *= (isCrit ? critDamage : 1) * (1 + finalAmp) * (1 + bySkin);
      // Chiêu E, R mạnh theo cấp trong trận. Cháy, độc và phản ứng lấy theo số này nên tự được cộng.
      if (isSlottedSpecial(source)) damage *= 1 + SPECIAL_LEVEL_DAMAGE * (this.context.level() - 1);
      if (enemy.definition.rank !== 'minion' || enemy.championId) damage *= 1 + this.context.player.perks.eliteBane;
    }
    if (!target.receiveHit(damage === hit.damage ? hit : this.scale(hit, damage))) return false;
    // Tính theo máu đã mất, nên phần dư của đòn kết liễu không được cộng. Phải cộng trước khi báo `enemy:killed`, vì diệt boss là chốt sổ.
    if (enemy && source) this.ledger.add(this.credit ?? source, Math.max(0, hpBefore - enemy.currentHp));
    if (!hit.isLingering) this.showHit(target, enemy, hit, damage, color, style, counter, isCrit);
    if (enemy && !enemy.isAlive) {
      this.killSource = this.credit ?? source;
      this.onKill(enemy);
      this.killSource = null;
    }
    else if (enemy && enemy.phaseIndex !== phaseBefore) this.onPhase(enemy);
    if (enemy && source && element && damage > 0 && !hit.isLingering && !hit.noAffliction) {
      this.reactions.trigger(enemy, element, damage, this.credit ?? source);
      if (enemy.isAlive) this.afflict(enemy, element, damage, source);
    }
    return true;
  }

  /** Đòn mang nhiều hệ: lần lượt gây phản ứng và hiệu ứng của từng hệ, không thêm sát thương của đòn. */
  private imbue(enemy: Enemy, elements: readonly DamageElement[], damage: number, source: DamageSource): void {
    for (const element of elements) {
      if (!enemy.isAlive) return;
      if (isImmuneTo(element, enemy.definition)) continue;
      this.reactions.trigger(enemy, element, damage, source);
      // Đòn gốc không mang hệ này, nên hệ số của dị tượng phải nhân ở đây.
      if (enemy.isAlive) this.afflict(enemy, element, damage * (this.elementScale[element] ?? 1) * (this.gearScale[element] ?? 1), source);
    }
  }

  /** Số, tia lửa và tia văng của một đòn vừa trúng. */
  private showHit(target: CombatTarget, enemy: Enemy | null, hit: IncomingHit, damage: number, color: number, style: HitStyle, counter: Counter, isCrit: boolean): void {
    const { vfx, numbers } = this.context;
    // Con thân dài thì hiện ở đúng khúc vừa trúng.
    const { x, z } = enemy?.serpent?.hitPoint ?? target.position;
    const side = Math.sign(hit.directionX);
    // Đòn tự động mạnh đến đâu cũng không tô vàng, để màu vàng luôn là của đòn chém tay và chiêu.
    const isHeavy = damage >= HEAVY_DAMAGE && style !== 'auto';
    if (style === 'full') vfx.impact(x - side * 0.2, 1, z + 0.3, side, color, isHeavy ? 1.3 : 0.9);
    else vfx.sparkBurst(x, 0.8, z + 0.3, side, 3, color);
    if (damage > 0) {
      const power = enemy && !enemy.isAlive ? 'kill' : style;
      vfx.hitSpray(x, z, target.radius, hit.directionX, hit.directionZ, enemy?.definition.color ?? color, power);
      // Chí mạng có dấu riêng (hồng, to hơn), và chỉ hiện dấu cách nhau một quãng để không rối mắt.
      const isMarked = isCrit && this.critWait === 0;
      if (isMarked) this.critWait = CRIT_MARK.gap;
      numbers.spawn(
        x, 1.75, z + 0.3, damage, isMarked ? CRIT_MARK.color : COUNTER_COLORS[counter] ?? (isHeavy ? 0xffb52e : 0xffffff),
        isMarked ? CRIT_MARK.scale : isHeavy ? 1.35 : 1, style === 'auto' && !isMarked,
      );
    }
  }

  /** Để lại hiệu ứng của hệ lên con vừa trúng đòn. */
  private afflict(enemy: Enemy, element: DamageElement, damage: number, source: DamageSource): void {
    const effect = AFFLICTIONS[element];
    if (!effect || WITHOUT_AFFLICTION.includes(source)) return;
    const seconds = enemy.afflictions.apply(effect, damage, enemy.definition.rank, this.credit ?? source);
    if (seconds === 0) return;
    if (effect.kind === 'stun') enemy.stun(seconds);
    if (effect.kind !== 'chill' || !enemy.freeze(seconds, true)) return;
    enemy.afflictions.thaw(effect.rest);
    this.context.vfx.sparkBurst(enemy.position.x, 0.7, enemy.position.z + 0.2, 0, ICE.sparks, ICE.color);
    this.announce(enemy, 'frozen');
  }

  private announce(enemy: Enemy, word: ElementWord): void {
    if (this.wordWait[word] > 0) return;
    this.wordWait[word] = ELEMENT_WORD_GAP;
    this.context.onElementWord(enemy, word);
  }

  /** Về đầu ván. Mục tiêu lẻ vẫn được giữ. */
  reset(): void {
    this.kills = this.immuneWait = this.critWait = 0;
    this.grace.fill(0);
    this.wordWait.frozen = this.wordWait.toxicBlast = this.wordWait.shatter = this.wordWait.dodge = 0;
    this.dodges = new WeakMap();
    this.ledger.reset();
  }

  dispose(): void {
    this.targets.clear();
  }

  /** Phá giáp và Hoán Vũ cộng lại, có một trần chung. */
  private damageTakenBy({ afflictions }: Enemy): number {
    return Math.min(MAX_DAMAGE_TAKEN, this.context.horde.damageTaken + afflictions.extraDamage);
  }

  /**
   * Quái của ải có né, và tinh anh cuối (né gốc), thì tung một lần. Né được thì cùng nguồn đó trượt luôn con này thêm `DODGE_WINDOW` giây, để đạn
   * xuyên và đòn quét chạm ở mọi frame không tung lại cho tới khi trúng.
   */
  private isDodged(enemy: Enemy, source: DamageSource): boolean {
    const own = enemy.isFinale ? FINALE_BOOST.dodge : 0;
    const chance = (this.context.stage().dodge ?? 0) + own - this.context.stats.accuracy;
    if (chance <= 0) return false;
    const last = this.dodges.get(enemy);
    if (last && last.source === source && this.clock < last.until) return true;
    if (gameRandom() >= chance) return false;
    this.dodges.set(enemy, { source, until: this.clock + DODGE_WINDOW });
    this.announce(enemy, 'dodge');
    return true;
  }

  /** Con này có miễn nhiễm với hệ của đòn không. Có thì báo cho người chơi biết. */
  private isImmune(enemy: Enemy, element: DamageElement): boolean {
    if (!isImmuneTo(element, enemy.definition)) return false;
    if (this.showImmune(enemy)) this.context.onImmune(enemy, element);
    return true;
  }

  /** Chữ báo miễn nhiễm trên đầu, có quãng nghỉ. @returns true nếu lần này có hiện */
  private showImmune(enemy: Enemy): boolean {
    if (this.immuneWait !== 0 || !enemy.isTargetable) return false;
    this.immuneWait = IMMUNE.gap;
    const { x, z } = enemy.serpent?.hitPoint ?? enemy.position;
    this.context.numbers.spawn(x, 1.75, z + 0.3, 0, IMMUNE.color);
    return true;
  }

  private scale({ directionX, directionZ, knockback, noAffliction, element }: IncomingHit, damage: number): IncomingHit {
    const { scaledHit } = this;
    scaledHit.damage = damage;
    scaledHit.directionX = directionX;
    scaledHit.directionZ = directionZ;
    scaledHit.knockback = knockback;
    scaledHit.noAffliction = noAffliction;
    scaledHit.element = element;
    return scaledHit;
  }

  /** Mượn một mảng rỗng cho đòn đang xử lý. Dùng xong thì giảm `depth`. */
  private openBuffer(): CombatTarget[] {
    const buffer = (this.buffers[this.depth++] ??= []);
    buffer.length = 0;
    return buffer;
  }

  /** Từ lúc bắt đầu niệm đến đúng lúc chiêu nổ. Không dùng `channel` vì nó về 0 sớm hơn, ở `channelEnd`. */
  private isCasting(): boolean {
    const { animator } = this.context.player;
    return animator.state === 'CAST_SKILL' && animator.progress < ANIMATION_TIMING.cast.releaseFrame;
  }

  private queryNear(reach: number, from: { readonly x: number; readonly z: number }): number {
    return this.context.grid.query(from.x, from.z, reach + MAX_ENEMY_RADIUS, this.found);
  }

  /** @param order đây là mục tiêu thứ mấy của đòn, để giới hạn số hiệu ứng */
  private hit(target: CombatTarget, strike: Strike, order: number): boolean {
    const { arc, damage, knockback, color, source } = strike;
    const from = strike.origin ?? this.context.player.position;
    const { x, z, radius } = serpentOf(target)?.strikeAt(from.x, from.z, arc) ?? pointOf(target);
    const dx = x - from.x;
    const dz = z - from.z;
    if (Math.hypot(dx, dz) > strike.reach + radius) return false;
    if (arc && Math.abs(Math.atan2(arc.aimX * dz - arc.aimZ * dx, arc.aimX * dx + arc.aimZ * dz)) > arc.halfAngle) return false;
    return this.hurt(target, { damage, directionX: dx, directionZ: dz, knockback }, color, source, styleOf('special', order));
  }

  private onKill(enemy: Enemy): void {
    this.kills++;
    this.context.vfx.sparkBurst(enemy.position.x, 0.6, enemy.position.z, 0, DEATH_SPARKS, enemy.definition.color);
    this.context.events.emit('enemy:killed', enemy);
  }

  /** Tiếng gầm đẩy người chơi ra xa, để kịp thấy con quái đổi giai đoạn. */
  private onPhase(enemy: Enemy): void {
    const { party, events } = this.context;
    const { currentPhase } = enemy;
    for (const player of party.members) {
      const dx = player.position.x - enemy.position.x;
      const dz = player.position.z - enemy.position.z;
      if (currentPhase && Math.hypot(dx, dz) <= currentPhase.pushRadius) {
        player.pushBack(dx || enemy.facing * 0.01, dz, currentPhase.push);
      }
    }
    events.emit('enemy:phase', enemy);
  }

  /** Con gần nhất đang chạm vào người chơi và đã nghỉ xong thì gây sát thương. */
  private resolveContact(player: CharacterController): void {
    const { enemies } = this.context;
    const { contactMargin } = HORDE_COMBAT;
    const count = this.queryNear(player.preset.radius + contactMargin, player.position);
    let attacker: Enemy | null = null;
    let nearest = player.preset.radius + contactMargin;
    for (let i = 0; i < count; i++) {
      const enemy = enemies.active[this.found[i]];
      if (!enemy.canAttack || enemy.definition.contactDamage <= 0) continue;
      const gap = Math.hypot(enemy.position.x - player.position.x, enemy.position.z - player.position.z) - enemy.radius;
      if (gap > nearest) continue;
      nearest = gap;
      attacker = enemy;
    }
    if (!attacker) return;

    const { contactDamage, contactKnockback } = attacker.definition;
    const result = this.hitPlayer({
      damage: contactDamage * attacker.damageScale,
      knockback: contactKnockback,
      directionX: player.position.x - attacker.position.x || attacker.facing * 0.01,
      directionZ: player.position.z - attacker.position.z,
    }, player);
    if (result !== 'IGNORED') attacker.startAttackCooldown();
  }

  /** Mọi đòn của bầy quái lên người chơi: tính thời gian nghỉ của cả bầy, và dội lại khi bị đỡ. */
  hitPlayer(hit: IncomingHit, player: CharacterController = this.context.party.focus): HitResult {
    // Thời gian nghỉ của bầy tính riêng cho từng người.
    const slot = Math.max(0, this.context.party.members.indexOf(player));
    const result = player.receiveHit(hit);
    if (result === 'IGNORED') {
      if (player.isDashing && !hit.isLingering && player.claimDodge() && player === this.context.player) this.context.events.emit('player:dodged', null);
      return result;
    }
    if (result === 'HIT' || result === 'CRUSHED') {
      this.grace[slot] = HORDE_COMBAT.hitGrace;
      return result;
    }
    // Đỡ trúng: trận bát quái dội lại, hất văng và làm choáng cả đám đứng quanh.
    this.grace[slot] = HORDE_COMBAT.blockGrace;
    if (result === 'PERFECT_BLOCK' && player === this.context.player) this.context.events.emit('player:perfectBlock', null);
    const parry = result === 'PERFECT_BLOCK' ? HORDE_COMBAT.perfectParry : HORDE_COMBAT.parry;
    this.strike({
      origin: player.position,
      reach: parry.radius,
      damage: 0,
      knockback: parry.knockback,
      color: player.preset.guardColor,
      source: null,
      stun: parry.stun,
    });
    return result;
  }
}
