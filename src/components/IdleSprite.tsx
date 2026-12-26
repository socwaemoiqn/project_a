/**
 * @file Hình nhân vật đứng thở, cắt từ sprite sheet đang dùng trong trận. Đứng ở tầng hiện tại trên đường tu luyện (`RealmRoute`),
 * và thay cho hình đứng lớn ở `CharacterSheet` khi skin chưa có hình đó. Chỉ dùng DOM, không đụng tới engine.
 */
import { useEffect, useRef, useState } from 'react';
import type { SpriteSheetData, SpriteSheetPreset } from '../data/characterConfig';

/** `BASE_URL` để đường dẫn đúng cả khi game nằm trong thư mục con trên host. */
const urlOf = (path: string): string => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

/** Chỗ của một ô trong ảnh, theo phần trăm của `background-position`. */
const placeOf = (frame: number, { cols, rows }: SpriteSheetData): string =>
  `${((frame % cols) / Math.max(1, cols - 1)) * 100}% ${(Math.floor(frame / cols) / Math.max(1, rows - 1)) * 100}%`;

export function IdleSprite({ sheet, className }: { sheet: SpriteSheetPreset; className?: string }) {
  const element = useRef<HTMLSpanElement>(null);
  const [data, setData] = useState<SpriteSheetData | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    // Thiếu file thì chỉ không có hình, bảng vẫn dùng được.
    fetch(urlOf(sheet.data), { signal: abort.signal }).then((response) => response.json()).then(setData).catch(() => undefined);
    return () => abort.abort();
  }, [sheet.data]);

  useEffect(() => {
    if (!data) return;
    const clip = data.animations.IDLE;
    if (clip.frames.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frames = [...clip.frames, clip.frames[0]].map((frame) => ({ backgroundPosition: placeOf(frame, data), easing: 'step-end' }));
    const animation = element.current?.animate(frames, { duration: (clip.frames.length / clip.fps) * 1000, iterations: Infinity });
    return () => animation?.cancel();
  }, [data]);

  return (
    <span
      ref={element}
      className={className}
      aria-hidden="true"
      style={data ? {
        backgroundImage: `url("${urlOf(sheet.image)}")`,
        backgroundSize: `${data.cols * 100}% ${data.rows * 100}%`,
        backgroundPosition: placeOf(data.animations.IDLE.frames[0], data),
      } : undefined}
    />
  );
}
