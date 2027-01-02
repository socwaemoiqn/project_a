/**
 * @file Phần chạy theo thời gian của dị tượng: sét của Mưa Sét (đánh cả người chơi lẫn quái) cùng mưa nhẹ, gió giật và chớp trời, và hồi chiêu cùng đốm linh khí bay của Linh Triều.
 * `SandboxEngine` gọi `set` khi `RunFlow` đổi dị tượng. Trăng máu và Sương mù không cần gì ở đây. Số liệu ở `ANOMALIES`, `THUNDERSTORM`,
 * `SPIRIT_TIDE` trong anomalies.ts; sét do một `SkyStrikes` riêng đánh, đom đóm linh khí vẽ bằng `GlowBatch`.
 */
import * as THREE from 'three';
import { ANOMALIES, SPIRIT_TIDE, THUNDERSTORM, type AnomalyId } from '../../data/anomalies';
import type { CharacterController } from '../character/CharacterController';
import { Enemy } from '../entities/Enemy';
import { GlowBatch, paintHalo } from '../entities/GlowBatch';
import type { CombatSystem, CombatTarget } from './CombatSystem';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';
import type { RainSystem } from './RainSystem';
import type { SkyStrikes } from './SkyStrikes';
import type { StatSheet } from './StatSheet';

export interface AnomalyContext {
  player: CharacterController;
  combat: CombatSystem;
  difficulty: DifficultySystem;
  stats: StatSheet;
  strikes: SkyStrikes;
  /** Quái đang ra đòn phủ rộng hoặc Thiên Phạt đang đánh, sét phải chờ để người chơi còn chỗ né. */
  isBlocked(): boolean;
  /** Sét xuống nước thì dẫn điện. */
  conduct(x: number, z: number, radius: number): void;
  /** Mưa nhẹ của Mưa Sét, một bản riêng chỉ có hình. */
  rain: RainSystem;
  /** Gió quét qua một chỗ: cỏ rạp, lá bay. */
  breeze(x: number, z: number, radius: number): void;
  /** Chớp trời đang sáng bao nhiêu, 0..1. */
  flash(level: number): void;
}

export class AnomalySystem implements GameSystem {
  readonly motes = new GlowBatch('spiritMotes', paintHalo(), SPIRIT_TIDE.motes);
  private id: AnomalyId | null = null;
  private waited = 0;
  private clock = 0;
  private spark = 0;
  /** Giây đã qua kể từ đầu luồng gió đang thổi, và giây tới nhịp đẩy cỏ kế tiếp. */
  private gust = 0;
  private gustStep = 0;
  /** Độ to của tiếng gió 0..1, 0 khi không có Mưa Sét. */
  wind = 0;
  private readonly found: CombatTarget[] = [];
  private readonly point = new THREE.Vector3();
  /** Sát thương lên quái đã chốt theo máu tối đa của từng con, nên không nhân thêm. */
  private readonly hit = { damage: 0, directionX: 0, directionZ: 0, knockback: 2, isFixed: true, element: 'lightning' as const };

  constructor(private readonly context: AnomalyContext) {}

  /** Tia nào còn đang báo trước; đòn phủ rộng của quái chờ nó đánh xong. */
  get isStriking(): boolean {
    return this.context.strikes.isActive;
  }

  set(id: AnomalyId | null): void {
    this.id = id;
    this.reset();
    const cooldown = (id && ANOMALIES[id].cooldown) || 0;
    this.context.stats.set('anomaly', cooldown ? [{ stat: 'cooldown', add: cooldown, from: 'anomaly' }] : []);
    this.context.player.refreshModifiers();
  }

  /** Bỏ sét chưa đánh, giữ nguyên dị tượng. */
  interrupt(): void {
    this.context.strikes.clear();
    this.waited = 0;
  }

  reset(): void {
    this.interrupt();
    this.motes.clear();
    this.context.rain.reset();
    this.spark = this.gust = this.gustStep = this.wind = 0;
    this.context.flash(0);
  }

  /** Độ to tiếng mưa của Mưa Sét, 0..1. */
  get rainLevel(): number {
    return this.context.rain.level * THUNDERSTORM.rain.volume;
  }

  /** Một tia vừa đánh xuống (x, z): quái trong vòng cũng chịu. Hạng miễn lôi thì không sao. */
  strikeHorde(x: number, z: number, radius: number): void {
    const { combat, conduct } = this.context;
    this.spark = 1;
    combat.findTouching(x, z, radius, this.found);
    for (let i = 0; i < this.found.length; i++) {
      const target = this.found[i];
      if (!(target instanceof Enemy)) continue;
      this.hit.damage = target.maxHp * (target.definition.rank === 'minion' && !target.championId ? THUNDERSTORM.minionShare : THUNDERSTORM.majorShare);
      this.hit.directionX = target.position.x - x;
      this.hit.directionZ = target.position.z - z;
      combat.hurt(target, this.hit, THUNDERSTORM.color, 'environment');
    }
    conduct(x, z, radius);
  }

  /** Mưa nhẹ rơi suốt, gió giật từng luồng quét theo chiều hạt mưa nghiêng, và chớp tắt dần. */
  private weather(dt: number, frame: FrameContext): void {
    const { rain, player: { position }, breeze, flash } = this.context;
    const { gust, flash: fade } = THUNDERSTORM;
    if (!rain.isRaining) rain.cast(Infinity);
    rain.update(dt, frame);
    if (this.spark > 0) {
      this.spark = Math.max(0, this.spark - dt / fade);
      flash(this.spark);
    }
    this.gust = (this.gust + dt) % gust.every;
    const share = this.gust / gust.seconds;
    this.wind = gust.calm + (share < 1 ? (1 - gust.calm) * Math.sin(share * Math.PI) : 0);
    this.gustStep -= dt;
    if (share >= 1 || this.gustStep > 0) return;
    this.gustStep = gust.step;
    breeze(position.x + gust.travel * (0.5 - share), position.z + (Math.random() - 0.5) * gust.width, gust.radius);
  }

  update(dt: number, frame: FrameContext): void {
    const { billboard, canFight } = frame;
    this.clock += dt;
    if (this.id === 'tide') this.drawMotes(billboard);
    if (this.id !== 'thunder') return;
    this.weather(dt, frame);
    this.context.strikes.update(dt, billboard, THUNDERSTORM.color);
    if (!canFight) return;
    this.waited += dt;
    if (this.waited < THUNDERSTORM.interval || this.context.isBlocked()) return;
    this.waited = 0;
    this.castPair();
  }

  /** Một tia quanh người chơi, một tia vào chỗ một con quái gần đó. */
  private castPair(): void {
    const { player: { position }, combat, difficulty, strikes } = this.context;
    const { strike, scatter, reach } = THUNDERSTORM;
    const damage = strike.damage * difficulty.stormDamage;
    const angle = Math.random() * Math.PI * 2;
    const offset = scatter * Math.random();
    strikes.cast(position.x + Math.cos(angle) * offset, position.z + Math.sin(angle) * offset, strike, damage);
    combat.findTargets(position.x, position.z, reach, this.found);
    const target = this.found[Math.floor(Math.random() * this.found.length)];
    if (target) strikes.cast(target.position.x, target.position.z, strike, damage);
  }

  /** Đốm linh khí bay lên quanh người chơi; chỗ của mỗi đốm suy từ số thứ tự và đồng hồ nên không phải giữ trạng thái. */
  private drawMotes(billboard: THREE.Quaternion): void {
    const { motes, clock } = this;
    const { position } = this.context.player;
    const { motes: count, spread, height, rise, color } = SPIRIT_TIDE;
    motes.begin();
    for (let i = 0; i < count; i++) {
      const share = (clock * rise + i * 0.618) % 1;
      const angle = i * 2.399 + Math.sin(clock * 0.4 + i) * 0.3;
      const radius = spread * Math.sqrt((i + 0.5) / count);
      this.point.set(position.x + Math.cos(angle) * radius, 0.15 + share * height, position.z + Math.sin(angle) * radius);
      motes.add(this.point, billboard, 0.16 + (i % 3) * 0.06, color, Math.sin(share * Math.PI) * 0.8);
    }
    motes.end();
  }
}
