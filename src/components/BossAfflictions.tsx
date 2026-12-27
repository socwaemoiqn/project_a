/**
 * @file Các hiệu ứng bất lợi boss đang dính, kèm số tầng, xếp ở góc phải ngay dưới thanh máu của boss.
 * `BossHUD` đặt vào khung. Mỗi hiệu ứng có một chỗ cố định nên không bao giờ nhảy chỗ. Trên sân boss không có biểu tượng, vì thân rồng quá dài và bay nhanh.
 * Nghe `telemetry` và ghi thẳng vào DOM. Hình ở afflictionIcons.ts, kiểu dáng ở `.boss-afflictions` trong global.css.
 */
import { useEffect, useRef } from 'react';
import { AFFLICTION_ICONS, ICON_SIZE } from '../data/afflictionIcons';
import type { AfflictionKind } from '../data/afflictions';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';

/** Thứ tự từ trái sang phải. Không có choáng, vì boss không bao giờ bị choáng bởi hệ Thổ. */
const SHOWN: readonly AfflictionKind[] = ['burn', 'poison', 'chill', 'sunder'];

export function BossAfflictions({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const list = useRef<HTMLUListElement>(null);

  // Dữ liệu liên tục: ghi thẳng vào DOM, không re-render.
  useEffect(() => bus.on('telemetry', ({ bossAfflictions }) => {
    const items = list.current?.children;
    if (!items) return;
    SHOWN.forEach((kind, i) => {
      const item = items[i] as HTMLElement;
      const { strength, stacks } = bossAfflictions[kind];
      item.style.opacity = strength.toFixed(2);
      item.ariaHidden = String(strength === 0);
      const count = item.lastElementChild;
      const text = stacks > 0 ? String(stacks) : '';
      if (count && count.textContent !== text) count.textContent = text;
    });
  }), [bus]);

  return (
    <ul ref={list} className="boss-afflictions">
      {SHOWN.map((kind) => (
        <li key={kind} data-kind={kind} aria-label={strings.afflictionNames[kind]} aria-hidden="true" style={{ opacity: 0 }}>
          <svg viewBox={`${-ICON_SIZE / 2} ${-ICON_SIZE / 2} ${ICON_SIZE} ${ICON_SIZE}`} aria-hidden="true">
            {AFFLICTION_ICONS[kind].map(({ path, fill = 'none', stroke, width }, i) => (
              <path key={i} d={path} fill={fill} stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </svg>
          <b />
        </li>
      ))}
    </ul>
  );
}
