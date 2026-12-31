/**
 * @file Cực Cảnh: thanh sát ý nạp bằng hạ quái, đỡ hoàn hảo và lướt xuyên đòn; đầy thì bấm V để chạy, đánh nhanh hơn
 * trong vài giây, đòn đầu trúng boss làm nó khựng. Số liệu ở src/data/extreme.ts, hình ở `ExtremeAura`, thanh ở `BattleBar`.
 */
import type * as THREE from 'three';
import { EXTREME } from '../../data/extreme';
import type { CharacterController } from '../character/CharacterController';
import type { RunEvents } from '../core/RunEvents';
import type { Enemy } from '../entities/Enemy';
import { ExtremeAura } from '../entities/ExtremeAura';
import type { FrameContext, GameSystem } from './GameSystem';
import type { StatSheet } from './StatSheet';

export type ExtremeState = 'locked' | 'charging' | 'ready' | 'active';

export interface ExtremeContext {
  scene: THREE.Scene;
  events: RunEvents;
  player: CharacterController;
  stats: StatSheet;
  enemies: () => readonly Enemy[];
  /** Ván này có thanh sát ý: đã mở và không phải Luyện tập hay Tâm ma. */
  isUnlocked: () => boolean;
  onChange: (state: ExtremeState) => void;
}

export class ExtremeSystem implements GameSystem {
  /** 0..1: đang nạp thì là phần đã nạp, đang bật thì là phần thời gian còn lại. */
  charge = 0;
  state: ExtremeState = 'locked';
  private readonly aura: ExtremeAura;
  private idle = 0;
  private remaining = 0;
  /** Boss đang chờ ăn cú khựng, và số đòn nó đã trúng ở frame trước. */
  private prey: Enemy | null = null;
  private preyHits = 0;
  private hasStaggered = false;

  constructor(private readonly context: ExtremeContext) {
    this.aura = new ExtremeAura(context.scene);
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
    this.remaining = EXTREME.duration;
    this.hasStaggered = false;
    this.prey = null;
    player.haste = 1 + EXTREME.haste;
    stats.set('extreme', [
      { stat: 'moveSpeed', add: EXTREME.haste, from: 'extreme' },
      { stat: 'cooldown', multiply: 1 / (1 + EXTREME.haste), from: 'extreme' },
    ]);
    player.refreshModifiers();
    this.setState('active');
    return true;
  }

  /** Đầy thanh ngay, cho Phòng thử. */
  fill(): void {
    this.charge = 1;
    this.setState('ready');
  }

  update(dt: number, { isRunning, canFight, billboard }: FrameContext): void {
    if (!isRunning || !this.context.isUnlocked()) {
      if (this.state !== 'locked') this.reset();
      return;
    }
    if (this.state === 'locked') this.setState('charging');
    if (this.state === 'active') {
      this.remaining -= dt;
      this.charge = Math.max(0, this.remaining / EXTREME.duration);
      if (this.remaining <= 0 || !canFight) {
        this.end();
        return;
      }
      this.stagger();
      this.aura.update(dt, this.context.player.position, billboard);
    } else if (this.state === 'charging' && !this.findBoss()) {
      this.idle += dt;
      if (this.idle > EXTREME.decayAfter) this.charge = Math.max(0, this.charge - EXTREME.decayPerSecond * dt);
    }
  }

  reset(): void {
    if (this.state === 'active') this.end();
    this.charge = this.idle = this.remaining = 0;
    this.prey = null;
    this.setState('locked');
  }

  dispose(): void {
    this.aura.dispose();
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
    stats.set('extreme', []);
    player.refreshModifiers();
    this.aura.hide();
    this.charge = this.remaining = this.idle = 0;
    this.prey = null;
    this.setState('charging');
  }

  /** Boss vừa trúng đòn trong lúc Cực Cảnh thì khựng, mỗi lần bật một lần. Đang tung tuyệt kỹ hoặc đã nổi giận ra đòn thì để dành. */
  private stagger(): void {
    if (this.hasStaggered) return;
    const boss = this.findBoss();
    if (boss !== this.prey) {
      this.prey = boss;
      this.preyHits = boss?.hitCount ?? 0;
      return;
    }
    if (!boss) return;
    const isHit = boss.hitCount !== this.preyHits;
    this.preyHits = boss.hitCount;
    const isBusy = boss.specialPhase !== 'NONE' && (boss.special?.isUltimate === true || boss.isRaging);
    if (!isHit || isBusy || boss.isFrenzied) return;
    boss.stun(EXTREME.stagger);
    this.hasStaggered = true;
  }

  private setState(state: ExtremeState): void {
    if (this.state === state) return;
    this.state = state;
    this.context.onChange(state);
  }
}
