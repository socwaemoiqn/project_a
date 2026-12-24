/**
 * @file Pool có sức chứa cố định, dùng lại object thay vì cấp phát khi đang chơi.
 * Dùng cho `Enemy`, `Projectile` và `XPOrb`; các hệ thống duyệt phần tử đang dùng qua `active`.
 */

/** Phần tử dùng được với {@link ObjectPool}. */
export interface Poolable {
  /** Vị trí trong `pool.active`; -1 khi đang rảnh. Chỉ `ObjectPool` được ghi. */
  poolIndex: number;
}

/**
 * Pool có sức chứa cố định: mọi phần tử được tạo sẵn, nên khi đang chơi không cấp phát bộ nhớ.
 * Pool không tự đặt lại phần tử; bên gọi phải khởi tạo lại mọi trường sau `acquire`.
 */
export class ObjectPool<T extends Poolable> {
  /**
   * Các phần tử đang dùng, xếp liền nhau. `release` đưa phần tử cuối vào chỗ trống, nên muốn vừa
   * duyệt vừa trả thì phải duyệt từ cuối về đầu.
   */
  readonly active: readonly T[];

  private readonly used: T[] = [];
  private readonly free: T[];

  constructor(readonly capacity: number, create: () => T) {
    this.active = this.used;
    this.free = Array.from({ length: capacity }, create);
  }

  /** Lấy một phần tử rảnh. Trả về null khi đã hết chỗ; bên gọi tự quyết định bỏ qua hay chờ. */
  acquire(): T | null {
    const item = this.free.pop();
    if (!item) return null;
    item.poolIndex = this.used.length;
    this.used.push(item);
    return item;
  }

  /** Trả phần tử về pool. Trả hai lần thì lần sau không có tác dụng. */
  release(item: T): void {
    const index = item.poolIndex;
    if (index < 0 || this.used[index] !== item) return;
    const last = this.used[this.used.length - 1];
    this.used[index] = last;
    last.poolIndex = index;
    this.used.pop();
    item.poolIndex = -1;
    this.free.push(item);
  }

  /** Trả hết các phần tử đang dùng. */
  releaseAll(): void {
    for (let i = this.used.length - 1; i >= 0; i--) this.release(this.used[i]);
  }
}
