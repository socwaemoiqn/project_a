/**
 * @file Tuyệt kỹ tối thượng của quái: sau tiếng gầm thì tung liên tục các đòn ngẫu nhiên, cho chồng lên nhau, rồi kiệt sức.
 * Số liệu ở `frenzy` trong `phases` của enemies.json. Mỗi đòn chạy trong một `AttackSlot`, do một cái bóng (`Enemy.echo`) tung ra.
 */
import type { EnemyFrenzy, EnemySpecial } from '../../data/enemies';
import type { ObjectPool } from '../core/ObjectPool';
import { Enemy } from '../entities/Enemy';
import { createSlots, type AttackSlot } from './AttackSlot';
import type { SpecialContext } from './enemySpecials';
import type { GameSystem } from './GameSystem';

export interface FrenzyContext extends SpecialContext {
  enemies: ObjectPool<Enemy>;
}

/** Số đòn chồng lên nhau tối đa. Hết chỗ thì bỏ nhịp đó. */
const MAX_CASTS = 8;
/** Số cú lao tối đa trong một lượt tuyệt kỹ. */
const MAX_CHARGES = 2;
/** Số vùng cảnh báo tạo sẵn, đủ cho ba lượt `barrage` chồng nhau. */
const IDLE_WARNINGS = 16;

/** Mỗi lúc chỉ một con tung tuyệt kỹ, con khác phải chờ. Gọi sau `SpawnSystem.update`. */
export class FrenzySystem implements GameSystem {
  private readonly slots: readonly AttackSlot[];
  private readonly echoes: readonly Enemy[] = Array.from({ length: MAX_CASTS }, () => new Enemy());
  private caster: Enemy | null = null;
  /** `Enemy.life` của con đang tung, vì object trong pool có thể đã thành con khác. */
  private casterLife = 0;
  private frenzy: EnemyFrenzy | null = null;
  /** Sát thương của con đó trước khi tung tuyệt kỹ. */
  private damageScale = 1;
  private time = 0;
  private casts = 0;
  private previous: EnemySpecial | null = null;
  private charges = 0;

  constructor(private readonly context: FrenzyContext) {
    this.slots = createSlots(context.vfx, MAX_CASTS, IDLE_WARNINGS);
  }

  /** Đang có tuyệt kỹ, kể cả các đòn cuối còn dang dở. Lúc đó không thứ gì khác được phủ sàn. */
  get isActive(): boolean {
    return this.caster !== null;
  }

  reset(): void {
    this.caster = this.frenzy = null;
    for (const slot of this.slots) slot.release();
  }

  update(dt: number): void {
    // Tụt tới mốc máu kế khi lượt này chưa xong: bỏ dở, chờ gầm xong rồi tung lượt mới.
    if (this.caster?.isAlive && this.caster.life === this.casterLife && this.caster.pendingFrenzy) {
      this.recover(this.caster);
      this.reset();
    }
    if (!this.caster) this.begin();
    const { caster, frenzy } = this;
    if (!caster || !frenzy) return;
    if (!caster.isAlive || caster.life !== this.casterLife) {
      this.reset();
      return;
    }
    for (const slot of this.slots) slot.advance(dt, this.context);
    this.time += dt;
    if (this.time < frenzy.duration) {
      if (this.time >= this.casts * frenzy.beat) this.cast(caster);
      return;
    }
    // Cú lao cuối còn đang chạy thì chờ nó xong rồi mới kiệt sức.
    if (caster.specialPhase !== 'NONE') return;
    this.recover(caster);
    // Đòn cuối kết thúc rồi mới bắt đầu đếm, để người chơi luôn có trọn thời gian phản công.
    caster.stun(frenzy.rest);
    if (this.slots.every(({ enemy }) => !enemy)) this.reset();
  }

  /** Trả con quái về trạng thái trước tuyệt kỹ. */
  private recover(caster: Enemy): void {
    caster.isFrenzied = false;
    caster.damageScale = this.damageScale;
  }

  private begin(): void {
    const caster = this.context.enemies.active.find((enemy) => enemy.pendingFrenzy && enemy.isAlive && !enemy.isRoaring);
    if (!caster) return;
    this.caster = caster;
    this.casterLife = caster.life;
    this.frenzy = caster.pendingFrenzy;
    this.damageScale = caster.damageScale;
    caster.damageScale *= this.frenzy?.damage ?? 1;
    caster.pendingFrenzy = null;
    caster.isFrenzied = true;
    this.time = this.casts = 0;
    this.previous = null;
    this.charges = 0;
  }

  /** Tung một đòn ngẫu nhiên, khác đòn vừa rồi. Cú lao phải do chính con quái thực hiện, nên cú trước xong mới có cú sau. */
  private cast(caster: Enemy): void {
    this.casts++;
    const index = this.slots.findIndex(({ enemy }) => !enemy);
    if (index < 0) return;
    const canCharge = this.charges < MAX_CHARGES && caster.specialPhase === 'NONE';
    const usable = caster.specialList.filter(({ kind }) => kind !== 'pounce' || canCharge);
    const fresh = usable.filter((special) => special !== this.previous);
    const choices = fresh.length > 0 ? fresh : usable;
    if (choices.length === 0) return;
    const special = choices[Math.floor(Math.random() * choices.length)];
    this.previous = special;
    const slot = this.slots[index];
    if (special.kind === 'pounce') {
      this.charges++;
      caster.selectSpecial(special);
      slot.start(caster, this.context);
      return;
    }
    const echo = this.echoes[index];
    echo.echo(caster, special);
    slot.start(echo, this.context, caster);
  }
}
