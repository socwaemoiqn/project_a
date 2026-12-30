/**
 * @file Báo ngắn khi nhặt được trang bị (tên, phẩm, màu; phẩm Thiên to và rực hơn) khi ghép ra món mới, và khi túi đầy (tự ghép, tự bán) hoặc gần đầy.
 * `App` luôn gắn. Nghe `gear:drop`, `gear:fused` và `gear:bag`; dáng ở `.gear-notice` trong global.css.
 */
import { formatNumber } from './formatNumber';
import { useEffect, useState } from 'react';
import { GEAR_BAG_SIZE } from '../data/gear';
import type { Strings } from '../data/locale';
import type { EventBus } from '../engine/core/EventBus';
import type { GearDrop } from '../engine/systems/Gear';
import { GearIcon, gearRank } from './GearIcon';
import { gradeProps } from './gradeProps';

const SECONDS = 4;

type Notice = { key: number } & ({ item: GearDrop } | { text: string });

export function GearNotice({ bus, strings }: { bus: EventBus; strings: Strings }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let key = 0;
    const off = [
      bus.on('gear:drop', ({ item }) => setNotice({ key: ++key, item })),
      bus.on('gear:fused', ({ item }) => setNotice({ key: ++key, item })),
      bus.on('gear:bag', ({ fused, cost, sold, stones, waiting, nearFull }) => {
        const text = strings.gear;
        const parts = [
          fused.length > 0 && `${text.autoFused.replace('{count}', String(fused.length)).replace('{cost}', formatNumber(cost, strings))}: ${fused.map((item) => `${text.names[item.id]} (${text.grades[item.grade]})`).join(', ')}`,
          sold > 0 && text.sold.replace('{count}', String(sold)).replace('{stones}', formatNumber(stones, strings)),
          waiting > 0 && text.waiting.replace('{count}', String(waiting)),
          nearFull > 0 && text.nearFull.replace('{count}', String(nearFull)).replace('{max}', String(GEAR_BAG_SIZE)),
        ];
        setNotice({ key: ++key, text: parts.filter(Boolean).join(' · ') });
      }),
    ];
    return () => off.forEach((unsubscribe) => unsubscribe());
  }, [bus, strings]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;
  if ('text' in notice) return <div key={notice.key} className="gear-notice" role="status">{notice.text}</div>;
  const { item } = notice;
  return (
    <div key={notice.key} className="gear-notice" role="status" data-grade={item.grade} {...gradeProps(gearRank(item.grade))}>
      <GearIcon id={item.id} grade={item.grade} />
      <span><small>{strings.gear.found}</small><strong className="grade-text">{strings.gear.names[item.id]}</strong></span>
    </div>
  );
}
