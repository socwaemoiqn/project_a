/**
 * @file Luồng tải lúc mở game và lúc vào map hoặc vào thôn: chờ ảnh chung, chờ sân, làm nóng shader rồi mới cho vào ván. Báo tiến độ thật qua
 * `load:change` cho `LoadingScreen`, xử lý tải hỏng (`retry`, `skip`). Trận Tâm ma dùng sân ghi ở tamMa.ts. `SandboxEngine` gọi `update` mỗi frame; việc tải do `LoadTracker` và `ArenaBuilder` làm.
 */
import type { ArenaDefinition } from '../../data/arenas';
import { ARENAS } from '../../data/arenas';
import { STAGES } from '../../data/stages';
import { HUBS, type Destination } from '../../data/story';
import { TAM_MA } from '../../data/tamMa';
import type { EventBus, LoadState } from '../core/EventBus';
import type { LoadTracker } from '../core/LoadTracker';
import type { ArenaBuilder } from './ArenaBuilder';

/** Phần của thanh tiến độ dành cho việc tải file của sân. Phần còn lại là dựng sân và compile shader. */
const FILE_SHARE = 0.92;
/** Báo tiến độ nhiều nhất mỗi chừng này giây. */
const REPORT_INTERVAL = 1 / 12;

export interface LoadingContext {
  bus: EventBus;
  /** Ảnh dùng ở mọi map: nhân vật và quái. */
  shared: LoadTracker;
  arena: ArenaBuilder;
  /** Đổi màu trời và ánh sáng theo sân. */
  applyAtmosphere: (arena: ArenaDefinition) => void;
  /** Vẽ một lần để compile shader và đưa texture của sân lên GPU. */
  warmUp: () => void;
  /** Ảnh dùng chung đã tải xong, hoặc người chơi chọn chơi luôn khi có ảnh hỏng. */
  onSharedReady: () => void;
  begin: (stage: Destination) => void;
}

const arenaOf = (stage: Destination): ArenaDefinition =>
  ARENAS[stage === 'village' || stage === 'market' ? HUBS[stage].arena : stage === 'tam_ma' ? TAM_MA.arena : STAGES[stage].arena];

export class LoadingFlow {
  /** Màn người chơi đã bấm bắt đầu nhưng còn chờ sân của nó. */
  private pending: Destination | null = null;
  private isSharedDone = false;
  /** Sân đã tải xong, đợi một frame cho thanh tiến độ kịp hiện rồi mới compile, vì compile làm đứng hình. */
  private isSettled = false;
  /** Sân hiện tại đã được vẽ thử, vào ván không bị khựng. */
  private isWarm = false;
  private shown: LoadState | null | undefined;
  private sinceReport = 0;

  constructor(private readonly context: LoadingContext) {}

  /** Người chơi đã bấm vào một nơi và đang chờ sân của nó. */
  get isWaiting(): boolean {
    return this.pending !== null;
  }

  /** Tải trước sân của màn này lúc mở game. Người chơi đã kịp bấm vào map khác thì giữ map đó. */
  preload(stage: Destination): void {
    this.prepare(this.pending ?? stage);
  }

  /** Đổi sang sân của màn này nếu cần và tải nó. Sân đang tải hoặc đã xong thì giữ nguyên. */
  private prepare(stage: Destination): void {
    const { arena, applyAtmosphere } = this.context;
    const definition = arenaOf(stage);
    if (!arena.isReady(definition)) this.isWarm = this.isSettled = false;
    applyAtmosphere(definition);
    arena.prepare(definition);
  }

  /** Vào ván ngay nếu sân đã sẵn sàng, không thì chờ, nên người chơi không thấy sân đổi giữa chừng. */
  requestStart(stage: Destination): void {
    if (this.isWarm && this.isSharedDone && this.context.arena.isReady(arenaOf(stage))) {
      this.enter(stage);
      return;
    }
    this.pending = stage;
    this.prepare(stage);
  }

  /** Tải lại phần đã hỏng. */
  retry(): void {
    this.context.shared.retry();
    if (this.pending) this.prepare(this.pending);
  }

  /** Chơi luôn với hình thay thế: búp bê giấy, quái pixel, hoặc sân vẽ bằng code. Chưa hỏng thì không có tác dụng. */
  skip(): void {
    if (!this.shown?.isFailed) return;
    if (!this.isSharedDone) this.finishShared();
    else if (this.pending) {
      this.context.warmUp();
      this.enter(this.pending);
    }
  }

  /** @param dt thời gian thực */
  update(dt: number): void {
    const { shared, arena, warmUp } = this.context;
    this.sinceReport += dt;
    if (!this.isSharedDone && !shared.isBusy && !shared.hasFailed) this.finishShared();
    if (arena.isLoaded && !this.isWarm) {
      if (this.isSettled) {
        warmUp();
        this.isWarm = true;
      }
      this.isSettled = true;
    }
    if (this.pending && this.isWarm && this.isSharedDone) this.enter(this.pending);
    this.report();
  }

  private enter(stage: Destination): void {
    this.pending = null;
    this.context.begin(stage);
    this.report();
  }

  private finishShared(): void {
    this.isSharedDone = true;
    this.context.onSharedReady();
  }

  private describe(): LoadState | null {
    const { shared, arena } = this.context;
    if (!this.isSharedDone) return { stage: null, progress: shared.progress, isFailed: shared.hasFailed };
    if (this.pending) return { stage: this.pending, progress: arena.progress * FILE_SHARE, isFailed: arena.hasFailed };
    return null;
  }

  private report(): void {
    const { shown } = this;
    const next = this.describe();
    const isSameScreen = shown?.stage === next?.stage && shown?.isFailed === next?.isFailed && shown !== undefined;
    if (isSameScreen && (shown?.progress === next?.progress || this.sinceReport < REPORT_INTERVAL)) return;
    this.shown = next;
    this.sinceReport = 0;
    this.context.bus.emit('load:change', next);
  }
}
