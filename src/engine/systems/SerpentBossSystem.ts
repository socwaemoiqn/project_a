/**
 * @file Đưa boss thân dài Thanh Mộc Giao Long vào trận: tải hình khi vào ải có nó, gắn đường bay cho con quái lúc ra sân, vẽ, gầm, nổi giận từ nửa máu, giữ Long Châu trên sân, làm trời giông,
 * chặn người chơi khi thân siết thành tường, và cảnh tan biến. Con rồng vẫn là một `Enemy` bình thường nên máu, trúng đòn và ra đòn đi qua các hệ thống chung.
 * Đường bay ở `SerpentFlight`, hình ở `SerpentDragon`, đòn ở serpentSpecials.ts. Không nhắc tới ải nào: đặt boss vào ải khác chỉ cần sửa `STAGES`.
 */
import { gameRandom } from '../core/gameRandom';
import type { Party } from '../core/Party';
import * as THREE from 'three';
import { ENEMIES } from '../../data/enemies';
import { SERPENT_AURA, SERPENT_DRAGON, SERPENT_MOVES, SERPENT_ROAR } from '../../data/serpentDragon';
import type { CharacterController } from '../character/CharacterController';
import type { RunEvents } from '../core/RunEvents';
import type { Enemy } from '../entities/Enemy';
import { SerpentDragon } from '../entities/SerpentDragon';
import { SerpentFlight } from '../entities/SerpentFlight';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import { SerpentStorm } from '../sandbox/SerpentStorm';
import type { SkyMood } from '../sandbox/SkyMood';
import type { Telegraph, VFXManager } from '../sandbox/VFXManager';
import type { CombatTarget } from './CombatSystem';
import type { DifficultySystem } from './DifficultySystem';
import type { FrameContext, GameSystem } from './GameSystem';

export interface SerpentBossContext {
  player: CharacterController;
  party: Party;
  arena: ArenaBuilder;
  vfx: VFXManager;
  sky: SkyMood;
  difficulty: DifficultySystem;
  events: RunEvents;
  shake(amount: number): void;
  onRoar(): void;
  onThunder(): void;
  /** Đầu rồng vừa xuyên qua mặt sàn. */
  onBreach(): void;
  /** Cho người chơi đánh trúng được Long Châu trên sân. */
  addTarget(target: CombatTarget): void;
  /** Hình vừa tải xong và đã nằm trong `group`. */
  onLoaded(): void;
}

const ROAR_TIME = SERPENT_ROAR.windup + SERPENT_ROAR.hold + SERPENT_ROAR.settle;
/** Chỉ bắt đầu gầm khi đang bay ngang màn hình ít nhất chừng này (1 là ngang hẳn), để thấy rõ mặt rồng. */
const ROAR_FACING = 0.6;
/** Bụi tung lên dọc đường của cái bóng dưới sàn, mỗi chừng này giây một lần. */
const BURROW_GAP = 0.09;
const BREACH_RADIUS = 1.7;
/** Số chùm tia sáng dọc thân lúc chết. */
const DEATH_BURSTS = 9;
/** Vòng máu của Long Châu dưới sàn. Màu ngọc chứ không đỏ, vì đây là thứ nên lại gần. */
const ORB_RING = { color: 0x3fe0a0, radius: 1.15 } as const;

export class SerpentBossSystem implements GameSystem {
  readonly group = new THREE.Group();

  private readonly flight: SerpentFlight;
  private readonly storm: SerpentStorm;
  private dragon: SerpentDragon | null = null;
  /** `FAILED` thì không thử lại trong ván này; con quái hiện bằng hình thường. */
  private loading: 'IDLE' | 'BUSY' | 'FAILED' = 'IDLE';
  private isDisposed = false;
  private readonly orbRing: Telegraph;
  /** Đã nổi giận bao nhiêu, 0..1. */
  private rage = 0;
  private boss: Enemy | null = null;
  /** Để biết ô trong pool đã bị con khác dùng lại chưa. */
  private life = 0;
  /** Đã báo boss sắp ra, nên trời tối dần từ lúc đó. */
  private isExpected = false;
  /** Đã tan biến được bao lâu, 0 là chưa chết. */
  private dying = 0;
  private wasDiving = false;
  private burrowTime = 0;
  private untilRoar = 0;
  /** Tiếng gầm đang diễn ra được bao lâu, từ lúc bắt đầu ngẩng đầu. Từ `ROAR_TIME` trở lên là không gầm. */
  private roarTime = ROAR_TIME;
  private ringsShown = 0;
  /** `SerpentFlight.roars` ở lần xem trước. */
  private roars = 0;
  private readonly orb = new THREE.Vector3();
  private readonly point = new THREE.Vector3();

  constructor(private readonly context: SerpentBossContext) {
    this.flight = new SerpentFlight(context.arena);
    this.storm = new SerpentStorm(context);
    this.group.visible = false;
    this.orbRing = context.vfx.createTelegraph(ORB_RING.color, true);
    context.addTarget(this.flight.orb);
    context.events.on('enemy:phase', (enemy) => {
      // Tiếng do `runFeedback` phát.
      if (enemy === this.boss) this.startRoar(SERPENT_ROAR.windup);
    });
    context.events.on('boss:warned', (id) => {
      this.isExpected = ENEMIES[id].isSerpent === true;
    });
    context.events.on('boss:appeared', (boss) => {
      if (boss.definition.isSerpent) this.attach(boss);
    });
    context.events.on('boss:landed', (boss) => {
      // Tiếng gầm chào sân bật ra ngay, vì `runFeedback` đã phát âm thanh của nó.
      if (boss === this.boss) this.startRoar(SERPENT_ROAR.windup);
    });
  }

  reset(): void {
    this.detach();
    this.isExpected = false;
    if (this.loading === 'FAILED') this.loading = 'IDLE';
    this.storm.reset();
  }

  update(dt: number, { camera, isRunning }: FrameContext): void {
    if (isRunning && !this.dragon && this.loading === 'IDLE' && this.context.difficulty.boss && ENEMIES[this.context.difficulty.boss].isSerpent) void this.load();
    const { boss, flight, dragon } = this;
    // Rồng đã đi thì trời vẫn còn quang dần.
    this.storm.update(dt, this.isExpected && this.dying === 0, boss?.specialPhase !== 'NONE' && boss?.special?.isUltimate === true);
    if (!boss) return;
    if (this.dying > 0 || !boss.isAlive || boss.life !== this.life) {
      this.fade(dt, camera);
      return;
    }
    // Bị định thân thì cả hình lẫn đường bay đứng yên.
    const step = boss.isFrozen ? 0 : dt;
    const raise = this.advanceRoar(step, boss);
    // Đòn vừa kết thúc, hoặc vừa bị ngắt giữa chừng.
    if (boss.specialPhase === 'NONE') flight.resume();
    if (step > 0) {
      flight.sag = boss.isStunned ? SERPENT_MOVES.sag : 0;
      const pace = (boss.isStunned ? SERPENT_MOVES.stunnedPace : 1) * THREE.MathUtils.lerp(1, SERPENT_ROAR.pace, raise);
      flight.update(step, boss.travelSpeed * pace, this.context.party.nearest(flight.position.x, flight.position.z).position);
      if (!boss.isDropping) boss.position.set(flight.position.x, 0, flight.position.z);
      if (Math.abs(flight.sideways) > 0.2) boss.facing = flight.sideways > 0 ? 1 : -1;
      this.showBreach(step);
      if (flight.isWall) this.blockPlayer();
    }
    this.updateOrb(step, boss);
    this.rage = Math.min(1, this.rage + (boss.phaseIndex > 0 ? step / SERPENT_AURA.rage.fadeTime : 0));
    flight.isDrawn = this.group.visible = dragon !== null;
    dragon?.setRage(this.rage);
    dragon?.setCondition(boss.flash, boss.isFrozen, 0);
    dragon?.update(step, camera);
  }

  dispose(): void {
    this.isDisposed = true;
    this.dragon?.dispose();
    this.dragon = null;
  }

  private attach(boss: Enemy): void {
    this.detach();
    this.boss = boss;
    this.life = boss.life;
    this.isExpected = true;
    boss.serpent = this.flight;
    this.untilRoar = SERPENT_ROAR.rest;
    this.roars = this.flight.roars;
    this.dragon?.reset();
    this.flight.arriveAt(boss.position.x, boss.position.z);
  }

  private detach(): void {
    if (this.boss?.serpent === this.flight && this.boss.life === this.life) this.boss.serpent = null;
    this.boss = null;
    this.dying = this.burrowTime = 0;
    this.wasDiving = false;
    this.rage = this.flight.sag = 0;
    this.flight.orb.reset();
    this.flight.scars.clear();
    this.orbRing.hide();
    this.roarTime = ROAR_TIME;
    this.group.position.y = 0;
    this.flight.isDrawn = this.group.visible = false;
  }

  private async load(): Promise<void> {
    this.loading = 'BUSY';
    try {
      const dragon = await SerpentDragon.load(this.flight);
      if (this.isDisposed) {
        dragon.dispose();
        return;
      }
      this.dragon = dragon;
      this.group.add(dragon.group);
      this.loading = 'IDLE';
      this.context.onLoaded();
    } catch (error) {
      console.warn('SerpentBossSystem: could not load the dragon, using the plain sprite', error);
      this.loading = 'FAILED';
    }
  }

  /** Con quái đã chết: thân rơi xuống và tan biến, có tia sáng bung ra dọc thân. Pool có thể đã thu con quái về trước khi xong. */
  private fade(dt: number, camera: THREE.Camera): void {
    const { flight, dragon } = this;
    if (this.dying === 0) {
      const { vfx } = this.context;
      flight.orb.reset();
      flight.scars.clear();
      this.orbRing.hide();
      dragon?.setRoar(0, 0);
      for (let i = 0; i < DEATH_BURSTS; i++) {
        flight.sample((i / (DEATH_BURSTS - 1)) * SERPENT_DRAGON.length, this.point);
        if (this.point.y > 0) vfx.sparkBurst(this.point.x, this.point.y, this.point.z, 0, 7, SERPENT_ROAR.orb.color);
      }
    }
    this.dying += dt;
    const share = this.dying / SERPENT_MOVES.dissolveTime;
    if (share >= 1) {
      this.detach();
      this.isExpected = false;
      return;
    }
    this.group.position.y = -share * share;
    dragon?.setCondition(0, false, share);
    dragon?.update(dt, camera);
  }

  private updateOrb(dt: number, boss: Enemy): void {
    const { orb } = this.flight;
    orb.advance(dt, !boss.isStunned);
    if (!orb.isTargetable) {
      this.orbRing.hide();
      return;
    }
    this.orbRing.showCircle(orb.position.x, orb.position.z, ORB_RING.radius);
    this.orbRing.setProgress(orb.health);
  }

  private startRoar(from = 0): void {
    this.roarTime = from;
    this.ringsShown = 0;
    this.untilRoar = SERPENT_ROAR.rest;
    if (from >= SERPENT_ROAR.windup) this.voiceRoar();
  }

  /** Lúc tiếng gầm bật ra. */
  private voiceRoar(): void {
    const { orb, shake } = SERPENT_ROAR;
    this.context.shake(shake);
    if (!this.dragon) return;
    this.dragon.burst();
    this.dragon.orbAt(this.orb);
    this.context.vfx.flashLight(this.orb.x, this.orb.y, this.orb.z, orb.color, orb.light);
  }

  /** Chạy nhịp gầm và phát hiệu ứng đúng lúc. Vào đòn thì thôi gầm. Trả về đầu đang ngẩng bao nhiêu, 0..1. */
  private advanceRoar(dt: number, boss: Enemy): number {
    const { windup, hold, rings, ringGap, rumble, orb } = SERPENT_ROAR;
    const { vfx, shake, onRoar } = this.context;
    if (this.roarTime >= ROAR_TIME) {
      this.untilRoar -= dt;
      // Chỉ gầm khi còn đủ lâu mới tới đòn kế, để tiếng gầm không bị cắt ngang.
      const isCalm = boss.canAttack && boss.specialDelay > ROAR_TIME;
      if (this.untilRoar <= 0 && isCalm && Math.abs(this.flight.sideways) >= ROAR_FACING) this.startRoar();
    }
    const { rearTime, roars } = this.flight;
    if (this.roars !== roars) {
      // Tiếng gầm của Long Uy Chấn Thiên: tiếng do đòn đánh phát, ở đây chỉ có hình.
      this.roars = roars;
      this.startRoar(windup);
    } else if (rearTime >= 0 && this.roarTime >= ROAR_TIME) {
      const charge = THREE.MathUtils.smoothstep(rearTime, 0, windup);
      this.dragon?.setRoar(charge, 0);
      return charge;
    } else if (boss.specialPhase !== 'NONE' && rearTime < 0) {
      this.roarTime = ROAR_TIME;
    }
    if (this.roarTime >= ROAR_TIME) {
      this.dragon?.setRoar(0, 0);
      return 0;
    }
    const wasQuiet = this.roarTime < windup;
    this.roarTime += dt;
    const { roarTime } = this;
    const { smoothstep } = THREE.MathUtils;
    const raise = smoothstep(roarTime, 0, windup) * (1 - smoothstep(roarTime, windup + hold, ROAR_TIME));
    const voice = roarTime < windup ? 0 : 1 - smoothstep(roarTime, windup + hold * 0.6, windup + hold);
    this.dragon?.setRoar(raise, voice);
    if (roarTime < windup) return raise;
    if (wasQuiet) {
      this.voiceRoar();
      onRoar();
    }
    if (voice > 0) shake(rumble * voice);
    if (this.ringsShown < rings.length && roarTime >= windup + this.ringsShown * ringGap && roarTime < ROAR_TIME) {
      vfx.shockwave(boss.position.x, boss.position.z, rings[this.ringsShown++], orb.color);
    }
    return raise;
  }

  /** Bụi đất khi đầu xuyên qua sàn, và dọc đường cái bóng đang bơi ở dưới. */
  private showBreach(dt: number): void {
    const { flight, context: { vfx, shake, onBreach } } = this;
    const { x, z } = flight.position;
    if (flight.isDiving !== this.wasDiving) {
      this.wasDiving = flight.isDiving;
      vfx.mistRing(x, z, BREACH_RADIUS, 14);
      vfx.shockwave(x, z, BREACH_RADIUS, SERPENT_ROAR.orb.color);
      shake(0.25);
      onBreach();
    }
    if (!flight.isDiving) return;
    this.burrowTime -= dt;
    if (this.burrowTime > 0) return;
    this.burrowTime = BURROW_GAP;
    vfx.mistPuff(x + (gameRandom() - 0.5) * 1.6, z + (gameRandom() - 0.5) * 1.2, gameRandom() < 0.5 ? -1 : 1);
  }

  /** Thân đang siết là một bức tường: đẩy người chơi ra khỏi thân về phía họ đang đứng, trừ khi đang lướt. */
  private blockPlayer(): void {
    for (const player of this.context.party.members) this.block(player);
  }

  private block(player: CharacterController): void {
    const { arena } = this.context;
    if (player.isDashing) return;
    const { position, preset } = player;
    const { x, z, radius } = this.flight.contactAt(position.x, position.z);
    const dx = position.x - x;
    const dz = position.z - z;
    const distance = Math.hypot(dx, dz);
    const minimum = radius + preset.radius;
    if (distance >= minimum || distance < 1e-4) return;
    position.x = x + (dx / distance) * minimum;
    position.z = z + (dz / distance) * minimum;
    arena.resolveCircle(position, preset.radius);
  }
}
