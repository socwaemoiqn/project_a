/**
 * @file Đan uống trong trận (phím 1, 2, 3): giữ ba ô đã mang, hồi máu hoặc bật buff có giờ, và gỡ buff khi hết giờ hay hết trận.
 * `SandboxEngine` nạp ô lúc vào ván và gọi `use` theo `cmd:elixir`; HUD nghe `elixir:change`. Số liệu ở `PILLS` trong src/data/alchemy.ts.
 */
import { PILLS, type PillId } from '../../data/alchemy';
import type { CharacterController } from '../character/CharacterController';
import type { EventBus } from '../core/EventBus';
import type { RunEvents } from '../core/RunEvents';
import type { FrameContext, GameSystem } from './GameSystem';
import type { StatSheet } from './StatSheet';

/** Đan hồi ngay không có buff: thẻ trạng thái của nó đứng lại chừng này giây. */
const HEAL_NOTICE = 3;

interface ElixirContext {
  bus: EventBus;
  events: RunEvents;
  player: CharacterController;
  stats: StatSheet;
}

interface Slot {
  id: PillId;
  isUsed: boolean;
  /** Giây buff còn lại. */
  left: number;
}

export class ElixirSystem implements GameSystem {
  private slots: (Slot | null)[] = [];
  /** Linh lực tối đa trước khi Tĩnh Tâm Đan nâng; null là đang không nâng. */
  private baseSpirit: number | null = null;

  constructor(private readonly context: ElixirContext) {
    context.events.on('run:ended', () => this.clearBuffs());
  }

  /** Số viên đã uống trong ván này, cho thử thách. */
  get usedCount(): number {
    return this.slots.filter((slot) => slot?.isUsed).length;
  }

  /** Nạp đan mang vào ván, gọi sau khi các hệ thống đã `reset`. */
  load(ids: readonly (PillId | null)[]): void {
    this.slots = ids.map((id) => (id ? { id, isUsed: false, left: 0 } : null));
    this.emit();
  }

  /** Uống viên ở ô `index`. Trả về mã đan nếu dùng được, để nơi gọi trừ trong ô lưu. */
  use(index: number): PillId | null {
    const slot = this.slots[index];
    const { player } = this.context;
    if (!slot || slot.isUsed || player.isDead) return null;
    const { heal, seconds, spiritCap } = PILLS[slot.id].use!;
    // Máu đầy hoặc đang bị chặn hồi thì giữ lại viên.
    if (heal !== undefined && player.heal(heal) === 0) return null;
    slot.isUsed = true;
    slot.left = seconds ?? HEAL_NOTICE;
    if (spiritCap) {
      this.baseSpirit = player.baseMaxSpirit;
      player.setMaxSpirit(this.baseSpirit * (1 + spiritCap));
    }
    this.applyStats();
    this.emit();
    return slot.id;
  }

  update(dt: number, { isRunning }: FrameContext): void {
    if (!isRunning) return;
    let isOver = false;
    let isTicked = false;
    for (const slot of this.slots) {
      if (!slot || slot.left <= 0) continue;
      const before = Math.ceil(slot.left);
      slot.left = Math.max(0, slot.left - dt);
      isTicked ||= Math.ceil(slot.left) !== before;
      if (slot.left > 0) continue;
      isOver = true;
      if (PILLS[slot.id].use!.spiritCap) this.restoreSpirit();
    }
    if (isOver) this.applyStats();
    // HUD chỉ ghi số giây tròn, nên chỉ phát khi số đó đổi.
    if (isTicked) this.emit();
  }

  reset(): void {
    this.clearBuffs();
    this.slots = [];
    this.emit();
  }

  private clearBuffs(): void {
    for (const slot of this.slots) if (slot) slot.left = 0;
    this.restoreSpirit();
    this.applyStats();
    this.emit();
  }

  private restoreSpirit(): void {
    if (this.baseSpirit === null) return;
    this.context.player.setMaxSpirit(this.baseSpirit);
    this.baseSpirit = null;
  }

  private applyStats(): void {
    const { stats, player } = this.context;
    stats.set('elixir', this.slots.flatMap((slot) => (slot && slot.left > 0 ? (PILLS[slot.id].use!.stats ?? []).map((line) => ({ ...line, from: 'elixir' as const })) : [])));
    player.refreshModifiers();
  }

  private emit(): void {
    this.context.bus.emit('elixir:change', { slots: this.slots.map((slot) => slot && { id: slot.id, isUsed: slot.isUsed, seconds: Math.ceil(slot.left), total: PILLS[slot.id].use!.seconds ?? HEAL_NOTICE }) });
  }
}
