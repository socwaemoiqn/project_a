/**
 * @file Bảng chỉ số cuối cùng của người chơi, gộp từ nhiều nguồn có tên. Tu vi là nguồn `passives`, Thẻ Nghịch Thiên là `pacts`, cảnh giới là `cultivation`.
 * `UpgradeSystem`, `RunFlow` và `RainSystem` ghi vào; kỹ năng, chiêu và nhân vật chỉ đọc `values`. Kiểu chỉ số ở src/data/stats.ts.
 */
import { STAT_BASE, STAT_CAPS, STAT_FLOORS, STAT_IDS, type ActiveModifier, type StatId } from '../../data/stats';

/**
 * Bảng chỉ số cuối cùng của người chơi, gộp từ nhiều nguồn có tên. Kỹ năng, chiêu và nhân vật chỉ đọc `values`, nên thêm
 * một nguồn mới không phải sửa chúng. Chỉ tính lại khi có nguồn thay đổi, không theo từng frame.
 *
 * Đổi nguồn giữa ván xong thì gọi `CharacterController.refreshModifiers`, để máu tối đa mới có hiệu lực.
 */
export class StatSheet {
  /** Cùng một object suốt vòng đời, nên nơi khác giữ tham chiếu được. */
  readonly values: Readonly<Record<StatId, number>>;

  private readonly totals: Record<StatId, number> = { ...STAT_BASE };
  private readonly sources = new Map<string, readonly ActiveModifier[]>();

  constructor() {
    this.values = this.totals;
  }

  /** Đặt, hoặc thay hẳn, mọi dòng của một nguồn. Mảng rỗng là bỏ nguồn đó. */
  set(source: string, modifiers: readonly ActiveModifier[]): void {
    if (modifiers.length > 0) this.sources.set(source, modifiers);
    else this.sources.delete(source);
    this.recalculate();
  }

  /** Mọi dòng đang có hiệu lực, theo thứ tự nguồn. Chỉ dùng cho bảng chỉ số. */
  listModifiers(): ActiveModifier[] {
    return [...this.sources.values()].flat();
  }

  private recalculate(): void {
    for (const id of STAT_IDS) {
      let sum = 0;
      let product = 1;
      for (const modifiers of this.sources.values()) {
        for (const { stat, add = 0, multiply = 1 } of modifiers) {
          if (stat !== id) continue;
          sum += add;
          product *= multiply;
        }
      }
      this.totals[id] = Math.max(STAT_FLOORS[id] ?? -Infinity, Math.min(STAT_CAPS[id] ?? Infinity, (STAT_BASE[id] + sum) * product));
    }
  }
}
