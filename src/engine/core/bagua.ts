/**
 * @file Hoạ tiết Bát Quái: tám quẻ và Thái Cực đồ. Chỉ vẽ lên canvas 2D, tâm đặt tại gốc toạ độ của context và dùng `fillStyle`
 * do bên gọi đặt sẵn. Dùng chung cho `VFXManager`, `BaguaSystem`, `ArenaBuilder` và `CharacterPartsFactory`.
 */

/**
 * Tám quẻ theo thứ tự Tiên Thiên: Càn, Đoài, Ly, Chấn, Khôn, Cấn, Khảm, Tốn. Mỗi quẻ là 3 bit, bit
 * cao nhất là hào trong cùng; 1 là hào dương (vạch liền), 0 là hào âm (vạch đứt).
 */
export const TRIGRAMS = [7, 6, 5, 4, 0, 1, 2, 3] as const;

/** Tám quẻ xếp vòng tròn. `radius` là khoảng cách từ tâm đến hào giữa. */
export function drawTrigrams(ctx: CanvasRenderingContext2D, radius: number, width: number, thickness: number): void {
  const spacing = thickness * 1.8;
  const gap = width * 0.2;
  TRIGRAMS.forEach((trigram, i) => {
    ctx.save();
    ctx.rotate((-i * Math.PI) / 4);
    for (let line = 0; line < 3; line++) {
      const y = -radius - (line - 1) * spacing - thickness / 2;
      if ((trigram >> (2 - line)) & 1) {
        ctx.fillRect(-width / 2, y, width, thickness);
      } else {
        ctx.fillRect(-width / 2, y, (width - gap) / 2, thickness);
        ctx.fillRect(gap / 2, y, (width - gap) / 2, thickness);
      }
    }
    ctx.restore();
  });
}

/** Nửa dương của Thái Cực đồ, gồm cả chấm dương nằm trong nửa âm. Nửa âm được để trống. */
export function drawTaijiYang(ctx: CanvasRenderingContext2D, radius: number): void {
  const half = radius / 2;
  const dot = radius / 7;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
  ctx.arc(0, half, half, Math.PI / 2, -Math.PI / 2);
  ctx.arc(0, -half, half, Math.PI / 2, -Math.PI / 2, true);
  ctx.moveTo(dot, half);
  ctx.arc(0, half, dot, 0, Math.PI * 2);
  ctx.moveTo(dot, -half);
  ctx.arc(0, -half, dot, 0, Math.PI * 2);
  ctx.fill('evenodd');
}
