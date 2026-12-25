/**
 * @file Hook cho cỡ của HUD trong trận: mức lớn nhất còn vừa màn hình, và cỡ đang áp dụng.
 * `App` ghi cỡ này vào biến CSS `--hud-scale` cho global.css dùng; `SettingsDialog` lấy giới hạn cho thanh trượt.
 */
import { useEffect, useState } from 'react';
import { HUD_WIDTH, SETTING_RANGES } from '../data/settings';

const { max, step } = SETTING_RANGES.hudScale;

/** Làm tròn xuống theo nấc của thanh trượt. Cộng chút sai số để 1.15 / 0.05 không thành 22.99. */
const readLimit = (): number => Math.min(max, Math.round(Math.floor(window.innerWidth / HUD_WIDTH / step + 1e-6) * step * 100) / 100);

/** Cỡ HUD thật sự dùng: cỡ người chơi chọn, nhưng không vượt quá mức vừa màn hình. */
export function useHudScale(chosen: number): { scale: number; limit: number } {
  const [limit, setLimit] = useState(readLimit);
  useEffect(() => {
    const onResize = (): void => setLimit(readLimit());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return { scale: Math.min(chosen, limit), limit };
}
