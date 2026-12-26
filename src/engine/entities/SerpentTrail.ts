/**
 * @file Vết đường đi của đầu rồng, để thân bám theo đúng đường đó.
 * Lưu các điểm cách đều nhau theo độ dài đường đi nên không phụ thuộc số frame. `SerpentDragon` đọc để dựng thân.
 */

/** Bộ đệm vòng các điểm trên mặt sàn XZ, cấp phát một lần. */
export class SerpentTrail {
  private readonly xs: Float32Array;
  private readonly zs: Float32Array;
  /** Vị trí của điểm mới nhất trong bộ đệm. */
  private newest = 0;
  private headX = 0;
  private headZ = 0;

  /**
   * @param length độ dài tối đa đọc lại được
   * @param step khoảng cách giữa hai điểm
   */
  constructor(length: number, private readonly step: number) {
    const count = Math.ceil(length / step) + 3;
    this.xs = new Float32Array(count);
    this.zs = new Float32Array(count);
  }

  /** Bắt đầu lại, với cả thân duỗi thẳng phía sau đầu. Hướng phải được chuẩn hoá. */
  reset(x: number, z: number, directionX: number, directionZ: number): void {
    this.headX = x;
    this.headZ = z;
    this.newest = 0;
    const count = this.xs.length;
    for (let age = 0; age < count; age++) {
      const slot = (count - age) % count;
      this.xs[slot] = x - directionX * this.step * age;
      this.zs[slot] = z - directionZ * this.step * age;
    }
  }

  /** Đầu vừa tới đây. */
  push(x: number, z: number): void {
    this.headX = x;
    this.headZ = z;
    for (;;) {
      const fromX = this.xs[this.newest];
      const fromZ = this.zs[this.newest];
      const distance = Math.hypot(x - fromX, z - fromZ);
      if (distance < this.step) return;
      this.newest = (this.newest + 1) % this.xs.length;
      this.xs[this.newest] = fromX + ((x - fromX) / distance) * this.step;
      this.zs[this.newest] = fromZ + ((z - fromZ) / distance) * this.step;
    }
  }

  /** Điểm cách đầu `distance` dọc theo đường đã đi. Ghi x vào `out.x`, z vào `out.z`. */
  sample(distance: number, out: { x: number; z: number }): void {
    const { xs, zs, step, newest, headX, headZ } = this;
    const count = xs.length;
    const lead = Math.hypot(headX - xs[newest], headZ - zs[newest]);
    if (distance <= lead) {
      const share = lead > 0 ? Math.max(0, distance) / lead : 0;
      out.x = headX + (xs[newest] - headX) * share;
      out.z = headZ + (zs[newest] - headZ) * share;
      return;
    }
    const age = Math.min(count - 1.001, (distance - lead) / step);
    const whole = Math.floor(age);
    const near = (newest - whole + count) % count;
    const far = (near - 1 + count) % count;
    out.x = xs[near] + (xs[far] - xs[near]) * (age - whole);
    out.z = zs[near] + (zs[far] - zs[near]) * (age - whole);
  }
}
