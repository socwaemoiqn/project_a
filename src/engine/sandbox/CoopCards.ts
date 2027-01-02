/**
 * @file Lên cấp, rương, Cơ Duyên và kỹ năng thường của trận chơi chung. XP dùng chung nên hai người lên cấp cùng lúc; mỗi người tự
 * chọn thẻ của mình và mở rương của mình, trận đứng cho tới khi cả hai xong hoặc hết giờ. Chỉ số, cấp kỹ năng và kỹ năng đang chạy của bạn
 * chơi giữ ở đây. Mọi thay đổi chạy trong nhịp chung (`SandboxEngine.stepCoop`) nên hai máy giống nhau.
 */
import { COOP } from '../../data/coop';
import { SPECIAL_SLOT_LEVELS, type SkillId, type SpecialLoadout } from '../../data/skills';
import type { UpgradeChoice } from '../../data/upgrades';
import { CO_DUYEN, type BoonId } from '../../data/boons';
import { CHEST_TIERS, rollChestTier } from '../../data/chests';
import type { BoonSystem } from '../systems/BoonSystem';
import { createRandom, gameRandom, type SeededRandom } from '../core/gameRandom';
import type { RunEvents } from '../core/RunEvents';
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
export const CHEST_PICK = -3;

/** Bộ mang vào trận của một người, trao đổi lúc bắt tay. */
export interface CoopBag {
  bag: readonly SkillId[];
  loadout: SpecialLoadout;
  slots: number;
  /** Bậc tiến hóa của các chiêu trong ô lưu của người này. */
  evolved: Readonly<Partial<Record<string, number>>>;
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
  /** Cơ Duyên của người chơi ở máy này, và phần đánh của thẻ: chỉ chạy khi người đó còn đứng. */
  boons: BoonSystem;
  gifts: readonly GameSystem[];
  /** Hồi máu khi bỏ qua thẻ, và khi mở rương mà không còn gì để nâng. */
  skipHeal: number;
  maxedHeal: number;
  events: RunEvents;
  /** Máy này vừa mở hoặc đóng bảng rương của mình: tiếng và nhạc. */
  onChest(isOpen: boolean): void;
  /** Chỉ số hoặc cấp của ai đó vừa đổi. */
  changed(player: CharacterController): void;
}

interface Seat {
  player: CharacterController;
  upgrades: UpgradeSystem;
  skills: SkillSystem;
  arts: readonly GameSystem[];
  boons: BoonSystem;
  gifts: readonly GameSystem[];
  /** Bảng đang chờ người này: chọn thẻ lên cấp, chọn Cơ Duyên, hoặc xem rương. */
  panel: 'card' | 'boon' | 'chest' | null;
  /** Rương đã nhặt mà chưa mở. */
  chests: number;
  /** Số bảng đã đưa cho người này, giống nhau ở hai máy. */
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
  private chestTurn = 0;
  private boonTurn = 0;
  /** Dãy may rủi riêng của thẻ Cơ Duyên từng người. */
  private procs: SeededRandom[] = [];

  constructor(private readonly context: CoopCardsContext) {
    // Một người chạm vào rương thì cả hai cùng có thưởng. Ngoài trận chung thì không có chỗ ngồi nào.
    context.events.on('chest:collected', () => {
      for (const seat of this.seats) seat.chests++;
    });
  }

  /** Trận đang đứng chờ chọn thẻ. */
  get isChoosing(): boolean {
    return this.seats.some(({ panel }) => panel);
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
    const { upgrades, partnerUpgrades, skills, arts, boons, gifts } = this.context;
    this.side = side;
    const partner = this.context.partner();
    this.seats = members.map((player, i) => {
      const seat = i === side
        ? { player, upgrades, skills, arts, boons, gifts, panel: null, chests: 0, turn: 0 }
        : { player, upgrades: partnerUpgrades, skills: partner.skills, arts: partner.arts, boons: partner.boons, gifts: partner.gifts, panel: null, chests: 0, turn: 0 };
      if (i !== side) {
        seat.upgrades.reset();
        for (const system of [...seat.arts, ...seat.gifts]) system.reset();
      }
      // Hai máy phải bốc ra cùng một bộ thẻ: mọi thứ riêng của ô lưu đều theo bộ đã trao đổi.
      seat.upgrades.bag = bags[i].bag;
      seat.upgrades.slots = bags[i].slots;
      seat.upgrades.loadout = bags[i].loadout;
      seat.upgrades.slotLevels = SPECIAL_SLOT_LEVELS;
      seat.upgrades.bonusRerolls = 0;
      return seat;
    });
    this.procs = [createRandom(1), createRandom(2)];
  }

  /** Bạn chơi đã rời: bỏ phần của họ, người còn lại giữ nguyên cấp, thẻ và lượt chọn. */
  abandon(): void {
    const partner = this.seats[1 - this.side];
    if (!partner) return;
    partner.skills.reset();
    partner.skills.object.visible = false;
    for (const system of [...partner.arts, ...partner.gifts]) system.reset();
    this.seats = [this.seats[this.side]];
    this.side = 0;
    if (!this.isChoosing) this.ticksLeft = 0;
  }

  /** Dọn khi rời trận chung. */
  end(): void {
    if (this.seats.length > 0) {
      this.context.bus.emit('levelup:change', null);
      this.context.bus.emit('boon:change', null);
      this.closeChest();
    }
    // Dọn chiêu còn đang bay của cả hai người.
    for (const { skills, arts, gifts } of this.seats) {
      skills.reset();
      for (const system of [...arts, ...gifts]) system.reset();
    }
    this.seats = [];
    this.ticksLeft = 0;
  }

  /** Bảng đang mở ở máy này. */
  get panel(): Seat['panel'] {
    return this.seats[this.side]?.panel ?? null;
  }

  /** Một nhịp của kỹ năng thường và chiêu. `focus` đặt người đang ra đòn, để sát thương tính theo chỉ số của họ. */
  updateSkills(dt: number, frame: FrameContext, focus: (player: CharacterController) => void): void {
    for (const { player, skills, arts, gifts } of this.seats) {
      focus(player);
      // Gục thì kỹ năng thường dừng, chiêu đã tung vẫn chạy nốt.
      skills.object.visible = !player.isDead;
      if (!player.isDead) skills.update(dt, frame);
      for (const art of arts) art.update(dt, frame);
      if (!player.isDead) for (const gift of gifts) gift.update(dt, frame);
    }
  }

  /** Dãy may rủi của một người, để thẻ của họ bốc giống nhau ở hai máy. */
  randomFor(player: CharacterController): number {
    return this.procs[this.seats.findIndex((seat) => seat.player === player)]?.next() ?? gameRandom();
  }

  /** Sau một nhịp: có người đang chờ thẻ hoặc rương thì mở bảng cho cả hai. */
  open(): void {
    if (this.isChoosing) return;
    const isDue = this.seats.some(({ upgrades, player }) => upgrades.isDue && !player.isDead);
    // Hai người cùng gặp hoặc cùng không: một lần may rủi dùng chung cho mốc này.
    let roll: number | null = null;
    const draw = (): number => (roll ??= gameRandom());
    for (const { boons } of this.seats) boons.checkDue(draw);
    let isOpen = false;
    this.seats.forEach((seat, i) => {
      // Người đã gục thì thẻ và rương vẫn còn đó, chờ được cứu dậy.
      if (seat.player.isDead) return;
      this.next(seat, i, isDue);
      isOpen ||= seat.panel !== null;
    });
    if (isOpen) this.ticksLeft = this.chooseTicks;
  }

  /** Một nhịp đứng chờ: nhận lựa chọn của hai người, hết giờ thì lấy thẻ đầu và đóng rương. */
  choose(picks: readonly (CardPick | null)[]): void {
    const isTimeUp = --this.ticksLeft <= 0;
    this.seats.forEach((seat, i) => {
      if (!seat.panel) return;
      const pick = picks[i];
      const { turn } = seat;
      if (pick && pick.turn === seat.turn) this.apply(seat, i, pick.index);
      // Bảng mới (còn thẻ hoặc rương chờ) được tính giờ lại bên dưới.
      if (isTimeUp && seat.panel && seat.turn === turn) this.apply(seat, i, seat.panel === 'chest' ? CHEST_PICK : 0);
    });
    if (!this.isChoosing) this.ticksLeft = 0;
    else if (this.ticksLeft <= 0) this.ticksLeft = this.chooseTicks;
  }

  private get chooseTicks(): number {
    return Math.round(COOP.chooseSeconds / COOP.step);
  }

  private apply(seat: Seat, index: number, pick: number): void {
    const { upgrades, player } = seat;
    if (seat.panel === 'chest') {
      if (pick === CHEST_PICK) this.next(seat, index, true);
      return;
    }
    if (seat.panel === 'boon') {
      if (pick === REROLL_PICK) {
        const offer = seat.boons.reroll();
        if (offer) this.showBoons(seat, index, offer);
      } else if (seat.boons.choose(pick)) {
        player.refreshModifiers();
        this.context.changed(player);
        this.next(seat, index, true);
      }
      return;
    }
    if (pick === REROLL_PICK) {
      const choices = upgrades.reroll();
      if (choices) this.showCards(seat, index, choices);
      return;
    }
    if (pick === SKIP_PICK) {
      if (!upgrades.skip()) return;
      player.heal(this.context.skipHeal);
    } else if (!upgrades.choose(pick)) return;
    player.refreshModifiers();
    this.context.changed(player);
    this.next(seat, index, true);
  }

  /** Bảng kế của một người: thẻ còn chờ, rồi tới rương; hết thì đóng. */
  private next(seat: Seat, index: number, areCardsDue: boolean): void {
    // Thứ tự như chơi một mình: Cơ Duyên, thẻ lên cấp, rồi rương.
    if (seat.boons.isPending) {
      const offer = seat.boons.roll();
      if (offer.length > 0) {
        this.showBoons(seat, index, offer);
        return;
      }
    }
    if (areCardsDue && seat.upgrades.hasPending) {
      const choices = seat.upgrades.roll();
      if (choices.length > 0) {
        this.showCards(seat, index, choices);
        return;
      }
    }
    if (seat.chests > 0) {
      this.openChest(seat, index);
      return;
    }
    this.close(seat, index);
  }

  private close(seat: Seat, index: number): void {
    const { panel } = seat;
    seat.panel = null;
    if (index !== this.side) return;
    if (panel === 'chest') this.closeChest();
    else this.context.bus.emit(panel === 'boon' ? 'boon:change' : 'levelup:change', null);
  }

  /** Đưa bộ thẻ cho một người. Máy của họ thì mở bảng. */
  private showCards(seat: Seat, index: number, choices: readonly UpgradeChoice[]): void {
    if (seat.panel && seat.panel !== 'card') this.close(seat, index);
    seat.panel = 'card';
    seat.turn++;
    if (index !== this.side) return;
    const { level, rerollsLeft, canReroll, skipsLeft, pendingCount, statReport } = seat.upgrades;
    this.context.bus.emit('levelup:change', {
      level, turn: ++this.localTurn, choices, rerolls: rerollsLeft, canReroll, skips: skipsLeft, unlocked: [],
      remaining: pendingCount - 1, stats: statReport,
    });
  }

  private showBoons(seat: Seat, index: number, choices: readonly BoonId[]): void {
    if (seat.panel && seat.panel !== 'boon') this.close(seat, index);
    seat.panel = 'boon';
    seat.turn++;
    if (index !== this.side) return;
    const { turn: step, taken, rerollsLeft, canReroll } = seat.boons;
    this.context.bus.emit('boon:change', {
      turn: ++this.boonTurn, step, total: CO_DUYEN.at.length, choices, taken: [...taken], rerolls: rerollsLeft, canReroll,
      stats: seat.upgrades.statReport,
    });
  }

  /** Phần thưởng nhận ngay lúc mở; bảng chỉ chạy hiệu ứng, như lúc chơi một mình. */
  private openChest(seat: Seat, index: number): void {
    const { upgrades, player } = seat;
    const isLocal = index === this.side;
    if (seat.panel) this.close(seat, index);
    seat.chests--;
    const tier = rollChestTier(gameRandom());
    const stats = upgrades.statReport;
    const { rewards, candidates } = upgrades.grant(CHEST_TIERS[tier].upgrades);
    player.refreshModifiers();
    if (rewards.length === 0) player.heal(this.context.maxedHeal);
    this.context.changed(player);
    seat.panel = 'chest';
    seat.turn++;
    if (!isLocal) return;
    this.context.onChest(true);
    this.context.bus.emit('chest:change', { turn: ++this.chestTurn, tier, rewards, candidates, stats });
  }

  private closeChest(): void {
    this.context.bus.emit('chest:change', null);
    this.context.onChest(false);
  }
}
