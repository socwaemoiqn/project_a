/**
 * @file Đếm tiến độ của một nhóm việc tải: xong bao nhiêu, còn việc nào hỏng hoặc bị treo, và tải lại đúng những việc đó.
 * `SandboxEngine` gom ảnh nhân vật và quái vào đây lúc mở game; `LoadingFlow` đọc để vẽ màn hình loading.
 */

/** Một việc tải. Trả về false khi hỏng, và không bao giờ reject. `attempt` là số lần đã thử lại, 0 ở lần đầu. */
export type LoadTask = (attempt: number) => Promise<boolean>;

/** Chừng này giây mà không việc nào xong thì coi là bị treo. */
const STALL_SECONDS = 20;

export class LoadTracker {
  private readonly total: number;
  private readonly running = new Set<LoadTask>();
  private readonly failed = new Set<LoadTask>();
  /** Lúc gần nhất có việc xong hoặc bắt đầu, tính bằng mili giây. */
  private movedAt = 0;
  private attempt = 0;

  constructor(tasks: readonly LoadTask[]) {
    this.total = tasks.length;
    this.run(tasks);
  }

  /** Phần việc đã xong, 0..1. Việc hỏng không được tính là xong. */
  get progress(): number {
    return this.total === 0 ? 1 : 1 - (this.running.size + this.failed.size) / this.total;
  }
  get isBusy(): boolean {
    return this.running.size > 0;
  }
  /** Mọi việc đã chạy hết nhưng có việc hỏng, hoặc đang treo. Việc bị treo vẫn chạy tiếp: xong được thì hết cảnh báo, nên mạng chậm không mất gì. */
  get hasFailed(): boolean {
    return this.isBusy ? performance.now() - this.movedAt > STALL_SECONDS * 1000 : this.failed.size > 0;
  }

  /** Chạy lại các việc hỏng hoặc bị treo. Đang tải bình thường thì không có tác dụng. */
  retry(): void {
    if (!this.hasFailed) return;
    const tasks = [...this.failed, ...this.running];
    this.failed.clear();
    this.attempt++;
    this.run(tasks);
  }

  private run(tasks: readonly LoadTask[]): void {
    this.movedAt = performance.now();
    for (const task of tasks) {
      this.running.add(task);
      void task(this.attempt).then((isLoaded) => {
        // Việc bị treo rồi tải lại có hai lượt cùng chạy: lượt nào được trước thì tính, lượt hỏng muộn thì bỏ qua.
        const wasRunning = this.running.delete(task);
        if (isLoaded) this.failed.delete(task);
        else if (wasRunning) this.failed.add(task);
        this.movedAt = performance.now();
      });
    }
  }
}
