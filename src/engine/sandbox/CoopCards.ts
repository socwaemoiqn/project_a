/**
 * @file Lên cấp và kỹ năng thường của trận chơi chung. XP dùng chung nên hai người lên cấp cùng lúc; mỗi người tự chọn
 * thẻ của mình, trận đứng cho tới khi cả hai chọn xong hoặc hết giờ. Chỉ số, cấp kỹ năng và kỹ năng đang chạy của bạn
 * chơi giữ ở đây. Mọi thay đổi chạy trong nhịp chung (`SandboxEngine.stepCoop`) nên hai máy giống nhau.
 */
import { COOP } from '../../data/coop';
import { SPECIAL_SLOT_LEVELS, type SkillId, type SpecialLoadout } from '../../data/skills';
import type { UpgradeChoice } from '../../data/upgrades';
import type { CharacterController } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { CardPick } from '../core/TickIntent';
import type { FrameContext, GameSystem } from '../systems/GameSystem';
import type { CoopPartner } from './CoopPartner';
import type { SkillSystem } from '../systems/SkillSystem';
import type { StatSheet } from '../systems/StatSheet';
import type { UpgradeSystem } from '../systems/UpgradeSystem';

/** Thẻ đặc biệt của `CardPick.index`: bỏ qua và đổi thẻ. */
export const SKIP_PICK = -1;
export const REROLL_PICK = -2;

/** Bộ mang vào trận của một người, trao đổi lúc bắt tay. */
export interface CoopBag {
  bag: readonly SkillId[];
  loadout: SpecialLoadout;
  slots: number;
}

export interface CoopCardsContext {
  bus: EventBus;
  /** Của người chơi ở máy này. */
  upgrades: UpgradeSystem;
  /** Của bạn chơi. */
  partnerUpgrades: UpgradeSystem;
  partnerStats: StatSheet;
  /** Kỹ năng và chiêu của người chơi ở máy này. */
  skills: SkillSystem;
  arts: readonly GameSystem[];
  partner(): CoopPartner;
  /** Hồi máu khi bỏ qua thẻ. */
  skipHeal: number;
  /** Chỉ số hoặc cấp của ai đó vừa đổi. */
  changed(player: CharacterController): void;
}

interface Seat {
  player: CharacterController;
  upgrades: UpgradeSystem;
  skills: SkillSystem;
  arts: readonly GameSystem[];
  /** Các thẻ đang chờ người này chọn. */
  offer: readonly UpgradeChoice[] | null;
  /** Số bộ thẻ đã đưa cho người này, giống nhau ở hai máy. */
  turn: number;
}

export class CoopCards {
  /** Hai người theo thứ tự chung của hai máy. */
  private seats: Seat[] = [];
  private side = 0;
  /** Số nhịp còn lại để chọn, 0 là không ai đang chọn. */
  private ticksLeft = 0;
  /** Số lượt bốc của máy này, để bảng thẻ biết là bộ mới. */
  private localTurn = 0;

  constructor(private readonly context: CoopCardsContext) {}

  /** Trận đang đứng chờ chọn thẻ. */
  get isChoosing(): boolean {
    return this.seats.some(({ offer }) => offer);
  }

  /** Lượt bốc đang mở của người ở máy này, để nút bấm của lượt cũ không chọn nhầm thẻ mới. */
  get currentTurn(): number {
    return this.seats[this.side]?.turn ?? 0;
  }

  /** Giây còn lại để chọn, làm tròn lên; 0 là không ai đang chọn. */
  get secondsLeft(): number {
    return Math.ceil(this.ticksLeft * COOP.step);
  }

  /** Bắt đầu trận. `members` theo thứ tự chung, `side` là chỗ của máy này. */
  begin(members: readonly CharacterController[], side: number, bags: readonly [CoopBag, CoopBag]): void {
    this.end();
    const { upgrades, partnerUpgrades, skills, arts } = this.context;
    this.side = side;
    const partner = this.context.partner();
    this.seats = members.map((player, i) => {
      const seat = i === side
        ? { player, upgrades, skills, arts, offer: null, turn: 0 }
        : { player, upgrades: partnerUpgrades, skills: partner.skills, arts: partner.arts, offer: null, turn: 0 };
      if (i !== side) seat.upgrades.reset();
      // Hai máy phải bốc ra cùng một bộ thẻ: mọi thứ riêng của ô lưu đều theo bộ đã trao đổi.
      seat.upgrades.bag = bags[i].bag;
      seat.upgrades.slots = bags[i].slots;
      seat.upgrades.loadout = bags[i].loadout;
      seat.upgrades.slotLevels = SPECIAL_SLOT_LEVELS;
      seat.upgrades.bonusRerolls = 0;
      seat.upgrades.hasPacts = false;
      return seat;
    });
  }

  /** Bạn chơi đã rời: bỏ phần của họ, người còn lại giữ nguyên cấp, thẻ và lượt chọn. */
  abandon(): void {
    const partner = this.seats[1 - this.side];
    if (!partner) return;
    partner.skills.reset();
    partner.skills.object.visible = false;
    for (const art of partner.arts) art.reset();
    this.seats = [this.seats[this.side]];
    this.side = 0;
    if (!this.isChoosing) this.ticksLeft = 0;
  }

  /** Dọn khi rời trận chung. */
  end(): void {
    if (this.seats.length > 0) this.context.bus.emit('levelup:change', null);
    // Dọn chiêu còn đang bay của cả hai người.
    for (const { skills, arts } of this.seats) {
      skills.reset();
      for (const art of arts) art.reset();
    }
    this.context.upgrades.hasPacts = true;
    this.seats = [];
    this.ticksLeft = 0;
  }

  /** Một nhịp của kỹ năng thường và chiêu. `focus` đặt người đang ra đòn, để sát thương tính theo chỉ số của họ. */
  updateSkills(dt: number, frame: FrameContext, focus: (player: CharacterController) => void): void {
    for (const { player, skills, arts } of this.seats) {
      focus(player);
      // Gục thì kỹ năng thường dừng, chiêu đã tung vẫn chạy nốt.
      skills.object.visible = !player.isDead;
      if (!player.isDead) skills.update(dt, frame);
      for (const art of arts) art.update(dt, frame);
    }
  }

  /** Sau một nhịp: có người đang chờ thẻ thì bốc cho cả hai. */
  open(): void {
    if (this.isChoosing || !this.seats.some(({ upgrades, player }) => upgrades.isDue && !player.isDead)) return;
    let isOpen = false;
    this.seats.forEach((seat, i) => {
      // Người đã gục thì thẻ vẫn còn đó, chờ được cứu dậy.
      if (seat.player.isDead || !seat.upgrades.hasPending) return;
      this.offer(seat, i, seat.upgrades.roll());
      isOpen ||= seat.offer !== null;
    });
    if (isOpen) this.ticksLeft = Math.round(COOP.chooseSeconds / COOP.step);
  }

  /** Một nhịp đứng chờ: nhận lựa chọn của hai người, hết giờ thì lấy thẻ đầu. */
  choose(picks: readonly (CardPick | null)[]): void {
    const isTimeUp = --this.ticksLeft <= 0;
    this.seats.forEach((seat, i) => {
      if (!seat.offer) return;
      const pick = picks[i];
      if (pick && pick.turn === seat.turn) this.apply(seat, i, pick.index);
      // Lượt chọn mới (còn thẻ chờ) được tính giờ lại bên dưới.
      if (isTimeUp && seat.offer) this.apply(seat, i, 0);
    });
    if (!this.isChoosing) this.ticksLeft = 0;
    else if (this.ticksLeft <= 0) this.ticksLeft = Math.round(COOP.chooseSeconds / COOP.step);
  }

  private apply(seat: Seat, index: number, pick: number): void {
    const { upgrades, player } = seat;
    if (pick === REROLL_PICK) {
      const choices = upgrades.reroll();
      if (choices) this.offer(seat, index, choices);
      return;
    }
    if (pick === SKIP_PICK) {
      if (!upgrades.skip()) return;
      player.heal(this.context.skipHeal);
    } else if (!upgrades.choose(pick)) return;
    player.refreshModifiers();
    this.context.changed(player);
    if (upgrades.hasPending) this.offer(seat, index, upgrades.roll());
    else this.offer(seat, index, []);
  }

  /** Đưa bộ thẻ cho một người; rỗng là người đó đã xong. Máy của họ thì mở hoặc đóng bảng. */
  private offer(seat: Seat, index: number, choices: readonly UpgradeChoice[]): void {
    seat.offer = choices.length > 0 ? choices : null;
    if (seat.offer) seat.turn++;
    if (index !== this.side) return;
    const { bus } = this.context;
    if (!seat.offer) {
      bus.emit('levelup:change', null);
      return;
    }
    const { level, rerollsLeft, canReroll, skipsLeft, pendingCount, statReport } = seat.upgrades;
    bus.emit('levelup:change', {
      level, turn: ++this.localTurn, choices: seat.offer, rerolls: rerollsLeft, canReroll, skips: skipsLeft, unlocked: [],
      remaining: pendingCount - 1, stats: statReport,
    });
  }
}
