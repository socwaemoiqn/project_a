/**
 * @file Đếm tiến độ của một nhóm việc tải: xong bao nhiêu, còn việc nào hỏng, và tải lại đúng những việc hỏng.
 * `SandboxEngine` gom ảnh nhân vật và quái vào đây lúc mở game; `LoadingFlow` đọc để vẽ màn hình loading.
 */

/** Một việc tải. Trả về false khi hỏng, và không bao giờ reject. */
export type LoadTask = () => Promise<boolean>;

export class LoadTracker {
  private readonly total: number;
  private running = 0;
  private failed: LoadTask[] = [];

  constructor(tasks: readonly LoadTask[]) {
    this.total = tasks.length;
    this.run(tasks);
  }

  /** Phần việc đã xong, 0..1. Việc hỏng không được tính là xong. */
  get progress(): number {
    return this.total === 0 ? 1 : 1 - (this.running + this.failed.length) / this.total;
  }
  get isBusy(): boolean {
    return this.running > 0;
  }
  /** Mọi việc đã chạy hết nhưng có việc hỏng. */
  get hasFailed(): boolean {
    return !this.isBusy && this.failed.length > 0;
  }

  /** Chạy lại các việc hỏng. Đang tải dở thì không có tác dụng. */
  retry(): void {
    if (!this.hasFailed) return;
    const tasks = this.failed;
    this.failed = [];
    this.run(tasks);
  }

  private run(tasks: readonly LoadTask[]): void {
    this.running += tasks.length;
    for (const task of tasks) {
      void task().then((isLoaded) => {
        this.running--;
        if (!isLoaded) this.failed.push(task);
      });
    }
  }
}
