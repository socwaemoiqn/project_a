/**
 * @file Lớp gốc của mọi kiểu chiêu trong `SpellSystem`: vùng ngắm lúc vận, đếm nhịp gây sát thương và thời gian tan của hình.
 * Lớp con (`ConeBehavior`, `EruptionBehavior`, `PointBehavior`) chỉ lo vùng trúng đòn và hình vẽ. Số liệu ở src/data/spells.ts.
 */
import * as THREE from 'three';
import type { SpellDefinition, SpellId } from '../../../data/spells';
import type { CharacterController } from '../../character/CharacterController';
import type { RunEvents } from '../../core/RunEvents';
import type { ArenaBuilder } from '../../sandbox/ArenaBuilder';
import type { SkyMood } from '../../sandbox/SkyMood';
import { Telegraph, type VFXManager } from '../../sandbox/VFXManager';
import type { SkillCombat } from '../CombatSystem';

export interface SpellContext {
  player: Pick<CharacterController, 'position' | 'aimOf' | 'aimSpot'> & { readonly animator: Pick<CharacterController['animator'], 'castKind' | 'channel'> };
  arena: ArenaBuilder;
  vfx: VFXManager;
  combat: SkillCombat;
  events: RunEvents;
  sky: Pick<SkyMood, 'setDusk'>;
  /** Bậc tiến hóa của chiêu bằng Mảnh công pháp, 0 là bản gốc. */
  tierOf(id: SpellId): number;
  /** Một nhịp của chiêu, hoặc cú nổ cuối, vừa bắt đầu: phát tiếng và rung. */
  onPulse(cue: Pick<SpellDefinition, 'sound' | 'shake'>): void;
}

/** Độ đậm của vùng ngắm. Phải mờ hơn hẳn cảnh báo đòn của quái. */
const AIM_STRENGTH = 0.32;

/** Vùng ngắm hiện lúc vận chiêu. */
export interface AimZone {
  readonly mesh: THREE.Object3D;
  setProgress(progress: number): void;
  hide(): void;
}

export const createAimZone = (color: number): Telegraph => new Telegraph(color, false, AIM_STRENGTH);

export abstract class SpellBehavior<S extends SpellDefinition = SpellDefinition, Z extends AimZone = AimZone> {
  readonly group = new THREE.Group();
  protected aimX = 1;
  protected aimZ = 0;
  protected power = 1;
  private pulsesLeft = 0;
  private wait = 0;
  /** Hình còn hiện chừng này giây. 0 là chiêu đang nghỉ. */
  private life = 0;

  /** @param afterglow hình còn lại chừng này giây sau nhịp cuối */
  constructor(
    protected readonly id: SpellId, protected readonly spell: S, protected readonly context: SpellContext,
    readonly aimZone: Z, private readonly afterglow: number,
  ) {
    this.group.name = id;
    this.group.visible = false;
  }

  cast(aimX: number, aimZ: number, power: number): void {
    const { pulses, interval, delay = 0 } = this.spell;
    this.reset();
    this.aimX = aimX;
    this.aimZ = aimZ;
    this.power = power;
    this.pulsesLeft = pulses;
    this.wait = delay;
    this.life = delay + (pulses - 1) * interval + this.afterglow;
    this.group.visible = true;
    this.begin();
  }

  /** @param channel phần đã vận xong, 0..1; 0 là không vận chiêu này */
  aim(channel: number): void {
    if (channel <= 0) {
      this.aimZone.hide();
      return;
    }
    this.showAim();
    this.aimZone.setProgress(channel);
  }

  update(dt: number): void {
    if (this.life <= 0) return;
    this.wait -= dt;
    while (this.pulsesLeft > 0 && this.wait <= 0) {
      this.wait += this.spell.interval;
      const index = this.spell.pulses - this.pulsesLeft;
      // Trừ trước khi đánh: đòn có thể hạ boss và kết thúc ván, lúc đó `reset` đã cất chiêu.
      this.pulsesLeft--;
      this.context.onPulse(this.spell);
      this.pulse(index);
    }
    if (this.life <= 0) return;
    this.life -= dt;
    if (this.life <= 0) this.reset();
    else this.draw(dt);
  }

  reset(): void {
    this.pulsesLeft = this.wait = this.life = 0;
    this.group.visible = false;
    this.aimZone.hide();
    this.clear();
  }

  /** Đặt `aimZone` vào đúng vùng sẽ trúng đòn nếu tung ra lúc này. */
  protected abstract showAim(): void;
  /** Vừa tung chiêu, trước nhịp đầu. */
  protected abstract begin(): void;
  /** Gây sát thương và khởi động hình của một nhịp. Hình phải đặt trước, sát thương gọi sau cùng. */
  protected abstract pulse(index: number): void;
  protected abstract draw(dt: number): void;
  /** Bỏ mọi hình đang vẽ. */
  protected abstract clear(): void;
}
