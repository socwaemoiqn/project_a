/**
 * @file Cực Cảnh: thanh sát ý nạp bằng hạ quái, đánh trúng boss, đỡ hoàn hảo và lướt xuyên đòn; đầy thì bấm V: sát ý nổ
 * quanh người, boss khựng, rồi một lúc mạnh và nhanh hơn hẳn, chiêu hồi lại, không bị đánh khựng. Mỗi trận có số lượt
 * giới hạn, boss cuối (hoặc tinh anh cuối) ra thì được thêm. Đang bật thì sét "Tử" tự tung vài tia, mỗi tia đi lần lượt qua
 * từng quái con và giết chúng (`DeathBolts` vẽ); boss và tinh anh không bị chọn. Số liệu ở src/data/extreme.ts, hình ở `ExtremeAura`, thanh ở `BattleBar`.
 */
import type * as THREE from 'three';
import { EXTREME } from '../../data/extreme';
import type { CharacterController } from '../character/CharacterController';
import { DeathBolts } from '../entities/DeathBolts';
import type { RunEvents } from '../core/RunEvents';
import type { Enemy } from '../entities/Enemy';
import { ExtremeAura } from '../entities/ExtremeAura';
import type { FrameContext, GameSystem } from './GameSystem';
import type { StatSheet } from './StatSheet';

export type ExtremeState = 'locked' | 'charging' | 'ready' | 'active' | 'spent';

export interface ExtremeContext {
  scene: THREE.Scene;
  events: RunEvents;
  player: CharacterController;
  stats: StatSheet;
  enemies: () => readonly Enemy[];
  /** Ván này có thanh sát ý: đã mở và không phải Luyện tập hay Tâm ma. */
  isUnlocked: () => boolean;
  onChange: (state: ExtremeState, uses: number) => void;
  /** Cú nổ sát ý lúc bật. */
  burst: () => void;
  /** Giết hẳn một quái con bị sét "Tử" đánh trúng. */
  execute: (enemy: Enemy) => void;
  /** Một tia sét "Tử" vừa phóng ra; `isFirst` là tia đầu của lần bật. */
  onDeathCast: (isFirst: boolean) => void;
}

export class ExtremeSystem implements GameSystem {
  /** 0..1: đang nạp thì là phần đã nạp, đang bật thì là phần thời gian còn lại. */
  charge = 0;
  state: ExtremeState = 'locked';
  /** Số lượt còn lại, và đã nhận lượt của boss cuối chưa. */
  uses: number = EXTREME.uses;
  private hasBossUses = false;
  private readonly aura: ExtremeAura;
  private readonly bolts: DeathBolts;
  /** Giờ tới tia kế, số tia đã phóng, số con tia này còn được đánh, quãng nghỉ, thời gian đã bay, đích và điểm tia đang đứng. */
  private castWait = 0;
  private casts = 0;
  private hopsLeft = 0;
  private hopWait = 0;
  private flown = 0;
  private victim: Enemy | null = null;
  private fromX = 0;
  private fromZ = 0;
  private idle = 0;
  private remaining = 0;
  /** Boss còn chờ ăn cú khựng của lần bật này. */
  private hasStaggered = false;
  /** Boss và số đòn nó đã trúng ở frame trước, để biết đang đánh trúng nó. */
  private prey: Enemy | null = null;
  private preyHits = 0;
  private bossHit = 0;

  constructor(private readonly context: ExtremeContext) {
    this.aura = new ExtremeAura(context.scene);
    this.bolts = new DeathBolts(context.scene);
    context.events.on('enemy:killed', (enemy) => {
      this.idle = 0;
      if (!enemy.isBoss) this.gain(enemy.championId ? EXTREME.kill.champion : EXTREME.kill.normal);
    });
    context.events.on('player:perfectBlock', () => this.gain(EXTREME.perfectBlock));
    context.events.on('player:dodged', () => this.gain(EXTREME.dodge));
  }

  /** Người chơi bấm V. Chỉ có tác dụng khi thanh đã đầy. */
  activate(): boolean {
    if (this.state !== 'ready') return false;
    const { player, stats } = this.context;
    this.uses--;
    this.remaining = EXTREME.duration;
    this.castWait = EXTREME.death.first;
    this.casts = this.hopsLeft = 0;
    this.victim = null;
    this.hasStaggered = false;
    player.haste = 1 + EXTREME.haste;
    player.isRampaging = true;
    stats.set('extreme', [
      { stat: 'damage', multiply: 1 + EXTREME.damage, from: 'extreme' },
      { stat: 'moveSpeed', add: EXTREME.haste, from: 'extreme' },
      { stat: 'cooldown', multiply: 1 / (1 + EXTREME.haste), from: 'extreme' },
    ]);
    player.refreshModifiers();
    player.resetSpecials();
    this.setState('active');
    this.context.burst();
    return true;
  }

  /** Đầy thanh ngay, cho Phòng thử. */
  fill(): void {
    if (this.uses <= 0) return;
    this.charge = 1;
    this.setState('ready');
  }

  update(dt: number, { isRunning, canFight, billboard }: FrameContext): void {
    this.bolts.update(dt);
    if (!isRunning || !this.context.isUnlocked()) {
      if (this.state !== 'locked') this.reset();
      return;
    }
    if (this.state === 'locked') this.setState(this.uses > 0 ? 'charging' : 'spent');
    if (!this.hasBossUses && this.context.enemies().some((enemy) => enemy.isAlive && (enemy.isBoss || enemy.isFinale))) this.grantBossUses();
    if (this.state === 'active') {
      this.remaining -= dt;
      this.charge = Math.max(0, this.remaining / EXTREME.duration);
      if (this.remaining <= 0 || !canFight) {
        this.end();
        return;
      }
      this.stagger();
      this.cast(dt, billboard);
      const { player } = this.context;
      this.aura.update(dt, player.position, billboard, player.rig.sheetMesh);
    } else if (this.state === 'charging') {
      this.chargeFromBoss(dt);
    }
  }

  reset(): void {
    this.bolts.clear();
    this.hopsLeft = 0;
    this.victim = null;
    if (this.state === 'active') this.end();
    this.uses = EXTREME.uses;
    this.hasBossUses = false;
    this.charge = this.idle = this.remaining = this.bossHit = 0;
    this.prey = null;
    this.setState('locked');
  }

  dispose(): void {
    this.aura.dispose();
    this.bolts.dispose();
  }

  /** Boss đang trên sân, kể cả con do Phòng thử thả. */
  private findBoss(): Enemy | null {
    for (const enemy of this.context.enemies()) if (enemy.isBoss && enemy.isAlive) return enemy;
    return null;
  }

  private gain(amount: number): void {
    if (this.state !== 'charging') return;
    this.charge = Math.min(1, this.charge + amount);
    this.idle = 0;
    if (this.charge >= 1) this.setState('ready');
  }

  private end(): void {
    const { player, stats } = this.context;
    player.haste = 1;
    player.isRampaging = false;
    stats.set('extreme', []);
    player.refreshModifiers();
    this.aura.hide();
    this.charge = this.remaining = this.idle = this.bossHit = 0;
    this.setState(this.uses > 0 ? 'charging' : 'spent');
  }

  private grantBossUses(): void {
    this.hasBossUses = true;
    this.uses += EXTREME.bossUses;
    if (this.state === 'spent') this.setState('charging');
    else this.context.onChange(this.state, this.uses);
  }

  /** Đang đánh trúng boss thì nạp dần; không có boss mà ngừng giết thì tụt. */
  private chargeFromBoss(dt: number): void {
    const boss = this.findBoss();
    if (!boss) {
      this.prey = null;
      this.idle += dt;
      if (this.idle > EXTREME.decayAfter) this.charge = Math.max(0, this.charge - EXTREME.decayPerSecond * dt);
      return;
    }
    if (boss === this.prey && boss.hitCount !== this.preyHits) this.bossHit = EXTREME.bossHitMemory;
    this.prey = boss;
    this.preyHits = boss.hitCount;
    if (this.bossHit <= 0) return;
    this.bossHit -= dt;
    this.gain(EXTREME.bossPerSecond * dt);
  }

  /** Sét "Tử": tới giờ thì phóng một tia từ người chơi. Tia bay tới quái con gần nhất, giết nó, nghỉ một chút rồi mới bay tiếp. */
  private cast(dt: number, billboard: THREE.Quaternion): void {
    const { bolts, targets, flight, pause, every } = EXTREME.death;
    this.castWait -= dt;
    if (this.hopsLeft <= 0) {
      if (this.castWait > 0 || this.casts >= bolts) return;
      const { x, z } = this.context.player.position;
      if (!this.findPrey(x, z)) return;
      this.castWait = every;
      this.hopsLeft = targets;
      this.hopWait = 0;
      this.victim = null;
      this.fromX = x;
      this.fromZ = z;
      this.context.onDeathCast(this.casts === 0);
      this.casts++;
    }
    this.hopWait -= dt;
    if (this.hopWait > 0) return;
    // Đích chết trước khi tia tới (kỹ năng khác hạ mất) thì tìm con khác.
    const isNew = !this.victim?.isAlive;
    if (isNew) {
      this.victim = this.findPrey(this.fromX, this.fromZ);
      this.flown = 0;
    }
    const victim = this.victim;
    if (!victim) {
      this.hopsLeft = 0;
      return;
    }
    this.flown = Math.min(flight, this.flown + dt);
    const progress = this.flown / flight;
    const { x, z } = victim.position;
    this.bolts.strike(this.fromX, this.fromZ, this.fromX + (x - this.fromX) * progress, this.fromZ + (z - this.fromZ) * progress, billboard, isNew);
    if (progress < 1) return;
    this.fromX = x;
    this.fromZ = z;
    this.victim = null;
    this.hopWait = pause;
    this.hopsLeft--;
    this.context.execute(victim);
  }

  /** Quái con còn đánh trúng được gần điểm đã cho nhất. Boss, tinh anh và hạng mạnh hơn không tính. */
  private findPrey(x: number, z: number): Enemy | null {
    let best: Enemy | null = null;
    let nearest: number = EXTREME.death.range ** 2;
    for (const enemy of this.context.enemies()) {
      if (!enemy.isAlive || enemy.definition.rank !== 'minion' || enemy.championId || enemy.isFinale || !enemy.isTargetable || enemy.isDropping || enemy.isRoaring) continue;
      const distance = (enemy.position.x - x) ** 2 + (enemy.position.z - z) ** 2;
      if (distance < nearest) {
        nearest = distance;
        best = enemy;
      }
    }
    return best;
  }

  /** Boss khựng một lần mỗi lần bật. Đang tung tuyệt kỹ, đã nổi giận ra đòn hoặc còn đang đáp xuống thì để dành. */
  private stagger(): void {
    if (this.hasStaggered) return;
    const boss = this.findBoss();
    if (!boss || boss.isDropping || boss.isRoaring || boss.isFrenzied) return;
    if (boss.specialPhase !== 'NONE' && (boss.special?.isUltimate === true || boss.isRaging)) return;
    boss.stun(EXTREME.stagger);
    this.hasStaggered = true;
  }

  private setState(state: ExtremeState): void {
    if (this.state === state) return;
    this.state = state;
    this.context.onChange(state, this.uses);
  }
}
