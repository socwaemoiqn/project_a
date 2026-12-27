/**
 * @file Trainer: chỉnh nhanh ô lưu để thử (Linh Thạch, bậc tu luyện…) mà không đụng tới bản lưu thật. Chỉ có khi chạy trên máy (dev).
 * Lúc bật, mọi ô lưu được ghi vào `DraftStorage` trong bộ nhớ; tắt hoặc tải lại trang là về bản lưu thật. `SandboxEngine` tạo và chuyển lệnh `cmd:trainer-*` tới đây.
 * Bảng ở src/dev/TrainerPanel.tsx, các món ở src/dev/trainerItems.ts. Khác Phòng thử (`TestRoom`), nơi chỉ thử trận đánh.
 */
import type { Deal } from '../core/deal';
import type { EventBus } from '../core/EventBus';
import type { KeyValueStorage, SaveStore } from '../core/SaveStore';
import type { RunFlow } from './RunFlow';

export interface TrainerContext {
  bus: EventBus;
  saves: SaveStore;
  run: RunFlow;
  /** Đang nói chuyện, chiếu phim hoặc tải sân: xong việc đó game sẽ ghi vào ô lưu, nên chưa được đổi bản lưu. */
  isBusy: () => boolean;
  openMenu: () => void;
  /** Cho thôn đang đứng theo đúng cốt truyện vừa đổi. */
  refreshVillage: () => void;
}

/** Lớp phủ trong bộ nhớ: đọc thì thấy bản thật cho tới khi có thay đổi, ghi thì không bao giờ tới bản thật. */
class DraftStorage implements KeyValueStorage {
  /** Null là đã xoá. */
  private readonly held = new Map<string, string | null>();

  constructor(private readonly base: KeyValueStorage) {}

  /** Theo bản thật, để không hiện lời báo "không lưu được". */
  get isPersistent(): boolean {
    return this.base.isPersistent;
  }

  get(key: string): string | null {
    const held = this.held.get(key);
    return held === undefined ? this.base.get(key) : held;
  }

  set(key: string, text: string): void {
    this.held.set(key, text);
  }

  remove(key: string): void {
    this.held.set(key, null);
  }
}

export class Trainer {
  private isOn = false;
  /** Đã xin tắt nhưng bản tạm có tiến trình mới, đang chờ người dùng xác nhận. */
  private isAsking = false;
  /** Tiến trình lúc vừa bật. */
  private opening = '';

  constructor(private readonly context: TrainerContext) {
    this.report(true);
  }

  /**
   * Chỉ bật tắt được ở menu và ở thôn, để một ván không bao giờ nằm trên hai bản lưu. Tắt thì luôn về menu và đọc lại từ đầu, nên không gì của bản tạm còn sót.
   * @param isConfirmed đã đồng ý bỏ những gì chơi được trong bản tạm
   */
  setOn(isOn: boolean, isConfirmed = false): void {
    if (!this.canChange) return;
    const { saves, run, openMenu } = this.context;
    if (isOn && !this.isOn) {
      saves.openDraft((base) => new DraftStorage(base));
      this.opening = this.readProgress();
    } else if (!isOn && this.isOn) {
      if (!isConfirmed && this.readProgress() !== this.opening) {
        this.isAsking = true;
        this.report();
        return;
      }
      saves.closeDraft();
      openMenu();
      run.reopenSlot();
    }
    this.isOn = isOn;
    this.isAsking = false;
    this.report();
  }

  /** Thay đổi của một món trên bảng. Đi qua cùng cửa giao dịch với game thật. */
  apply(deal: Deal): void {
    if (!this.isOn || !this.canChange) return;
    const { saves, run, refreshVillage } = this.context;
    if (!saves.transact(saves.activeSlot, deal).isDone) return;
    run.refreshSlot();
    if (run.phase === 'VILLAGE') refreshVillage();
  }

  /** Những gì phải chơi mới có: cốt truyện, mốc và kỷ lục của mọi ô. */
  private readProgress(): string {
    return JSON.stringify(this.context.saves.loadSlots().map((save) => save && [save.story, save.milestones, save.records]));
  }

  private get canChange(): boolean {
    const { run, isBusy } = this.context;
    return (run.phase === 'MENU' || run.phase === 'VILLAGE') && !isBusy();
  }

  private report(isFresh = false): void {
    this.context.bus.emit('trainer:change', { isOn: this.isOn, isAsking: this.isAsking, isFresh });
  }
}
