/**
 * @file Hình nền luân phiên của màn hình bắt đầu, hình mới hiện dần đè lên hình cũ.
 * Danh sách hình và thời gian ở src/data/menuBackgrounds.ts. Dùng bởi `MenuScreens`.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MENU_BACKGROUND_SECONDS, MENU_BACKGROUNDS } from '../data/menuBackgrounds';
import { TitleSpiritMotes } from './TitleAssets';

/**
 * Hình nền luân phiên của màn hình bắt đầu. Hình mới hiện dần đè lên hình cũ, còn hình cũ vẫn giữ nguyên bên dưới, nên lúc
 * chuyển không bị tối đi.
 */
export function MenuBackdrop() {
  const [shown, setShown] = useState({ current: 0, previous: -1 });
  const images = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setShown((last) => {
        // Bỏ qua hình chưa tải xong hoặc tải hỏng.
        for (let step = 1; step < MENU_BACKGROUNDS.length; step++) {
          const next = (last.current + step) % MENU_BACKGROUNDS.length;
          const image = images.current[next];
          if (image?.complete && image.naturalWidth > 0) return { current: next, previous: last.current };
        }
        return last;
      });
    }, MENU_BACKGROUND_SECONDS * 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="menu-backdrop" aria-hidden="true">
      {MENU_BACKGROUNDS.map(({ file, focus, isMirrored }, i) => (
        <img
          key={file}
          ref={(image) => {
            images.current[i] = image;
          }}
          src={file}
          alt=""
          draggable={false}
          data-state={i === shown.current ? 'current' : i === shown.previous ? 'previous' : 'idle'}
          data-mirrored={isMirrored}
          style={{ '--focus': `${focus}%` } as CSSProperties}
        />
      ))}
      <TitleSpiritMotes />
    </div>
  );
}
