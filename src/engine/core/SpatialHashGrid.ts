/**
 * @file Lưới băm trên mặt sàn để tìm nhanh những con quái ở gần một điểm.
 * `SpawnSystem` dựng lại mỗi frame, `CombatSystem` tìm mục tiêu qua lưới. Chỉ số trong lưới là chỉ số của `pool.active`.
 */

/**
 * Lưới băm trên mặt sàn XZ, để tìm hàng xóm mà không phải so từng cặp. Dựng lại mỗi bước:
 * `clear` rồi `insert` từng phần tử. Mọi bộ nhớ được cấp phát một lần trong constructor.
 *
 * Lưới chỉ lưu chỉ số do bên gọi đặt, và trả về **ứng viên** nằm trong các ô chạm vùng truy vấn;
 * bên gọi tự kiểm tra khoảng cách thật.
 */
export class SpatialHashGrid {
  /** Phần tử đầu tiên của mỗi ngăn băm; -1 là rỗng. */
  private readonly heads: Int32Array;
  /** Phần tử kế tiếp trong cùng ngăn băm. */
  private readonly next: Int32Array;
  private readonly cellX: Int32Array;
  private readonly cellZ: Int32Array;
  private readonly mask: number;
  /** Những phần tử quá dài để nằm gọn trong một ô. */
  private readonly wide: number[] = [];

  /**
   * @param cellSize cạnh ô theo đơn vị world, nên gần bằng đường kính truy vấn thường gặp nhất
   * @param capacity chỉ số lớn nhất được phép chèn, cộng 1
   */
  constructor(private readonly cellSize: number, readonly capacity: number) {
    let buckets = 16;
    while (buckets < capacity * 2) buckets *= 2;
    this.mask = buckets - 1;
    this.heads = new Int32Array(buckets).fill(-1);
    this.next = new Int32Array(capacity);
    this.cellX = new Int32Array(capacity);
    this.cellZ = new Int32Array(capacity);
  }

  clear(): void {
    this.heads.fill(-1);
    this.wide.length = 0;
  }

  /** Phần tử dài hơn nhiều ô, như con rồng: lần `query` nào cũng trả về, bên gọi tự xét chỗ nào của nó ở gần. Thay cho `insert`. */
  insertWide(index: number): void {
    this.wide.push(index);
  }

  /** Mỗi chỉ số chỉ được chèn một lần giữa hai lần `clear`. */
  insert(index: number, x: number, z: number): void {
    const cx = Math.floor(x / this.cellSize);
    const cz = Math.floor(z / this.cellSize);
    const bucket = this.hash(cx, cz);
    this.cellX[index] = cx;
    this.cellZ[index] = cz;
    this.next[index] = this.heads[bucket];
    this.heads[bucket] = index;
  }

  /**
   * Ghi vào `out` chỉ số của mọi phần tử nằm trong các ô chạm hình vuông bao quanh vòng tròn.
   * Phần tử được tính theo tâm: khi cần tính cả bán kính của nó, cộng thêm vào `radius`.
   * @returns số chỉ số đã ghi; không bao giờ vượt quá `out.length`
   */
  query(x: number, z: number, radius: number, out: Int32Array): number {
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minZ = Math.floor((z - radius) / this.cellSize);
    const maxZ = Math.floor((z + radius) / this.cellSize);
    let count = Math.min(this.wide.length, out.length);
    for (let i = 0; i < count; i++) out[i] = this.wide[i];
    for (let cz = minZ; cz <= maxZ; cz++) {
      for (let cx = minX; cx <= maxX; cx++) {
        for (let i = this.heads[this.hash(cx, cz)]; i >= 0; i = this.next[i]) {
          // Ô khác nhau có thể chung ngăn băm, nên phải so lại toạ độ ô.
          if (this.cellX[i] !== cx || this.cellZ[i] !== cz) continue;
          if (count === out.length) return count;
          out[count++] = i;
        }
      }
    }
    return count;
  }

  private hash(cx: number, cz: number): number {
    return (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) & this.mask;
  }
}
