/**
 * @file Một nguồn mất máu dần theo nhịp: cháy, độc. Chỉ là vài con số, không cấp phát lúc chơi.
 * `Afflictions` dùng cho quái, `CharacterController` dùng cho độc trên người chơi.
 */
import type { DamageSource } from '../../data/skills';

export class DamageOverTime {
  /** Nguồn được tính công. */
  source: DamageSource = 'slash';
  /** Số giây còn lại. */
  time = 0;
  /** Sát thương của mỗi nhịp. */
  damage = 0;
  private interval = 1;
  private wait = 0;

  get isActive(): boolean {
    return this.time > 0;
  }

  get perSecond(): number {
    return this.isActive ? this.damage / this.interval : 0;
  }

  /** Bắt đầu, hoặc làm mới khi đang chạy. */
  start(damage: number, seconds: number, interval: number): void {
    // Đang chạy thì giữ nhịp cũ, nếu không bị làm mới liên tục sẽ không bao giờ tới nhịp.
    if (!this.isActive) this.wait = interval;
    this.damage = damage;
    this.time = seconds;
    this.interval = interval;
  }

  /** @returns sát thương của frame này, 0 là chưa tới nhịp */
  advance(dt: number): number {
    if (!this.isActive) return 0;
    this.time -= dt;
    this.wait -= dt;
    // Hết giờ giữa hai nhịp thì trả nốt phần đã trôi qua, để thời gian ngắn đi bao nhiêu thì tổng sát thương bớt đúng bấy nhiêu.
    if (this.time <= 1e-6 && this.wait > 1e-6) {
      const share = (this.interval - this.wait + Math.min(0, this.time)) / this.interval;
      this.time = 0;
      return share > 0.01 ? this.damage * share : 0;
    }
    // Chừa một chút cho sai số cộng dồn của dt, để không mất nhịp cuối.
    if (this.wait > 1e-6) return 0;
    this.wait += this.interval;
    return this.damage;
  }

  clear(): void {
    this.time = this.damage = this.wait = 0;
  }
}
