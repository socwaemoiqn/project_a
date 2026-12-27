/**
 * @file Vệt sét còn đọng trên sàn sau mỗi lượt lao của tuyệt kỹ Cửu Thiên Giáng Long. Giẫm vào là trúng. Vệt sáng tới hết đòn, vệt thứ năm thay vệt cũ nhất.
 * Chỉ giữ chỗ và thời gian: `skyFall` trong serpentSpecials.ts tạo và tính trúng đòn, `SerpentFlight` giữ và cho tắt, `SerpentAura` vẽ.
 * Rộng và sát thương ở `skyFall` trong enemies.json.
 */

/** Một vệt thẳng từ (x, z) theo hướng đơn vị (dx, dz). */
export interface Scar {
  x: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
  /** Số giây còn lại, 0 là đã tắt, Infinity là còn sáng tới hết đòn. */
  left: number;
}

/** Số vệt cùng lúc. Vệt mới thay vệt cũ nhất. */
export const SCAR_COUNT = 4;

export class SerpentScars {
  readonly scars: readonly Scar[] = Array.from({ length: SCAR_COUNT }, () => ({ x: 0, z: 0, dx: 1, dz: 0, length: 0, left: 0 }));
  private next = 0;
  /** Còn chừng này giây nữa các vệt mới làm đau tiếp. */
  private rest = 0;

  get canHurt(): boolean {
    return this.rest === 0;
  }

  /** Vừa làm đau người chơi: mọi vệt nghỉ, để đứng đỡ trên vệt không bị trúng ở từng khung hình. */
  pause(seconds: number): void {
    this.rest = seconds;
  }

  add(x: number, z: number, dx: number, dz: number, length: number): Scar {
    const scar = this.scars[this.next];
    this.next = (this.next + 1) % SCAR_COUNT;
    scar.x = x;
    scar.z = z;
    scar.dx = dx;
    scar.dz = dz;
    scar.length = length;
    scar.left = Infinity;
    return scar;
  }

  clear(): void {
    this.rest = 0;
    for (const scar of this.scars) scar.left = 0;
  }

  /** Hết đòn: mọi vệt tắt dần trong chừng này giây. */
  fadeOut(seconds: number): void {
    for (const scar of this.scars) scar.left = Math.min(scar.left, seconds);
  }

  advance(dt: number): void {
    this.rest = Math.max(0, this.rest - dt);
    for (const scar of this.scars) scar.left = Math.max(0, scar.left - dt);
  }

  /** Vệt đang chạm vào chỗ này, hoặc null. */
  find(x: number, z: number, reach: number): Scar | null {
    for (const scar of this.scars) {
      if (scar.left === 0) continue;
      const along = (x - scar.x) * scar.dx + (z - scar.z) * scar.dz;
      const across = Math.abs((z - scar.z) * scar.dx - (x - scar.x) * scar.dz);
      if (across <= reach && along >= 0 && along <= scar.length) return scar;
    }
    return null;
  }
}
