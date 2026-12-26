/**
 * @file Vết đường đi của đầu rồng, để thân bám theo đúng đường đó, kể cả khi chui xuống sàn hay vọt lên trời.
 * Lưu các điểm cách đều nhau theo độ dài đường đi nên không phụ thuộc số frame. `SerpentFlight` ghi và đọc lại.
 */
import type * as THREE from 'three';

/** Bộ đệm vòng các điểm trong không gian, cấp phát một lần. */
export class SerpentTrail {
  /** Mỗi điểm ba số x, y, z. */
  private readonly points: Float32Array;
  private readonly count: number;
  /** Vị trí của điểm mới nhất trong bộ đệm. */
  private newest = 0;
  private headX = 0;
  private headY = 0;
  private headZ = 0;

  /**
   * @param length độ dài tối đa đọc lại được
   * @param step khoảng cách giữa hai điểm
   */
  constructor(length: number, private readonly step: number) {
    this.count = Math.ceil(length / step) + 3;
    this.points = new Float32Array(this.count * 3);
  }

  /**
   * Bắt đầu lại với hình dạng cho trước.
   * @param shape ghi vào `out` điểm cách đầu `distance`
   */
  rebuild(out: THREE.Vector3, shape: (distance: number, out: THREE.Vector3) => void): void {
    const { count, step } = this;
    // Ghi ngược từ đuôi lên đầu vào bản sao, vì `shape` có thể đang đọc chính vết này.
    const next = new Float32Array(this.points.length);
    for (let age = 0; age < count; age++) {
      shape(step * age, out);
      out.toArray(next, ((count - age) % count) * 3);
    }
    this.points.set(next);
    this.newest = 0;
    [this.headX, this.headY, this.headZ] = next;
  }

  /** Đầu vừa tới đây. */
  push({ x, y, z }: Readonly<THREE.Vector3>): void {
    const { points, step } = this;
    this.headX = x;
    this.headY = y;
    this.headZ = z;
    for (;;) {
      const from = this.newest * 3;
      const dx = x - points[from];
      const dy = y - points[from + 1];
      const dz = z - points[from + 2];
      const distance = Math.hypot(dx, dy, dz);
      if (distance < step) return;
      this.newest = (this.newest + 1) % this.count;
      const to = this.newest * 3;
      const share = step / distance;
      points[to] = points[from] + dx * share;
      points[to + 1] = points[from + 1] + dy * share;
      points[to + 2] = points[from + 2] + dz * share;
    }
  }

  /** Điểm cách đầu `distance` dọc theo đường đã đi. */
  sample(distance: number, out: THREE.Vector3): void {
    const { points, step, count, newest, headX, headY, headZ } = this;
    const last = newest * 3;
    const lead = Math.hypot(headX - points[last], headY - points[last + 1], headZ - points[last + 2]);
    if (distance <= lead) {
      const share = lead > 0 ? Math.max(0, distance) / lead : 0;
      out.set(
        headX + (points[last] - headX) * share, headY + (points[last + 1] - headY) * share, headZ + (points[last + 2] - headZ) * share,
      );
      return;
    }
    const age = Math.min(count - 1.001, (distance - lead) / step);
    const whole = Math.floor(age);
    const near = (newest - whole + count) % count;
    const far = ((near - 1 + count) % count) * 3;
    const share = age - whole;
    const at = near * 3;
    out.set(
      points[at] + (points[far] - points[at]) * share, points[at + 1] + (points[far + 1] - points[at + 1]) * share,
      points[at + 2] + (points[far + 2] - points[at + 2]) * share,
    );
  }
}
