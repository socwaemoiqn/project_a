/**
 * @file Hình nhỏ của từng loại quái cho UI, cắt từ đúng hình đang dùng trong trận (`AssetRegistry`), nên quái mới tự có hình.
 * `SandboxEngine` gửi ra bằng `portraits:change` sau khi tải ảnh xong; `StageDialog` hiện chúng.
 */
import type { ChampionId, EnemyLook } from '../../data/champions';
import type { EnemyId } from '../../data/enemies';
import type { AssetRegistry } from '../core/AssetRegistry';
import { ENEMY_LOOKS, enemyKey } from './enemyArt';

/** Hình nhỏ dạng data URL. Tinh anh chỉ có mục khi có hình riêng, không có thì dùng hình của con gốc. */
export type EnemyPortraits = Readonly<Record<EnemyId, string> & Partial<Record<ChampionId, string>>>;

/** Cạnh của hình, tính bằng pixel. */
const SIZE = 112;
const ALPHA_THRESHOLD = 40;

export function drawEnemyPortraits(assets: AssetRegistry): EnemyPortraits {
  const cell = document.createElement('canvas');
  const output = document.createElement('canvas');
  output.width = output.height = SIZE;
  const cellCtx = cell.getContext('2d', { willReadFrequently: true });
  const ctx = output.getContext('2d');
  if (!cellCtx || !ctx) throw new Error('2D canvas is not available');
  const draw = (id: EnemyLook): string => {
    const { texture, columns, rows, sprite } = assets.get(enemyKey(id));
    const image = texture.image as HTMLImageElement | HTMLCanvasElement;
    const frame = sprite?.poses.walk[0] ?? 0;
    const width = Math.floor(image.width / columns);
    const height = Math.floor(image.height / rows);
    cell.width = width;
    cell.height = height;
    cellCtx.drawImage(image, (frame % columns) * width, Math.floor(frame / columns) * height, width, height, 0, 0, width, height);
    const { x, y, w, h } = contentBox(cellCtx.getImageData(0, 0, width, height));
    const scale = SIZE / Math.max(w, h);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingEnabled = sprite !== undefined; // Hình pixel phải giữ nét vuông.
    ctx.drawImage(cell, x, y, w, h, (SIZE - w * scale) / 2, SIZE - h * scale, w * scale, h * scale);
    return output.toDataURL();
  };
  return Object.fromEntries(ENEMY_LOOKS.map((id) => [id, draw(id)])) as EnemyPortraits;
}

/** Phần có hình trong ô, bỏ lề trong suốt. */
function contentBox({ data, width, height }: ImageData): { x: number; y: number; w: number; h: number } {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < ALPHA_THRESHOLD) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  return right < 0 ? { x: 0, y: 0, w: width, h: height } : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}
